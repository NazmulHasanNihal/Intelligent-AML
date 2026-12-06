'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import cytoscape from 'cytoscape';
import {
  Box,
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
  edgeTrustDelta: number;
  isCamouflage: boolean;
}

const SCENARIOS = [
  { id: 'meghna', label: 'Trade Overpricing', node: 'BD22-EBLB-4829-1092-8823' },
  { id: 'mfs', label: 'Split Cash Ring', node: 'MFS-BKASH-0171-8840' },
  { id: 'offshore', label: 'Offshore Transfers', node: 'KY-CIMA-7719-4402-1102' },
];

function ForensicGraphStudioInner() {
  const searchParams = useSearchParams();
  const initialNode = searchParams?.get('node') || 'BD22-EBLB-4829-1092-8823';

  const { setFourEyesModalOpen, mergeEntityCluster, freezeAccount } = useAppStore();

  const [rootNode, setRootNode] = useState(initialNode);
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
  const [mergeTargetId, setMergeTargetId] = useState<string>('BD22-SCBL-9912-3341-7719');

  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const cyHostRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/v1/graph/subgraph/${encodeURIComponent(rootNode)}?hops=${hops}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setRawNodes(d.nodes || []);
        setRawEdges(d.edges || []);
        setSelectedNode(d.nodes?.[0] || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rootNode, hops]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setHawkesTime((prev) => (prev >= 100 ? 15 : prev + 5));
    }, 350);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const visibleEdges = useMemo(() => {
    return rawEdges.filter(
      (e) => e.edgeTrustDelta >= trustGate && e.timestampOffset <= hawkesTime
    );
  }, [rawEdges, trustGate, hawkesTime]);

  const prunedChaffCount = useMemo(
    () => rawEdges.filter((e) => e.edgeTrustDelta < trustGate).length,
    [rawEdges, trustGate]
  );

  const visibleNodes = useMemo(() => {
    const connected = new Set<string>([rootNode]);
    visibleEdges.forEach((e) => {
      connected.add(e.source);
      connected.add(e.target);
    });
    return rawNodes.filter((n) => connected.has(n.id) || n.tier === 1);
  }, [rawNodes, visibleEdges, rootNode]);

  // Cytoscape 2D Planar Renderer with Barnes-Hut repulsion + zoom-based label occlusion
  useEffect(() => {
    if (renderMode !== '2D' || !cyHostRef.current || visibleNodes.length === 0) return;

    const elements: cytoscape.ElementDefinition[] = [
      ...visibleNodes.map((n) => ({
        data: {
          id: n.id,
          label: n.entityName.slice(0, 18),
          tier: n.tier,
          riskScore: n.riskScore,
        },
      })),
      ...visibleEdges.map((e) => ({
        data: {
          id: e.id,
          source: e.source,
          target: e.target,
          label: `$${e.amount.toLocaleString()}`,
          trust: e.edgeTrustDelta,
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
            color: '#F1F5F9',
            'font-size': 10,
            'min-zoomed-font-size': 10,
            'text-valign': 'bottom',
            'text-margin-y': 5,
            'text-background-color': '#070A12',
            'text-background-opacity': 0.75,
            'text-background-padding': '2px',
            width: (ele: cytoscape.NodeSingular) =>
              ele.data('tier') === 1 ? 28 : ele.data('tier') === 2 ? 20 : 14,
            height: (ele: cytoscape.NodeSingular) =>
              ele.data('tier') === 1 ? 28 : ele.data('tier') === 2 ? 20 : 14,
          },
        },
        {
          selector: 'edge',
          style: {
            width: (ele: cytoscape.EdgeSingular) => (ele.data('trust') > 0.8 ? 2.2 : 1),
            'line-color': (ele: cytoscape.EdgeSingular) =>
              ele.data('trust') > 0.8 ? '#EF4444' : '#475569',
            'target-arrow-color': (ele: cytoscape.EdgeSingular) =>
              ele.data('trust') > 0.8 ? '#EF4444' : '#475569',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
          },
        },
      ],
      layout: {
        name: 'cose',
        animate: false,
        nodeRepulsion: () => 38000,
        nodeOverlap: 48,
        idealEdgeLength: () => 170,
        padding: 40,
      },
    });

    cy.on('tap', 'node', (evt) => {
      const id = evt.target.id();
      const found = visibleNodes.find((n) => n.id === id);
      if (found) setSelectedNode(found);
    });

    cyRef.current = cy;
    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [renderMode, visibleNodes, visibleEdges]);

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
            onClick={() => cyRef.current?.fit(undefined, 36)}
          >
            Fit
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

      {/* Sliders: Routine Link Filter & Timeline Playback */}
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
            variant="secondary"
            size="sm"
            icon={isPlaying ? Pause : Play}
            onClick={() => setIsPlaying(!isPlaying)}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </Button>
          <Slider
            label="Timeline Playback"
            value={hawkesTime}
            onChange={setHawkesTime}
            min={10}
            max={100}
            unit="%"
          />
        </div>
      </div>

      {/* Canvas / Accessible Node List */}
      <div className="h-[420px] sm:h-[460px] w-full rounded-xl border border-line bg-canvas overflow-hidden relative">
        {loading ? (
          <div className="p-4">
            <Skeleton className="h-[360px] w-full" />
          </div>
        ) : renderMode === '2D' ? (
          <div ref={cyHostRef} className="w-full h-full" />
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
            {selectedNode.tier === 1 ? 'HIGH-RISK CORRIDOR' : 'CLEARED'}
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
        subtitle="Explore connected accounts, transfer chains, and timeline activity."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {SCENARIOS.map((sc) => (
              <Button
                key={sc.id}
                variant={rootNode === sc.node ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setRootNode(sc.node)}
              >
                {sc.label}
              </Button>
            ))}
          </div>
        }
      />

      <ResizableWorkspace
        storageKey="graph_studio"
        leftPane={leftPane}
        rightPane={rightPane}
        rightTitle="360° Node Inspector"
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
