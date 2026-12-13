'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Activity,
  CheckCircle2,
  Download,
  Eye,
  FolderPlus,
  GitBranch,
  GitMerge,
  List,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/aml-store';
import { useTwinStore } from '@/store/twin-store';
import { formatCurrencyAmount } from '@/lib/i18n/formatters';
import { formatEnumLabel } from '@/lib/compliance/labels';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  PiiText,
  ResizableWorkspace,
  RiskPill,
  SegmentedControl,
  Skeleton,
  Slider,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui';

interface SubgraphNode {
  id: string;
  label: string;
  entityName: string;
  type: string;
  riskScore: number;
  tier: 1 | 2 | 3;
  hopDistance: number;
  jurisdiction: string;
  phiFlow: number;
  lambdaU: number;
  isCamouflage: boolean;
  reviewStatus?: string;
}

interface SubgraphEdge {
  id: string;
  source: string;
  target: string;
  amount: number;
  rail: string;
  timestampOffset: number;
  timeLabel?: string;
  stepSummary?: string;
  edgeTrustDelta: number;
  isCamouflage: boolean;
}

const SCENARIOS = [
  { id: 'padma', label: 'Trade Overpricing', node: 'BDM-0104-48291092' },
  { id: 'mfs', label: 'Split Cash Ring', node: 'MFS-BKASH-0171-8840' },
  { id: 'offshore', label: 'Offshore Transfers', node: 'KY-CIMA-7719-4402-1102' },
  { id: 'loop', label: 'Round-Trip Loop', node: 'LOOP-2026-WASH' },
  { id: 'dormant', label: 'Dormant Mule Spike', node: 'DORM-2026-MULE' },
  { id: 'review', label: 'Under-Review Account', node: 'KRN-0302-55128819' },
];

const PULSE_WINDOW = 14;
const VIEW_W = 960;
const VIEW_H = 440;

function quadPoint(
  t: number,
  p0: { x: number; y: number },
  cp: { x: number; y: number },
  p1: { x: number; y: number }
) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * cp.x + t * t * p1.x,
    y: mt * mt * p0.y + 2 * mt * t * cp.y + t * t * p1.y,
  };
}

function computeControlPoint(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  curveFactor = 0.16
) {
  const mx = (p0.x + p1.x) / 2;
  const my = (p0.y + p1.y) / 2;
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  return {
    x: mx - dy * curveFactor,
    y: my + dx * curveFactor,
  };
}

function computeStagePosition(
  node: SubgraphNode,
  indexInStage: number,
  stageTotal: number
): { x: number; y: number } {
  if (node.isCamouflage) {
    const col = indexInStage % 6;
    const row = Math.floor(indexInStage / 6);
    return {
      x: 115 + col * 145,
      y: 345 + row * 68,
    };
  }

  let stageCol = 1;
  if (node.type === 'mule') {
    stageCol = 0;
  } else if (node.type === 'corporate' || node.type === 'under_review') {
    stageCol = node.jurisdiction === 'DEU' ? 0 : 1;
  } else if (node.id === 'AE-EBIL-4412-8819-3301') {
    stageCol = 2;
  } else if (node.hopDistance === 2) {
    stageCol = 3;
  } else {
    stageCol = 4;
  }

  const xByCol = [115, 315, 515, 705, 865];
  const centerY = 185;
  const verticalSpread = Math.min(110, 220 / Math.max(1, stageTotal - 1));
  const yOffset =
    stageTotal <= 1 ? 0 : (indexInStage - (stageTotal - 1) / 2) * verticalSpread;

  return {
    x: xByCol[stageCol] ?? 315,
    y: Math.round(centerY + yOffset),
  };
}

function MoneyFlowMapInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialNode = searchParams?.get('node') || 'BDM-0104-48291092';

  const {
    alerts,
    setFourEyesModalOpen,
    mergeEntityCluster,
    freezeAccount,
    dismissAlert,
    escalateToCase,
    currentBanker,
  } = useAppStore();
  const { transactions: twinTxs, accounts: twinAccounts, customers: twinCustomers } = useTwinStore();
  const { resolvedTheme } = useTheme();
  const [isDarkDom, setIsDarkDom] = useState(true);
  useEffect(() => {
    const sync = () =>
      setIsDarkDom(
        typeof document !== 'undefined'
          ? !document.documentElement.classList.contains('light') &&
              document.documentElement.getAttribute('data-theme') !== 'light'
          : resolvedTheme !== 'light'
      );
    sync();
    const obs = new MutationObserver(sync);
    if (typeof document !== 'undefined') {
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    }
    return () => obs.disconnect();
  }, [resolvedTheme]);
  const isLight = resolvedTheme === 'light' || !isDarkDom;
  const isReadOnlyAuditor =
    currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR';

  const [rootNode, setRootNode] = useState(initialNode);
  const [graphSource, setGraphSource] = useState<'SCENARIO' | 'TWIN_LEDGER'>('SCENARIO');
  const [minAmountUsd, setMinAmountUsd] = useState<number>(0);
  const [hops, setHops] = useState<'1' | '2' | '3'>('3');
  const [renderMode, setRenderMode] = useState<'2D' | 'LIST'>('2D');
  const [trustGate, setTrustGate] = useState<number>(0.25);
  const [hawkesTime, setHawkesTime] = useState<number>(100);
  const [playSpeed, setPlaySpeed] = useState<'0.5' | '1' | '2'>('1');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [rawNodes, setRawNodes] = useState<SubgraphNode[]>([]);
  const [rawEdges, setRawEdges] = useState<SubgraphEdge[]>([]);
  const [selectedNode, setSelectedNode] = useState<SubgraphNode | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState<string>('MTC-0208-99123341');

  // Smooth zoom & pan state for interactive 2D SVG canvas
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragPan, setDragPan] = useState<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const lastFrameRef = useRef<number | null>(null);

  // Build unique Under-Review Accounts list from active alerts so bankers can inspect any flagged/under-review account
  const underReviewAccounts = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      account: string;
      entityName: string;
      alertId: string;
      tierCode: 1 | 2 | 3;
      status: string;
      amountUsd: number;
      whyFlagged: string;
    }> = [];

    for (const a of alerts) {
      if (a.status === 'FALSE_POSITIVE_DISMISSED') continue;
      if (seen.has(a.account)) continue;
      seen.add(a.account);
      list.push({
        account: a.account,
        entityName: a.entityName,
        alertId: a.id,
        tierCode: a.tierCode,
        status: a.status,
        amountUsd: a.amount,
        whyFlagged: a.whyFlagged,
      });
      if (list.length >= 12) break;
    }
    return list;
  }, [alerts]);

  const activeUnderReviewAlert = useMemo(() => {
    const focusId = selectedNode?.id || rootNode;
    return (
      alerts.find(
        (a) =>
          (a.account === focusId || a.account === rootNode) &&
          a.status !== 'FALSE_POSITIVE_DISMISSED'
      ) || null
    );
  }, [alerts, selectedNode, rootNode]);

  // Load subgraph data from scenario API or live Digital Twin Ledger
  useEffect(() => {
    if (graphSource === 'TWIN_LEDGER') {
      const topTxs = twinTxs.filter((t) => t.convertedAmountUsd >= minAmountUsd).slice(0, 24);
      const involvedIds = new Set<string>();
      topTxs.forEach((t) => {
        involvedIds.add(t.sourceAccountId);
        involvedIds.add(t.destinationAccountId);
      });
      const twinNodes: SubgraphNode[] = twinAccounts
        .filter((a) => involvedIds.has(a.id))
        .slice(0, 18)
        .map((a, idx) => {
          const cust = twinCustomers.find((c) => c.id === a.customerId);
          return {
            id: a.id,
            label: a.type,
            entityName: cust?.name.replace(' (Synthetic)', '') || a.id,
            type:
              a.type === 'WALLET'
                ? 'mule'
                : a.type === 'CORRESPONDENT_NOSTRO'
                  ? 'offshore'
                  : 'corporate',
            riskScore: a.riskClassification === 'HIGH' ? 0.88 : a.riskClassification === 'MEDIUM' ? 0.55 : 0.14,
            tier: a.riskClassification === 'HIGH' ? 1 : a.riskClassification === 'MEDIUM' ? 2 : 3,
            hopDistance: idx === 0 ? 1 : (((idx % 3) + 1) as 1 | 2 | 3),
            jurisdiction: 'BGD',
            phiFlow: 0.92,
            lambdaU: 3.1,
            isCamouflage: a.riskClassification === 'LOW',
          };
        });
      const nodeSet = new Set(twinNodes.map((n) => n.id));
      const sorted = [...topTxs]
        .filter((t) => nodeSet.has(t.sourceAccountId) && nodeSet.has(t.destinationAccountId))
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      const twinEdges: SubgraphEdge[] = sorted.map((t, idx) => ({
        id: t.id,
        source: t.sourceAccountId,
        target: t.destinationAccountId,
        amount: Math.round(t.convertedAmountUsd),
        rail: t.rail,
        timestampOffset: Math.min(98, Math.max(8, Math.round(((idx + 1) / Math.max(1, sorted.length)) * 96))),
        timeLabel: t.timestamp.slice(11, 16) + ' UTC',
        stepSummary: t.explanationSummary,
        edgeTrustDelta: t.riskScore,
        isCamouflage: t.decisionTier === 3,
      }));
      setRawNodes(twinNodes.slice(0, 36));
      setRawEdges(twinEdges.slice(0, 64));
      setHawkesTime(100);
      setSelectedNode(twinNodes[0] || null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setIsPlaying(false);
    fetch(`/api/v1/graph/subgraph/${encodeURIComponent(rootNode)}?hops=${hops}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const nodes: SubgraphNode[] = (d.nodes || []).slice(0, 36);
        const edges: SubgraphEdge[] = (d.edges || []).slice(0, 64);
        setRawNodes(nodes);
        setRawEdges(edges);
        setHawkesTime(100);
        const focus = nodes.find((n) => n.id === rootNode) || nodes[0] || null;
        setSelectedNode(focus);
        const candidateMerge = nodes.find(
          (n) => n.id !== (focus?.id || '') && !n.isCamouflage
        );
        if (candidateMerge) setMergeTargetId(candidateMerge.id);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rootNode, hops, graphSource, minAmountUsd, twinTxs, twinAccounts, twinCustomers]);

  // 60fps requestAnimationFrame smooth playback, paused when tab is hidden or offscreen (Rule 3)
  useEffect(() => {
    if (!isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    let isTabVisible = typeof document === 'undefined' ? true : !document.hidden;
    const pctPerSec = playSpeed === '2' ? 16 : playSpeed === '0.5' ? 4.5 : 8.5;

    const frame = (ts: number) => {
      if (!isTabVisible) {
        lastFrameRef.current = null;
        return;
      }
      if (lastFrameRef.current !== null) {
        const dt = Math.min(0.1, (ts - lastFrameRef.current) / 1000);
        setHawkesTime((prev) => {
          const next = prev + dt * pctPerSec;
          return next >= 100 ? 0 : next;
        });
      }
      lastFrameRef.current = ts;
      rafId = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      if (!isTabVisible && rafId) {
        cancelAnimationFrame(rafId);
        lastFrameRef.current = null;
      } else if (isTabVisible) {
        rafId = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isPlaying, playSpeed]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (hawkesTime >= 97) {
      setHawkesTime(0);
    }
    setIsPlaying(true);
  };

  const structuralEdges = useMemo(
    () => rawEdges.filter((e) => e.edgeTrustDelta >= trustGate),
    [rawEdges, trustGate]
  );

  const prunedChaffCount = useMemo(
    () => rawEdges.filter((e) => e.edgeTrustDelta < trustGate).length,
    [rawEdges, trustGate]
  );

  const structuralNodes = useMemo(() => {
    const connected = new Set<string>([rootNode]);
    structuralEdges.forEach((e) => {
      connected.add(e.source);
      connected.add(e.target);
    });
    return rawNodes.filter((n) => connected.has(n.id));
  }, [rawNodes, structuralEdges, rootNode]);

  // Deterministic topological node layout locked cleanly in 2D space
  const nodePositions = useMemo(() => {
    const stageBuckets = new Map<string, number>();
    const stageCounts = new Map<string, number>();

    const stageKeyOf = (n: SubgraphNode) => {
      if (n.isCamouflage) return 'chaff';
      if (n.type === 'mule' || (n.jurisdiction === 'DEU' && n.tier === 3)) return 'col0';
      if (n.type === 'corporate' || n.type === 'under_review') return 'col1';
      if (n.id === 'AE-EBIL-4412-8819-3301') return 'col2';
      if (n.hopDistance === 2) return 'col3';
      return 'col4';
    };

    structuralNodes.forEach((n) => {
      const k = stageKeyOf(n);
      stageCounts.set(k, (stageCounts.get(k) || 0) + 1);
    });

    const map = new Map<string, { x: number; y: number }>();
    structuralNodes.forEach((n) => {
      const k = stageKeyOf(n);
      const idx = stageBuckets.get(k) || 0;
      stageBuckets.set(k, idx + 1);
      map.set(n.id, computeStagePosition(n, idx, stageCounts.get(k) || 1));
    });
    return map;
  }, [structuralNodes]);

  const visibleEdges = useMemo(
    () => structuralEdges.filter((e) => e.timestampOffset <= hawkesTime),
    [structuralEdges, hawkesTime]
  );

  const coreTimelineSteps = useMemo(
    () => structuralEdges.filter((e) => !e.isCamouflage),
    [structuralEdges]
  );

  const activeLeadStep = useMemo(() => {
    const reachedCore = coreTimelineSteps.filter((e) => e.timestampOffset <= hawkesTime);
    if (reachedCore.length > 0) {
      return reachedCore[reachedCore.length - 1]!;
    }
    return coreTimelineSteps[0] || null;
  }, [coreTimelineSteps, hawkesTime]);

  const cumulativeRoutedUsd = useMemo(
    () => visibleEdges.filter((e) => !e.isCamouflage).reduce((acc, e) => acc + e.amount, 0),
    [visibleEdges]
  );

  const nodeNameById = useMemo(
    () => new Map(rawNodes.map((n) => [n.id, n.entityName])),
    [rawNodes]
  );

  // Pair parallel/reverse edges cleanly with distinct curvature offsets so Wash Loops never collide
  const edgeGeometry = useMemo(() => {
    const pairCounts = new Map<string, number>();
    return structuralEdges.map((edge, idx) => {
      const p0 = nodePositions.get(edge.source) || { x: 120, y: 185 };
      const p1 = nodePositions.get(edge.target) || { x: 520, y: 185 };
      const pairKey = [edge.source, edge.target].sort().join('::');
      const seen = pairCounts.get(pairKey) || 0;
      pairCounts.set(pairKey, seen + 1);

      const dirSign = edge.source < edge.target ? 1 : -1;
      const baseCurve = seen === 0 ? 0.14 : -0.22 - seen * 0.08;
      const cp = computeControlPoint(p0, p1, baseCurve * dirSign + (idx % 2 === 0 ? 0.03 : -0.03));
      const mid = quadPoint(0.5, p0, cp, p1);
      return { edge, p0, p1, cp, mid };
    });
  }, [structuralEdges, nodePositions]);

  // Active in-flight pulses & ripples for smooth 60fps SVG animation
  const activeNodeSet = useMemo(() => {
    const set = new Set<string>();
    for (const g of edgeGeometry) {
      if (g.edge.isCamouflage || hawkesTime <= 0) continue;
      const startWin = Math.max(0, g.edge.timestampOffset - PULSE_WINDOW);
      if (hawkesTime >= startWin && hawkesTime <= g.edge.timestampOffset + 2) {
        set.add(g.edge.source);
        set.add(g.edge.target);
      }
    }
    return set;
  }, [edgeGeometry, hawkesTime]);

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const toggleFullscreen = () => {
    if (!canvasBoxRef.current) return;
    if (!document.fullscreenElement) {
      canvasBoxRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleApproveReviewAlert = () => {
    if (!activeUnderReviewAlert || isReadOnlyAuditor) return;
    dismissAlert(
      activeUnderReviewAlert.id,
      `Reviewed money flow map for ${activeUnderReviewAlert.account}; activity verified benign during officer review.`
    );
    toast.success(`Cleared review on ${activeUnderReviewAlert.account}`);
  };

  const gridStroke = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(148, 163, 184, 0.08)';
  const nodeFillDefault = isLight ? '#FFFFFF' : '#111827';
  const nodeLabelColor = isLight ? '#0F172A' : '#F8FAFC';
  const subLabelColor = isLight ? '#475569' : '#94A3B8';

  const leftPane = (
    <div ref={canvasBoxRef} className="space-y-3 bg-panel">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            ariaLabel="Hop distance"
            value={hops}
            onChange={setHops}
            options={[
              { value: '1', label: '1-Hop' },
              { value: '2', label: '2-Hop' },
              { value: '3', label: '3-Hop' },
            ]}
          />
          <SegmentedControl
            ariaLabel="Graph view mode"
            value={renderMode}
            onChange={setRenderMode}
            options={[
              { value: '2D', label: '2D Map', icon: GitBranch },
              { value: 'LIST', label: 'List', icon: List },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="accent" dot>
            {structuralNodes.length} Accounts · {prunedChaffCount} Routine Hidden
          </Badge>
          <Button
            variant="outline"
            size="sm"
            icon={ZoomIn}
            aria-label="Zoom In"
            onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
          />
          <Button
            variant="outline"
            size="sm"
            icon={ZoomOut}
            aria-label="Zoom Out"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
          />
          <Button variant="outline" size="sm" icon={RotateCcw} onClick={handleResetView}>
            Fit
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={() => {
              const blob = new Blob(
                [JSON.stringify({ nodes: structuralNodes, edges: structuralEdges }, null, 2)],
                { type: 'application/json' }
              );
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `money-flow-2d-${graphSource.toLowerCase()}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={isFullscreen ? Minimize2 : Maximize2}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? 'Exit' : 'Full'}
          </Button>
        </div>
      </div>

      {/* Sliders, Play Controls & Speed Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 rounded-lg bg-surface border border-line p-3 items-end">
        <div className="lg:col-span-4">
          <Slider
            label="Hide Routine Transfers"
            value={Number((trustGate * 100).toFixed(0))}
            onChange={(v) => setTrustGate(Number((v / 100).toFixed(2)))}
            min={0}
            max={95}
            unit="%"
          />
        </div>

        <div className="lg:col-span-8 flex flex-wrap items-end gap-2">
          <Button
            variant={isPlaying ? 'primary' : 'secondary'}
            size="sm"
            icon={isPlaying ? Pause : Play}
            onClick={handleTogglePlay}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </Button>

          <SegmentedControl
            ariaLabel="2D animation playback speed"
            value={playSpeed}
            onChange={setPlaySpeed}
            options={[
              { value: '0.5', label: '0.5x' },
              { value: '1', label: '1x' },
              { value: '2', label: '2x' },
            ]}
          />

          <div className="flex-1 min-w-[160px]">
            <Slider
              label="Mule Flow Timeline"
              value={Math.round(hawkesTime)}
              onChange={(v) => {
                setIsPlaying(false);
                setHawkesTime(v);
              }}
              min={0}
              max={100}
              unit="%"
            />
          </div>
        </div>
      </div>

      {/* Interactive 60fps Curved Bezier 2D Canvas */}
      <div
        data-testid="money-flow-2d-canvas"
        className="h-[380px] sm:h-[420px] w-full rounded-xl border border-line bg-canvas overflow-hidden relative select-none"
      >
        {loading ? (
          <div className="p-4">
            <Skeleton className="h-[340px] w-full" />
          </div>
        ) : renderMode === '2D' ? (
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="w-full h-full bg-canvas cursor-grab active:cursor-grabbing"
            role="img"
            aria-label="Interactive 2D Money Flow Topology Map"
            onMouseDown={(e) =>
              setDragPan({
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              })
            }
            onMouseMove={(e) => {
              if (!dragPan) return;
              setPan({
                x: dragPan.origX + (e.clientX - dragPan.startX),
                y: dragPan.origY + (e.clientY - dragPan.startY),
              });
            }}
            onMouseUp={() => setDragPan(null)}
            onMouseLeave={() => setDragPan(null)}
          >
            <defs>
              <marker
                id="flow-arrow-red"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#EF4444" />
              </marker>
              <marker
                id="flow-arrow-gold"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#FBBF24" />
              </marker>
              <marker
                id="flow-arrow-blue"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#3B82F6" />
              </marker>
              <marker
                id="flow-arrow-dim"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="4.5"
                markerHeight="4.5"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
              </marker>
            </defs>

            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Background Tactical Grid */}
              <g stroke={gridStroke} strokeWidth="1">
                {Array.from({ length: 17 }).map((_, i) => (
                  <line key={`v-${i}`} x1={i * 60} y1="0" x2={i * 60} y2={VIEW_H} />
                ))}
                {Array.from({ length: 9 }).map((_, i) => (
                  <line key={`h-${i}`} x1="0" y1={i * 55} x2={VIEW_W} y2={i * 55} />
                ))}
              </g>

              {/* Layer 1: Curved Quadratic Bezier Edges */}
              {edgeGeometry.map(({ edge, p0, p1, cp, mid }) => {
                const startWin = Math.max(0, edge.timestampOffset - PULSE_WINDOW);
                const isLive =
                  !edge.isCamouflage &&
                  hawkesTime > 0 &&
                  hawkesTime >= startWin &&
                  hawkesTime <= edge.timestampOffset + 2;
                const isReached = edge.timestampOffset <= hawkesTime;
                const isHigh = edge.edgeTrustDelta > 0.8;

                const pathD = `M ${p0.x} ${p0.y} Q ${cp.x} ${cp.y} ${p1.x} ${p1.y}`;
                const strokeColor = isLive
                  ? '#FBBF24'
                  : isReached
                    ? isHigh
                      ? '#EF4444'
                      : '#3B82F6'
                    : '#64748B';
                const markerEnd = isLive
                  ? 'url(#flow-arrow-gold)'
                  : isReached
                    ? isHigh
                      ? 'url(#flow-arrow-red)'
                      : 'url(#flow-arrow-blue)'
                    : 'url(#flow-arrow-dim)';

                return (
                  <g key={edge.id}>
                    {isLive && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#FBBF24"
                        strokeWidth="8"
                        strokeOpacity="0.22"
                      />
                    )}
                    <path
                      d={pathD}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isLive ? 3 : isReached ? 2 : 1.3}
                      strokeOpacity={isLive ? 1 : isReached ? 0.85 : 0.18}
                      strokeDasharray={isReached ? 'none' : '6 5'}
                      markerEnd={markerEnd}
                    />
                    {isReached && !edge.isCamouflage && (
                      <g transform={`translate(${mid.x}, ${mid.y})`}>
                        <rect
                          x="-29"
                          y="-10"
                          width="58"
                          height="19"
                          rx="4"
                          fill={isLight ? '#FFFFFF' : '#0F172A'}
                          stroke={isLive ? '#FBBF24' : isHigh ? '#EF4444' : '#3B82F6'}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="3"
                          textAnchor="middle"
                          fill={isLive ? (isLight ? '#B45309' : '#FDE68A') : nodeLabelColor}
                          fontSize="10"
                          fontFamily="monospace"
                          fontWeight="bold"
                        >
                          ${(edge.amount / 1000).toFixed(1)}k
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Layer 2: Smooth 60fps Animated Comet-Tail Packets Riding Curved Arcs */}
              {edgeGeometry.map(({ edge, p0, p1, cp }) => {
                if (edge.isCamouflage || hawkesTime <= 0) return null;
                const startWin = Math.max(0, edge.timestampOffset - PULSE_WINDOW);
                if (hawkesTime < startWin || hawkesTime > edge.timestampOffset + 2) return null;

                const span = Math.max(4, edge.timestampOffset - startWin);
                const rawT = Math.max(0, Math.min(1, (hawkesTime - startWin) / span));
                // Ease in-out cubic curve for smooth realistic banking flow
                const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

                const head = quadPoint(t, p0, cp, p1);
                const trail1 = quadPoint(Math.max(0, t - 0.06), p0, cp, p1);
                const trail2 = quadPoint(Math.max(0, t - 0.12), p0, cp, p1);

                return (
                  <g key={`pkt-${edge.id}`} className="pointer-events-none">
                    <circle cx={trail2.x} cy={trail2.y} r="3.5" fill="#FBBF24" fillOpacity="0.28" />
                    <circle cx={trail1.x} cy={trail1.y} r="5" fill="#FBBF24" fillOpacity="0.55" />
                    <circle cx={head.x} cy={head.y} r="14" fill="#FBBF24" fillOpacity="0.24" />
                    <circle
                      cx={head.x}
                      cy={head.y}
                      r="7"
                      fill={edge.edgeTrustDelta > 0.8 ? '#EF4444' : '#F59E0B'}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}

              {/* Layer 3: Account Nodes with Active Pulse Halos & Role Tags */}
              {structuralNodes.map((node) => {
                const pos = nodePositions.get(node.id) || { x: 100, y: 185 };
                const isSelected = selectedNode?.id === node.id;
                const isActive = activeNodeSet.has(node.id);
                const isReview = node.type === 'under_review' || node.tier === 2;
                const accentHex =
                  node.tier === 1 ? '#EF4444' : isReview ? '#F59E0B' : '#10B981';
                const radius = node.tier === 1 ? 22 : isReview ? 20 : 15;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedNode(node)}
                    className="cursor-pointer"
                  >
                    {isActive && (
                      <circle
                        r={radius + 11}
                        fill="none"
                        stroke="#FBBF24"
                        strokeWidth="2"
                        strokeOpacity="0.7"
                      />
                    )}
                    {isSelected && (
                      <circle
                        r={radius + 6}
                        fill="none"
                        stroke={accentHex}
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                    )}
                    <circle
                      r={radius}
                      fill={nodeFillDefault}
                      stroke={accentHex}
                      strokeWidth={isSelected || isActive ? 3 : 2}
                    />
                    <circle r={radius - 6} fill={accentHex} fillOpacity="0.88" />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="9"
                      fontFamily="monospace"
                      fontWeight="bold"
                      pointerEvents="none"
                    >
                      {Math.round(node.riskScore * 100)}%
                    </text>

                    {/* Clean Card-Backed Label Pill Below Node */}
                    <g transform={`translate(0, ${radius + 15})`}>
                      <rect
                        x="-68"
                        y="-10"
                        width="136"
                        height="20"
                        rx="5"
                        fill={nodeFillDefault}
                        fillOpacity="0.94"
                        stroke={isSelected ? accentHex : isLight ? '#CBD5E1' : '#334155'}
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="3.5"
                        textAnchor="middle"
                        fill={nodeLabelColor}
                        fontSize="10"
                        fontFamily="sans-serif"
                        fontWeight="600"
                        pointerEvents="none"
                      >
                        {node.entityName.replace(' (Synthetic)', '').slice(0, 21)}
                      </text>
                    </g>

                    {node.reviewStatus && (
                      <text
                        x="0"
                        y={radius + 36}
                        textAnchor="middle"
                        fill={node.tier === 1 ? '#F87171' : '#FBBF24'}
                        fontSize="9"
                        fontFamily="monospace"
                        fontWeight="bold"
                        pointerEvents="none"
                      >
                        {node.reviewStatus}
                      </text>
                    )}

                    {!node.reviewStatus && (
                      <text
                        x="0"
                        y={radius + 36}
                        textAnchor="middle"
                        fill={subLabelColor}
                        fontSize="9"
                        fontFamily="monospace"
                        pointerEvents="none"
                      >
                        {node.jurisdiction}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        ) : (
          <div className="h-full overflow-y-auto p-3 space-y-1.5">
            {structuralNodes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setSelectedNode(n)}
                className="w-full text-left rounded-lg border border-line bg-panel px-3 py-2 flex items-center justify-between text-xs cursor-pointer hover:border-accent/50"
              >
                <div>
                  <span className="font-semibold text-fg">{n.entityName}</span>
                  <span className="font-mono text-muted ml-2">({n.id})</span>
                </div>
                <RiskPill tier={n.tier === 1 ? 'tier-1' : n.tier === 2 ? 'tier-2' : 'tier-3'} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live Mule Cascade & Step Scrubber */}
      <div className="rounded-xl border border-line bg-surface p-3 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-semibold text-fg">
            <Activity
              className={`w-3.5 h-3.5 ${isPlaying ? 'text-tier-2 animate-pulse' : 'text-accent'}`}
              strokeWidth={1.75}
            />
            <span>Live Mule Cascade &amp; Problem Progression</span>
          </div>
          <span className="font-mono text-muted tabular-aml">
            Routed so far:{' '}
            <strong className="text-fg">
              {formatCurrencyAmount(cumulativeRoutedUsd * 120, 'USD', 'en')}
            </strong>
          </span>
        </div>

        {activeLeadStep && (
          <div className="rounded-lg border border-tier-2/30 bg-tier2-amber-bg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="font-mono text-xs text-tier-2 font-semibold">
                {activeLeadStep.timeLabel || `Step ${activeLeadStep.timestampOffset}%`} ·{' '}
                {activeLeadStep.rail} · {formatCurrencyAmount(activeLeadStep.amount * 120, 'USD', 'en')}
              </div>
              <div className="text-fg">
                {nodeNameById.get(activeLeadStep.source)?.replace(' (Synthetic)', '') ||
                  activeLeadStep.source}{' '}
                →{' '}
                {nodeNameById.get(activeLeadStep.target)?.replace(' (Synthetic)', '') ||
                  activeLeadStep.target}
              </div>
              {activeLeadStep.stepSummary && (
                <div className="text-muted text-xs">{activeLeadStep.stepSummary}</div>
              )}
            </div>
          </div>
        )}

        {coreTimelineSteps.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {coreTimelineSteps.map((step, i) => {
              const reached = step.timestampOffset <= hawkesTime;
              const isCurrent = activeLeadStep?.id === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setHawkesTime(step.timestampOffset);
                  }}
                  className={`px-2.5 py-1 rounded border text-xs font-mono cursor-pointer transition-colors ${
                    isCurrent
                      ? 'bg-tier2-amber-bg border-tier-2 text-tier-2 font-semibold'
                      : reached
                        ? 'bg-panel border-accent/40 text-fg'
                        : 'bg-panel border-line text-muted hover:text-fg'
                  }`}
                >
                  #{i + 1} · {step.timeLabel || `${step.timestampOffset}%`} ($
                  {(step.amount / 1000).toFixed(1)}k)
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const rightPane = selectedNode ? (
    <Tabs defaultValue="telemetry" className="text-xs space-y-3">
      <div className="pb-2 border-b border-line">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-fg truncate">{selectedNode.entityName}</h2>
          <RiskPill
            tier={selectedNode.tier === 1 ? 'tier-1' : selectedNode.tier === 2 ? 'tier-2' : 'tier-3'}
          />
        </div>
        <PiiText value={selectedNode.id} type="account" className="mt-1" />
      </div>

      {/* Banker Quick Selector for Accounts Currently Under Review */}
      <div className="rounded-lg border border-line bg-surface p-2.5 space-y-1.5">
        <label className="block space-y-1">
          <span className="font-semibold text-fg flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-tier-2" />
            <span>Check Account Under Review ({underReviewAccounts.length})</span>
          </span>
          <select
            aria-label="Inspect account under review"
            value={rootNode}
            onChange={(e) => {
              setGraphSource('SCENARIO');
              setRootNode(e.target.value);
            }}
            className="h-8 w-full rounded-lg border border-line bg-panel px-2 text-xs text-fg"
          >
            {underReviewAccounts.map((acc) => (
              <option key={acc.account} value={acc.account}>
                {acc.entityName.replace(' (Synthetic)', '')} ({acc.account}) ·{' '}
                {acc.tierCode === 1 ? 'Urgent Hold' : 'Under Review'}
              </option>
            ))}
          </select>
        </label>
      </div>

      <TabsList className="w-full grid grid-cols-4">
        <TabsTrigger value="telemetry">Details</TabsTrigger>
        <TabsTrigger value="resolve">Link</TabsTrigger>
        <TabsTrigger value="sanctions">Watchlists</TabsTrigger>
        <TabsTrigger value="ubo">Owners</TabsTrigger>
      </TabsList>

      <TabsContent value="telemetry" className="space-y-3">
        <div className="grid grid-cols-2 gap-2 tabular-aml">
          <div className="rounded-lg bg-panel border border-line p-3">
            <span className="text-muted block">Risk Score</span>
            <span className="font-mono text-lg font-semibold text-tier-1">
              {(selectedNode.riskScore * 100).toFixed(1)}%
            </span>
          </div>
          <div className="rounded-lg bg-panel border border-line p-3">
            <span className="text-muted block">Pass-Through / Speed</span>
            <span className="font-mono text-sm font-semibold text-fg">
              {Math.round(selectedNode.phiFlow * 100)}% / {selectedNode.lambdaU}
            </span>
          </div>
        </div>

        {activeUnderReviewAlert && (
          <div className="rounded-lg border border-tier-2/50 bg-panel p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-tier-2">Account Under Review</span>
              <Badge variant={activeUnderReviewAlert.tierCode === 1 ? 'critical' : 'review'}>
                {formatEnumLabel(activeUnderReviewAlert.status)}
              </Badge>
            </div>
            <p className="text-fg leading-relaxed">{activeUnderReviewAlert.whyFlagged}</p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                variant="secondary"
                size="sm"
                icon={CheckCircle2}
                disabled={isReadOnlyAuditor}
                onClick={handleApproveReviewAlert}
              >
                Approve Clear
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={FolderPlus}
                disabled={isReadOnlyAuditor}
                onClick={() => {
                  const created = escalateToCase(activeUnderReviewAlert.id);
                  router.push(`/cases/${created.id}`);
                }}
              >
                Escalate Case
              </Button>
            </div>
          </div>
        )}

        <Button
          variant="danger"
          size="sm"
          icon={Lock}
          disabled={isReadOnlyAuditor}
          title={isReadOnlyAuditor ? 'Read-only auditor role cannot freeze accounts' : undefined}
          className="w-full"
          onClick={() =>
            setFourEyesModalOpen(true, {
              actionType: 'GRAPH_NODE_FREEZE',
              actionTitle: `Freeze Connected Hub: ${selectedNode.id}`,
              targetId: selectedNode.id,
              onApproved: () => {
                void freezeAccount(
                  selectedNode.id,
                  `Connected flow hub frozen via dual approval (${selectedNode.entityName}).`
                );
              },
            })
          }
        >
          Freeze Node (4-Eyes)
        </Button>
      </TabsContent>

      <TabsContent value="resolve" className="space-y-3">
        <p className="text-muted">
          Consolidate duplicate or linked accounts into {selectedNode.id} and record the update in the audit log.
        </p>
        <select
          aria-label="Target account to link"
          value={mergeTargetId}
          onChange={(e) => setMergeTargetId(e.target.value)}
          className="h-9 w-full rounded-lg bg-panel border border-line px-2.5 text-fg font-mono"
        >
          {rawNodes
            .filter((n) => n.id !== selectedNode.id && !n.isCamouflage)
            .map((n) => (
              <option key={n.id} value={n.id}>
                {n.entityName} ({n.id})
              </option>
            ))}
        </select>
        <Button
          variant="primary"
          size="sm"
          icon={GitMerge}
          disabled={isReadOnlyAuditor}
          className="w-full"
          onClick={() => void mergeEntityCluster(selectedNode.id, [mergeTargetId])}
        >
          Merge Cluster into Subject
        </Button>
      </TabsContent>

      <TabsContent value="sanctions" className="space-y-2">
        <div className="rounded-lg bg-panel border border-line p-3 flex items-center justify-between">
          <span>OFAC / UN 1267 / BFIU Check</span>
          <Badge variant={selectedNode.tier === 1 ? 'critical' : 'cleared'}>
            {selectedNode.tier === 1 ? 'High-Risk Corridor' : 'Cleared'}
          </Badge>
        </div>
      </TabsContent>

      <TabsContent value="ubo" className="space-y-2">
        <div className="rounded-lg bg-panel border border-line p-3">
          <div className="font-semibold text-fg">Jurisdiction: {selectedNode.jurisdiction}</div>
          <div className="text-muted mt-1">Beneficial Control Threshold: &gt;25% (BFIU Circular 26)</div>
        </div>
      </TabsContent>
    </Tabs>
  ) : (
    <EmptyState title="Select a Node" description="Click any node in the graph or node list." />
  );

  return (
    <div className="p-3 sm:p-4 max-w-[1440px] mx-auto space-y-3">
      <PageHeader
        title="Money Flow Map"
        subtitle="Watch 2D live mule flows across 6 banking scenarios or inspect any account under review."
        actions={
          <SegmentedControl
            ariaLabel="Money flow source"
            value={graphSource}
            onChange={(v) => setGraphSource(v)}
            options={[
              { value: 'SCENARIO', label: 'Scenario Cascade' },
              { value: 'TWIN_LEDGER', label: 'Stored Twin Ledger' },
            ]}
          />
        }
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {graphSource === 'TWIN_LEDGER' ? (
          <select
            aria-label="Minimum transaction amount filter"
            value={String(minAmountUsd)}
            onChange={(e) => setMinAmountUsd(Number(e.target.value))}
            className="h-8 rounded-lg border border-line bg-panel px-2 text-xs text-fg"
          >
            <option value="0">All Amounts</option>
            <option value="1000">&gt;= $1,000 USD</option>
            <option value="5000">&gt;= $5,000 USD</option>
            <option value="10000">&gt;= $10,000 USD</option>
          </select>
        ) : (
          SCENARIOS.map((sc) => (
            <Button
              key={sc.id}
              variant={rootNode === sc.node ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setRootNode(sc.node)}
            >
              {sc.label}
            </Button>
          ))
        )}
      </div>

      <ResizableWorkspace
        storageKey="graph_studio"
        leftPane={leftPane}
        rightPane={rightPane}
        rightTitle="Account Review & Details"
      />
    </div>
  );
}

export default function ForensicGraphStudioPage() {
  return (
    <Suspense fallback={<div className="p-6"><Skeleton className="h-96 w-full" /></div>}>
      <MoneyFlowMapInner />
    </Suspense>
  );
}
