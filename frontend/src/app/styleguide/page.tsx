'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { type ColumnDef } from '@tanstack/react-table';
import {
  Activity,
  ArrowLeft,
  Bell,
  FileText,
  Lock,
  Moon,
  ShieldAlert,
  Sliders,
  Sun,
} from 'lucide-react';
import {
  Badge,
  BentoGrid,
  BentoTile,
  Button,
  DataTable,
  Dialog,
  DialogContent,
  DialogTrigger,
  Drawer,
  EmptyState,
  FileDropzone,
  GlassPanel,
  IconButton,
  Input,
  KpiTile,
  MobileSheet,
  MultiSelect,
  PageHeader,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ResizableWorkspace,
  RiskPill,
  SegmentedControl,
  Select,
  Skeleton,
  Slider,
  SortableEvidenceList,
  Stepper,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  type DataTableFacet,
  type EvidenceRecordItem,
  type IngestedEvidenceFile,
} from '@/components/ui';

interface SampleRow {
  id: string;
  entity: string;
  tier: 'tier-1' | 'tier-2' | 'tier-3';
  rail: string;
  typology: string;
  amountBdt: number;
  slaMinutes: number;
  status: string;
}

const SAMPLE_ROWS: SampleRow[] = [
  {
    id: 'ALT-994821',
    entity: 'Meghna Industrial & Agro Ltd',
    tier: 'tier-1',
    rail: 'SWIFT MT700',
    typology: 'TBML Over-Invoicing',
    amountBdt: 5820000,
    slaMinutes: 38,
    status: 'PENDING_TRIAGE',
  },
  {
    id: 'ALT-994824',
    entity: 'Padma Retail Cash Aggregator',
    tier: 'tier-2',
    rail: 'bKash / MFS',
    typology: 'CTR Structuring',
    amountBdt: 954000,
    slaMinutes: 112,
    status: 'UNDER_REVIEW',
  },
  {
    id: 'ALT-994829',
    entity: 'Bengal Knitwear Export Co',
    tier: 'tier-3',
    rail: 'BEFTN / RTGS',
    typology: 'Verified Payroll',
    amountBdt: 1450000,
    slaMinutes: 480,
    status: 'AUTO_CLEARED',
  },
];

const SAMPLE_COLUMNS: ColumnDef<SampleRow, unknown>[] = [
  {
    accessorKey: 'id',
    header: 'Alert ID',
    cell: ({ row }) => (
      <span className="font-mono font-semibold text-accent tabular-aml">{row.original.id}</span>
    ),
  },
  {
    accessorKey: 'entity',
    header: 'Entity',
  },
  {
    accessorKey: 'tier',
    header: 'CRC Tier',
    cell: ({ row }) => <RiskPill tier={row.original.tier} />,
  },
  {
    accessorKey: 'rail',
    header: 'Rail',
    cell: ({ row }) => <span className="font-mono text-muted">{row.original.rail}</span>,
  },
  {
    accessorKey: 'amountBdt',
    header: 'Exposure (BDT)',
    cell: ({ row }) => (
      <span className="font-mono font-semibold tabular-aml">
        ৳{row.original.amountBdt.toLocaleString('en-IN')}
      </span>
    ),
  },
  {
    accessorKey: 'slaMinutes',
    header: 'SLA',
    cell: ({ row }) => (
      <span className="font-mono tabular-aml text-muted">{row.original.slaMinutes}m</span>
    ),
  },
];

const SAMPLE_FACETS: DataTableFacet<SampleRow>[] = [
  {
    id: 'tier',
    label: 'CRC Tier',
    accessor: (r) => r.tier,
    options: [
      { value: 'tier-1', label: 'Tier 1 Hold' },
      { value: 'tier-2', label: 'Tier 2 Review' },
      { value: 'tier-3', label: 'Tier 3 Clear' },
    ],
  },
  {
    id: 'rail',
    label: 'Rail',
    accessor: (r) => r.rail,
    options: [
      { value: 'SWIFT MT700', label: 'SWIFT MT700' },
      { value: 'bKash / MFS', label: 'bKash / MFS' },
      { value: 'BEFTN / RTGS', label: 'BEFTN / RTGS' },
    ],
  },
];

function ThemeSpecimenCard({ mode }: { mode: 'dark' | 'light' }) {
  return (
    <div
      data-theme={mode}
      className="rounded-2xl border border-line bg-canvas p-5 text-fg space-y-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-accent">
            {mode === 'dark' ? 'Night Ledger (Default)' : 'Federal Paper (Light)'}
          </span>
          <h3 className="text-sm font-semibold text-fg mt-0.5">
            {mode === 'dark' ? 'Obsidian Terminal Palette' : 'Daylight Compliance Ledger'}
          </h3>
        </div>
        <Badge variant={mode === 'dark' ? 'accent' : 'info'} dot>
          data-theme=&quot;{mode}&quot;
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <KpiTile
          title="Tier 1 Hold"
          value="14"
          helper="SLA < 45m"
          icon={ShieldAlert}
          tone="tier-1"
        />
        <KpiTile
          title="Noise Reduction"
          value="84.2%"
          helper="alpha = 0.01"
          icon={Activity}
          tone="accent"
        />
        <KpiTile
          title="Exposure"
          value="৳58.2L"
          helper="$48,500 USD"
          icon={Lock}
          tone="neutral"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <RiskPill tier="tier-1" />
        <RiskPill tier="tier-2" />
        <RiskPill tier="tier-3" />
        <Badge variant="accent" dot>
          goAML v4.2
        </Badge>
        <Badge variant="neutral">MLPA 2012</Badge>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm">
          Ratify Hold
        </Button>
        <Button variant="secondary" size="sm">
          Dispatch RFI
        </Button>
        <Button variant="outline" size="sm">
          Export XML
        </Button>
        <Button variant="danger" size="sm">
          Freeze Account
        </Button>
      </div>

      <GlassPanel beam className="p-3">
        <p className="text-xs font-medium text-fg">GlassPanel (Public Routes Only)</p>
        <p className="text-xs text-muted mt-0.5">
          Subtle glass surface reserved strictly for / and /governance.
        </p>
      </GlassPanel>
    </div>
  );
}

export default function StyleguidePage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isLight = mounted && theme === 'light';
  const [segment, setSegment] = useState<'bd' | 'us' | 'eu'>('bd');
  const [switchOn, setSwitchOn] = useState(true);
  const [selectVal, setSelectVal] = useState('BD_BFIU');
  const [sliderVal, setSliderVal] = useState(99);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [tags, setTags] = useState<string[]>(['TBML', 'ASYCUDA_DEV']);
  const [files, setFiles] = useState<IngestedEvidenceFile[]>([]);
  const [evidence, setEvidence] = useState<EvidenceRecordItem[]>([
    {
      id: 'EV-1',
      title: 'SWIFT MT700 Documentary Credit LC-88412',
      category: 'MT700',
      sha256: '8f4c12a9d03e7b11c8a9e2b3f1c7a4e8d2b1f09a12c3d4e5f6a7b8c9d0e1f2a3',
      timestamp: '2026-12-03T09:15:00Z',
    },
    {
      id: 'EV-2',
      title: 'Chattogram Port ASYCUDA Bill of Entry #C-94102',
      category: 'ASYCUDA',
      sha256: '3a7e91f4c82d0b66e1a4c3b2d9f8e7a6c5b4a3d2e1f0a9b8c7d6e5f4a3b2c1d0',
      timestamp: '2026-12-03T09:22:00Z',
    },
  ]);

  return (
    <div className="min-h-screen bg-canvas text-fg p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
      <PageHeader
        title="Intelligent-AML Institutional Design System"
        subtitle="Internal component & theme verification route (noindex) — Night Ledger & Federal Paper"
        badge={<Badge variant="accent">Platform v3.5</Badge>}
        actions={
          <>
            <Link href="/">
              <Button variant="outline" size="sm" icon={ArrowLeft}>
                Landing
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="sm"
              icon={isLight ? Moon : Sun}
              onClick={() => setTheme(isLight ? 'dark' : 'light')}
            >
              {isLight ? 'Switch Dark' : 'Switch Light'}
            </Button>
          </>
        }
      />

      {/* Side-by-side Dark & Light Theme Specimens */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-fg">Dual Theme Specimens</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ThemeSpecimenCard mode="dark" />
          <ThemeSpecimenCard mode="light" />
        </div>
      </section>

      {/* Interactive Primitives Matrix */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-fg">Core Interactive Primitives</h2>
        <BentoGrid className="lg:grid-cols-3">
          <BentoTile className="space-y-3">
            <span className="text-xs font-mono text-muted uppercase">Controls & Inputs</span>
            <Input label="Entity Account" placeholder="BD22-EBLB-4829-1092-8823" />
            <Select
              ariaLabel="Jurisdiction Selector"
              value={selectVal}
              onValueChange={setSelectVal}
              options={[
                { value: 'BD_BFIU', label: 'BD_BFIU (MLPA 2012)' },
                { value: 'US_FINCEN', label: 'US_FINCEN (BSA / FinCEN)' },
                { value: 'EU_AMLA', label: 'EU_AMLA (6AMLD / AI Act)' },
              ]}
            />
            <SegmentedControl
              ariaLabel="Jurisdiction toggle"
              value={segment}
              onChange={setSegment}
              options={[
                { value: 'bd', label: 'BD' },
                { value: 'us', label: 'US' },
                { value: 'eu', label: 'EU' },
              ]}
            />
            <Switch
              checked={switchOn}
              onCheckedChange={setSwitchOn}
              label="4-Eyes Maker-Checker Lock"
            />
            <Slider
              label="Conformal Coverage (1 - alpha)"
              value={sliderVal}
              onChange={setSliderVal}
              min={90}
              max={99}
              unit="%"
            />
          </BentoTile>

          <BentoTile className="space-y-3">
            <span className="text-xs font-mono text-muted uppercase">Overlays, Tabs & Tooltips</span>
            <Tabs defaultValue="drivers">
              <TabsList>
                <TabsTrigger value="drivers">Drivers</TabsTrigger>
                <TabsTrigger value="kyc">KYC</TabsTrigger>
                <TabsTrigger value="audit">Audit</TabsTrigger>
              </TabsList>
              <TabsContent value="drivers" className="text-xs text-muted">
                ASYCUDA cotton unit-price divergence: +333.7% above 90-day HS-5201 baseline.
              </TabsContent>
              <TabsContent value="kyc" className="text-xs text-muted">
                RJSC Dhaka #C-94821/2014 | EDD Active Hold.
              </TabsContent>
              <TabsContent value="audit" className="text-xs text-muted">
                SHA-256 hash chain verified across 14 blocks.
              </TabsContent>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="secondary" size="sm">
                    Open Dialog
                  </Button>
                </DialogTrigger>
                <DialogContent
                  title="Dual-Control Ratification"
                  description="Verify cryptographic action payload before ledger append."
                >
                  <p className="text-xs text-muted">
                    Dialog built on @radix-ui/react-dialog with accessible focus trap.
                  </p>
                </DialogContent>
              </Dialog>

              <Button variant="secondary" size="sm" onClick={() => setDrawerOpen(true)}>
                Desktop Drawer
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setSheetOpen(true)}>
                Mobile Vaul Sheet
              </Button>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" icon={Sliders}>
                    Popover
                  </Button>
                </PopoverTrigger>
                <PopoverContent>
                  <p className="text-xs text-fg font-semibold">Conformal Alpha = 0.01</p>
                  <p className="text-xs text-muted mt-1">
                    Empirical Missed-Illicit Rate (FNR): 0.76% (bounded FNR &lt;= 0.01).
                  </p>
                </PopoverContent>
              </Popover>

              <Tooltip content="60-second audited PII reveal">
                <IconButton icon={Bell} label="Inspect notification" variant="outline" />
              </Tooltip>
            </div>
          </BentoTile>

          <BentoTile className="space-y-3">
            <span className="text-xs font-mono text-muted uppercase">Feedback & Skeleton</span>
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-10 w-full" />
            <EmptyState
              title="Queue Clear"
              description="All Tier 1 holds have been dispositioned within SLA."
            />
          </BentoTile>
        </BentoGrid>
      </section>

      {/* Stepper */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-fg">Workflow Stepper</h2>
        <Stepper
          steps={[
            { id: 's1', label: 'Ingest & Conformal Score', detail: '11.8ms P95', status: 'complete' },
            { id: 's2', label: 'Analyst Triage & Evidence', detail: 'In Progress', status: 'current' },
            { id: 's3', label: '4-Eyes Checker Sign-Off', detail: 'MLCO Queue', status: 'upcoming' },
            { id: 's4', label: 'goAML v4.2 XML Filing', detail: 'BFIU STR-1', status: 'upcoming' },
          ]}
        />
      </section>

      {/* diceui Primitives */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BentoTile className="space-y-3">
          <h2 className="text-sm font-semibold text-fg">
            Evidence File Dropzone (Live WebCrypto SHA-256)
          </h2>
          <FileDropzone
            files={files}
            onFilesAdded={(added) => setFiles((prev) => [...prev, ...added])}
            onRemoveFile={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
          />
        </BentoTile>

        <BentoTile className="space-y-3">
          <h2 className="text-sm font-semibold text-fg">
            Multi-Select Tags & Sortable Evidence List
          </h2>
          <MultiSelect
            selected={tags}
            onChange={setTags}
            allowCreate
            options={[
              { value: 'TBML', label: 'TBML Over-Invoicing' },
              { value: 'ASYCUDA_DEV', label: 'ASYCUDA Divergence' },
              { value: 'CTR_STRUCT', label: 'CTR Structuring' },
              { value: 'PEP_MATCH', label: 'PEP Screening Hit' },
            ]}
          />
          <SortableEvidenceList
            items={evidence}
            onReorder={setEvidence}
            onRemove={(id) => setEvidence((prev) => prev.filter((e) => e.id !== id))}
          />
        </BentoTile>
      </section>

      {/* tablecn Data Table */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-fg">
          Enterprise Data Table (tablecn Pattern)
        </h2>
        <DataTable
          data={SAMPLE_ROWS}
          columns={SAMPLE_COLUMNS}
          facets={SAMPLE_FACETS}
          stickyColumnId="id"
        />
      </section>

      {/* react-resizable-panels Split Workspace */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-fg">
          Resizable Split Workspace (Double-Click Divider to Reset 50/50)
        </h2>
        <ResizableWorkspace
          storageKey="styleguide_demo"
          leftPane={
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-fg">
                <FileText className="w-4 h-4 text-accent" strokeWidth={1.5} />
                <span>Primary Triage Queue Pane</span>
              </div>
              <p className="text-xs text-muted">
                Cookie-persisted split ratio with keyboard resize support and automatic vaul sheet collapse below 1024px.
              </p>
            </div>
          }
          rightPane={
            <div className="space-y-2">
              <span className="text-xs font-semibold text-fg block">Secondary Forensic Pane</span>
              <RiskPill tier="tier-1" />
              <p className="text-xs text-muted">
                Empirical Missed-Illicit Rate (FNR): 0.76% (bounded FNR &lt;= alpha = 0.01).
              </p>
            </div>
          }
        />
      </section>

      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="360° Entity Inspector"
        description="Meghna Industrial & Agro Ltd — BD22-EBLB-4829-1092-8823"
      >
        <p className="text-xs text-muted">
          Desktop right-hand Radix inspector drawer with focus management.
        </p>
      </Drawer>

      <MobileSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Mobile Vaul Sheet"
        description="Swipe down to dismiss"
      >
        <p className="text-xs text-muted">
          Touch-first bottom drawer built with Vaul and 44x44px close controls.
        </p>
      </MobileSheet>
    </div>
  );
}
