'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import cytoscape from 'cytoscape';
import {
  Activity,
  Box,
  Download,
  GitBranch,
  GitMerge,
  List,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { useTwinStore } from '@/store/twin-store';
import { formatCurrencyAmount } from '@/lib/i18n/formatters';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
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

const ForceGraph3DCanvas = dynamic(() => import('@/components/graph/ForceGraph3DCanvas'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center p-6">
      <Skeleton className="w-full h-72" />
    </div>
  ),
});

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
  [key: string]: unknown;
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

interface AnimatedPacket {
  id: string;
  x: number;
  y: number;
  label: string;
  isHighRisk: boolean;
}

const SCENARIOS = [
  { id: 'padma', label: 'Trade Overpricing', node: 'BDM-0104-48291092' },
  { id: 'mfs', label: 'Split Cash Ring', node: 'MFS-BKASH-0171-8840' },
  { id: 'offshore', label: 'Offshore Transfers', node: 'KY-CIMA-7719-4402-1102' },
];

const PULSE_WINDOW = 10;

function computeStagePosition(
  node: SubgraphNode,
  indexInStage: number,
  stageTotal: number
): { x: number; y: number } {
  if (node.isCamouflage) {
    const col = indexInStage % 6;
    const row = Math.floor(indexInStage / 6);
    return {
      x: 110 + col * 145,
      y: 355 + row * 72,
    };
  }

  let stageCol = 1;
  if (node.type === 'mule') {
    stageCol = 0;
  } else if (node.type === 'corporate') {
    stageCol = 1;
  } else if (node.id === 'AE-EBIL-4412-8819-3301') {
    stageCol = 2;
  } else if (node.hopDistance === 2) {
    stageCol = 3;
  } else {
    stageCol = 4;
  }

  const xByCol = [105, 305, 505, 695, 885];
  const centerY = 175;
  const verticalSpread = Math.min(115, 220 / Math.max(1, stageTotal - 1));
  const yOffset =
    stageTotal <= 1 ? 0 : (indexInStage - (stageTotal - 1) / 2) * verticalSpread;

  return {
    x: xByCol[stageCol] ?? 305,
    y: Math.round(centerY + yOffset),
  };
}

function ForensicGraphStudioInner() {
  const searchParams = useSearchParams();
  const initialNode = searchParams?.get('node') || 'BDM-0104-48291092';

  const { setFourEyesModalOpen, mergeEntityCluster, freezeAccount, currentBanker } =
    useAppStore();
  const { transactions: twinTxs, accounts: twinAccounts, customers: twinCustomers } = useTwinStore();
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || 'dark';
  const isReadOnlyAuditor =
    currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR';

  const [rootNode, setRootNode] = useState(initialNode);
  const [graphSource, setGraphSource] = useState<'SCENARIO' | 'TWIN_LEDGER'>('SCENARIO');
  const [minAmountUsd, setMinAmountUsd] = useState<number>(0);
  const [hops, setHops] = useState<'1' | '2' | '3'>('3');
  const [renderMode, setRenderMode] = useState<'2D' | '3D' | 'LIST'>('2D');
  const [trustGate, setTrustGate] = useState<number>(0.25);
  const [hawkesTime, setHawkesTime] = useState<number>(100);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [rawNodes, setRawNodes] = useState<SubgraphNode[]>([]);
  const [rawEdges, setRawEdges] = useState<SubgraphEdge[]>([]);
  const [selectedNode, setSelectedNode] = useState<SubgraphNode | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState<string>('MTC-0208-99123341');
  const [packets, setPackets] = useState<AnimatedPacket[]>([]);

  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const cyHostRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const recomputePacketsRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (graphSource === 'TWIN_LEDGER') {
      const topTxs = twinTxs.filter((t) => t.convertedAmountUsd >= minAmountUsd).slice(0, 28);
      const involvedIds = new Set<string>();
      topTxs.forEach((t) => {
        involvedIds.add(t.sourceAccountId);
        involvedIds.add(t.destinationAccountId);
      });
      const twinNodes: SubgraphNode[] = twinAccounts
        .filter((a) => involvedIds.has(a.id))
        .slice(0, 24)
        .map((a, idx) => {
          const cust = twinCustomers.find((c) => c.id === a.customerId);
          return {
            id: a.id,
            label: a.type,
            entityName: cust?.name || a.id,
            type: a.type === 'WALLET' ? 'mule' : a.type === 'CORRESPONDENT_NOSTRO' ? 'offshore' : 'corporate',
            riskScore: a.riskClassification === 'HIGH' ? 0.88 : a.riskClassification === 'MEDIUM' ? 0.55 : 0.14,
            tier: a.riskClassification === 'HIGH' ? 1 : a.riskClassification === 'MEDIUM' ? 2 : 3,
            hopDistance: idx === 0 ? 1 : ((idx % 3) + 1),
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
      setRawNodes(twinNodes);
      setRawEdges(twinEdges);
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
        const nodes: SubgraphNode[] = d.nodes || [];
        const edges: SubgraphEdge[] = d.edges || [];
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

  // Smooth continuous timeline progression when Play is active
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setHawkesTime((prev) => (prev >= 100 ? 0 : Number(Math.min(100, prev + 1.5).toFixed(1))));
    }, 90);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (hawkesTime >= 98) {
      setHawkesTime(0);
    }
    setIsPlaying(true);
  };

  // Structural topology stays locked in place while timeline animates flows on top of it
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
    return rawNodes.filter((n) => connected.has(n.id) || n.tier === 1);
  }, [rawNodes, structuralEdges, rootNode]);

  // Reached & currently active mule/layering transfers at current timeline offset
  const visibleEdges = useMemo(
    () => structuralEdges.filter((e) => e.timestampOffset <= hawkesTime),
    [structuralEdges, hawkesTime]
  );

  const visibleNodes = useMemo(() => {
    const connected = new Set<string>([rootNode]);
    visibleEdges.forEach((e) => {
      connected.add(e.source);
      connected.add(e.target);
    });
    return structuralNodes.filter((n) => connected.has(n.id) || n.tier === 1);
  }, [structuralNodes, visibleEdges, rootNode]);

  const activeInFlightEdges = useMemo(() => {
    return structuralEdges.filter(
      (e) =>
        !e.isCamouflage &&
        hawkesTime > 0 &&
        hawkesTime >= e.timestampOffset - PULSE_WINDOW &&
        hawkesTime <= e.timestampOffset + 6
    );
  }, [structuralEdges, hawkesTime]);

  const coreTimelineSteps = useMemo(
    () => structuralEdges.filter((e) => !e.isCamouflage),
    [structuralEdges]
  );

  const activeLeadStep = useMemo(() => {
    const reachedCore = coreTimelineSteps.filter((e) => e.timestampOffset <= hawkesTime);
    if (reachedCore.length > 0) {
      return reachedCore[reachedCore.length - 1]!;
    }
    if (activeInFlightEdges.length > 0) {
      return activeInFlightEdges[0]!;
    }
    return coreTimelineSteps[0] || null;
  }, [coreTimelineSteps, hawkesTime, activeInFlightEdges]);

  const cumulativeRoutedUsd = useMemo(
    () => visibleEdges.filter((e) => !e.isCamouflage).reduce((acc, e) => acc + e.amount, 0),
    [visibleEdges]
  );

  const nodeNameById = useMemo(
    () => new Map(rawNodes.map((n) => [n.id, n.entityName])),
    [rawNodes]
  );

  // Sync live moving money-packet positions from Cytoscape node coordinates
  const recomputePackets = useCallback(() => {
    const cy = cyRef.current;
    if (!cy || renderMode !== '2D') {
      setPackets([]);
      return;
    }

    const nextPackets: AnimatedPacket[] = [];
    for (const edge of structuralEdges) {
      if (edge.isCamouflage || hawkesTime <= 0) continue;
      const startWin = Math.max(0, edge.timestampOffset - PULSE_WINDOW);
      if (hawkesTime < startWin || hawkesTime > edge.timestampOffset + 4) continue;

      const srcPos = cy.getElementById(edge.source).renderedPosition();
      const dstPos = cy.getElementById(edge.target).renderedPosition();
      if (!srcPos || !dstPos || (srcPos.x === 0 && srcPos.y === 0 && dstPos.x === 0 && dstPos.y === 0)) {
        continue;
      }

      const span = Math.max(4, edge.timestampOffset - startWin);
      const t = Math.max(0, Math.min(1, (hawkesTime - startWin) / span));
      nextPackets.push({
        id: edge.id,
        x: srcPos.x + (dstPos.x - srcPos.x) * t,
        y: srcPos.y + (dstPos.y - srcPos.y) * t,
        label: `$${(edge.amount / 1000).toFixed(1)}k`,
        isHighRisk: edge.edgeTrustDelta > 0.8,
      });
    }
    setPackets(nextPackets);
  }, [hawkesTime, renderMode, structuralEdges]);

  useEffect(() => {
    recomputePacketsRef.current = recomputePackets;
  }, [recomputePackets]);

  // Build Cytoscape topology ONCE per structural subgraph change (never rebuilt on timeline ticks!)
  useEffect(() => {
    if (renderMode !== '2D' || !cyHostRef.current || structuralNodes.length === 0) return;

    const stageBuckets = new Map<string, number>();
    const stageCounts = new Map<string, number>();
    const stageKeyOf = (n: SubgraphNode) => {
      if (n.isCamouflage) return 'chaff';
      if (n.type === 'mule') return 'col0';
      if (n.type === 'corporate') return 'col1';
      if (n.id === 'AE-EBIL-4412-8819-3301') return 'col2';
      if (n.hopDistance === 2) return 'col3';
      return 'col4';
    };

    structuralNodes.forEach((n) => {
      const k = stageKeyOf(n);
      stageCounts.set(k, (stageCounts.get(k) || 0) + 1);
    });

    const isLight = theme === 'light';
    const labelColor = isLight ? '#0F172A' : '#F1F5F9';
    const labelBg = isLight ? '#FFFFFF' : '#070A12';
    const edgeLabelBg = isLight ? '#F8FAFC' : '#0B111E';

    const elements: cytoscape.ElementDefinition[] = [
      ...structuralNodes.map((n) => {
        const k = stageKeyOf(n);
        const idx = stageBuckets.get(k) || 0;
        stageBuckets.set(k, idx + 1);
        const position = computeStagePosition(n, idx, stageCounts.get(k) || 1);
        return {
          data: {
            id: n.id,
            label: n.entityName.replace(' (Synthetic)', '').slice(0, 20),
            tier: n.tier,
            riskScore: n.riskScore,
            isMule: n.type === 'mule' ? 1 : 0,
            isCamo: n.isCamouflage ? 1 : 0,
          },
          position,
        };
      }),
      ...structuralEdges.map((e) => ({
        data: {
          id: e.id,
          source: e.source,
          target: e.target,
          label: `$${e.amount.toLocaleString()} · ${e.rail}`,
          trust: e.edgeTrustDelta,
          offset: e.timestampOffset,
        },
      })),
    ];

    const cy = cytoscape({
      container: cyHostRef.current,
      elements,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': (ele) => {
              const t = ele.data('tier');
              return t === 1 ? '#EF4444' : t === 2 ? '#F59E0B' : '#10B981';
            },
            label: 'data(label)',
            color: labelColor,
            'font-size': 10,
            'font-weight': 600,
            'text-valign': 'bottom',
            'text-margin-y': 6,
            'text-background-color': labelBg,
            'text-background-opacity': 0.85,
            'text-background-padding': '3px',
            'border-width': 2,
            'border-color': labelBg,
            width: (ele: cytoscape.NodeSingular) =>
              ele.data('tier') === 1 ? 30 : ele.data('tier') === 2 ? 22 : 14,
            height: (ele: cytoscape.NodeSingular) =>
              ele.data('tier') === 1 ? 30 : ele.data('tier') === 2 ? 22 : 14,
          },
        },
        {
          selector: 'node.flow-active',
          style: {
            'border-width': 4,
            'border-color': '#FBBF24',
            width: 36,
            height: 36,
          },
        },
        {
          selector: 'edge',
          style: {
            width: 1.5,
            'line-color': '#64748B',
            'target-arrow-color': '#64748B',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'line-style': 'dashed',
            opacity: 0.16,
            label: '',
            'font-size': 9,
            color: labelColor,
            'text-background-color': edgeLabelBg,
            'text-background-opacity': 0.88,
            'text-background-padding': '2px',
          },
        },
        {
          selector: 'edge.flow-reached',
          style: {
            width: 2.2,
            'line-style': 'solid',
            'line-color': (ele: cytoscape.EdgeSingular) =>
              ele.data('trust') > 0.8 ? '#EF4444' : '#3B82F6',
            'target-arrow-color': (ele: cytoscape.EdgeSingular) =>
              ele.data('trust') > 0.8 ? '#EF4444' : '#3B82F6',
            opacity: 0.9,
            label: 'data(label)',
          },
        },
        {
          selector: 'edge.flow-live',
          style: {
            width: 3.6,
            'line-style': 'solid',
            'line-color': '#FBBF24',
            'target-arrow-color': '#FBBF24',
            opacity: 1,
            label: 'data(label)',
          },
        },
      ],
      layout: {
        name: 'preset',
        fit: true,
        padding: 44,
      },
    });

    cy.on('tap', 'node', (evt) => {
      const id = evt.target.id();
      const found = structuralNodes.find((n) => n.id === id);
      if (found) setSelectedNode(found);
    });

    cy.on('viewport position', () => {
      recomputePacketsRef.current();
    });

    cyRef.current = cy;
    recomputePacketsRef.current();
    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [renderMode, structuralNodes, structuralEdges, theme]);

  // Apply timeline edge & node classes in-place cleanly on every playback tick
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || renderMode !== '2D') return;

    cy.batch(() => {
      const activeNodeIds = new Set<string>();
      cy.edges().forEach((edge) => {
        const offset = Number(edge.data('offset') || 0);
        const startWin = Math.max(0, offset - PULSE_WINDOW);
        const isLive = hawkesTime > 0 && hawkesTime >= startWin && hawkesTime <= offset + 4;
        const isReached = offset <= hawkesTime;

        edge.removeClass('flow-live flow-reached');
        if (isLive) {
          edge.addClass('flow-live');
          activeNodeIds.add(String(edge.data('source')));
          activeNodeIds.add(String(edge.data('target')));
        } else if (isReached) {
          edge.addClass('flow-reached');
        }
      });

      cy.nodes().forEach((node) => {
        if (activeNodeIds.has(node.id())) {
          node.addClass('flow-active');
        } else {
          node.removeClass('flow-active');
        }
      });
    });

    recomputePackets();
  }, [hawkesTime, renderMode, recomputePackets]);

  const toggleFullscreen = () => {
    if (!canvasBoxRef.current) return;
    if (!document.fullscreenElement) {
      canvasBoxRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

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
              { value: '3D', label: '3D View', icon: Box },
              { value: 'LIST', label: 'List', icon: List },
            ]}
          />
        </div>

        <div className="flex items-center gap-1.5">
          <Badge variant="accent" dot>
            {visibleNodes.length} Accounts · {prunedChaffCount} Routine Hidden
          </Badge>
          <Button
            variant="outline"
            size="sm"
            icon={RotateCcw}
            onClick={() => cyRef.current?.fit(undefined, 44)}
          >
            Fit
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={() => {
              const blob = new Blob([JSON.stringify({ nodes: visibleNodes, edges: visibleEdges }, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `money-flow-subgraph-${graphSource.toLowerCase()}.json`;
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

      {/* Sliders: Routine Link Filter & Live Mule Timeline Playback */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-surface border border-line p-3">
        <Slider
          label="Hide Routine Transfers"
          value={Number((trustGate * 100).toFixed(0))}
          onChange={(v) => setTrustGate(Number((v / 100).toFixed(2)))}
          min={0}
          max={95}
          unit="%"
        />

        <div className="flex items-end gap-2">
          <Button
            variant={isPlaying ? 'primary' : 'secondary'}
            size="sm"
            icon={isPlaying ? Pause : Play}
            onClick={handleTogglePlay}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </Button>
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

      {/* Canvas + Synchronized Moving Money Packet Overlay / Accessible Node List */}
      <div className="h-[380px] sm:h-[420px] w-full rounded-xl border border-line bg-canvas overflow-hidden relative">
        {loading ? (
          <div className="p-4">
            <Skeleton className="h-[340px] w-full" />
          </div>
        ) : renderMode === '2D' ? (
          <>
            <div ref={cyHostRef} className="w-full h-full" />
            {packets.length > 0 && (
              <svg
                className="pointer-events-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                {packets.map((pkt) => (
                  <g key={pkt.id} transform={`translate(${pkt.x}, ${pkt.y})`}>
                    <circle r="11" fill="#FBBF24" fillOpacity="0.25" />
                    <circle
                      r="5.5"
                      fill={pkt.isHighRisk ? '#EF4444' : '#F59E0B'}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="-22"
                      y="-24"
                      width="44"
                      height="15"
                      rx="4"
                      fill="#0F172A"
                      stroke="#FBBF24"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="-14"
                      textAnchor="middle"
                      fill="#FDE68A"
                      fontSize="9"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {pkt.label}
                    </text>
                  </g>
                ))}
              </svg>
            )}
          </>
        ) : renderMode === '3D' ? (
          <ErrorBoundary
            viewName="3D WebGL Graph"
            fallback={
              <EmptyState
                title="WebGL Context Fallback"
                description="Switched cleanly to 2D planar topology."
                actionLabel="Use 2D Planar"
                onAction={() => setRenderMode('2D')}
              />
            }
          >
            <ForceGraph3DCanvas
              nodes={visibleNodes}
              edges={visibleEdges}
              onSelectNode={(n) => setSelectedNode(n as unknown as SubgraphNode)}
              onFallbackTo2D={() => setRenderMode('2D')}
            />
          </ErrorBoundary>
        ) : (
          <div className="h-full overflow-y-auto p-3 space-y-1.5">
            {visibleNodes.map((n) => (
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

      {/* Live Mule Transaction Sequence Strip */}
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
                  #{i + 1} · {step.timeLabel || `${step.timestampOffset}%`} (${(step.amount / 1000).toFixed(1)}k)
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
        subtitle="Explore connected accounts and watch mule transactions build up live across the network."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <SegmentedControl
              ariaLabel="Money flow source"
              value={graphSource}
              onChange={(v) => setGraphSource(v)}
              options={[
                { value: 'SCENARIO', label: 'Scenario Cascade' },
                { value: 'TWIN_LEDGER', label: 'Stored Twin Ledger' },
              ]}
            />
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
        }
      />

      <ResizableWorkspace
        storageKey="graph_studio"
        leftPane={leftPane}
        rightPane={rightPane}
        rightTitle="Account Details"
      />
    </div>
  );
}

export default function ForensicGraphStudioPage() {
  return (
    <Suspense fallback={<div className="p-6"><Skeleton className="h-96 w-full" /></div>}>
      <ForensicGraphStudioInner />
    </Suspense>
  );
}
