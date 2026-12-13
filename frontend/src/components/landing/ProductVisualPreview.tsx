'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ExternalLink, ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';

const SAMPLE_QUEUE = [
  {
    id: 'ALT-994821',
    entity: 'Padma Loom & Agro Export Ltd',
    rail: 'SWIFT MT700',
    amountUsd: '$182,000.00',
    amountBdt: '৳2,18,40,000',
    setLabel: 'Urgent Hold',
    tier: 'Tier 1 Hold',
    tierStyle: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
    action: 'Settlement Hold',
    href: '/triage?alertId=ALT-994821&inspect=true'
  },
  {
    id: 'ALT-884012',
    entity: 'Surma River MFS Agent Desk',
    rail: 'bKash / Nagad Agent',
    amountUsd: '$7,950.00',
    amountBdt: '৳9,54,000',
    setLabel: 'Officer Review',
    tier: 'Tier 2 Review',
    tierStyle: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    action: 'Analyst Queue',
    href: '/triage?tier=tier2'
  },
  {
    id: 'ALT-771204',
    entity: 'Karnafuli Alloy Corporate Payroll',
    rail: 'ISO 20022 RTGS',
    amountUsd: '$218,400.00',
    amountBdt: '৳2,62,08,000',
    setLabel: 'Auto-Clear',
    tier: 'Tier 3 Clear',
    tierStyle: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    action: 'Auto-Cleared',
    href: '/triage?tier=tier3'
  }
];

export const ProductVisualPreview: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'TRIAGE' | 'GRAPH'>('TRIAGE');
  const [selectedNode, setSelectedNode] = useState<'APPLICANT' | 'CUSTOMS' | 'BENEFICIARY'>('APPLICANT');

  const nodeDetails = {
    APPLICANT: {
      title: 'Padma Loom & Agro Export Ltd (Synthetic Applicant)',
      bic: 'BDMKBDDH — Bengal Delta Merchants Bank (Demo)',
      metric: 'Pass-Through 96.4% · Risk 94%',
      summary: '94% of trade funds sent offshore within 15 minutes across 3 intermediaries.'
    },
    CUSTOMS: {
      title: 'Chattogram Customs Record #C-1882910',
      bic: 'HS 5201.00 · Cotton, not carded or combed',
      metric: 'Price Overcharge +333.3% ($9.10 vs $2.10/kg)',
      summary: 'Declared invoice ($182,000.00) exceeds 90-day UN Comtrade baseline ($42,000.00) by $140,000.00.'
    },
    BENEFICIARY: {
      title: 'Coral Dunes Commodities FZE (Beneficiary)',
      bic: 'EBILAEAD — Jebel Ali Free Zone (AEJEA)',
      metric: 'Link Strength 91% · 2-Hop Destination',
      summary: 'AIS vessel telemetry shows corridor mismatch from Jebel Ali (AEJEA) to Chattogram Port (BDCGP).'
    }
  }[selectedNode];

  return (
    <div className="w-full rounded-xl bg-panel border border-line overflow-hidden text-fg">
      {/* Window Header */}
      <div className="px-4 py-2.5 bg-panel border-b border-line flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-muted">
            intelligent-aml.workspace
          </span>
          <div className="flex items-center bg-panel p-0.5 rounded-md border border-line text-xs font-mono">
            <button
              type="button"
              onClick={() => setActiveTab('TRIAGE')}
              className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                activeTab === 'TRIAGE' ? 'bg-surface text-fg font-semibold' : 'text-muted hover:text-fg'
              }`}
            >
              Alert Queue
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('GRAPH')}
              className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                activeTab === 'GRAPH' ? 'bg-surface text-fg font-semibold' : 'text-muted hover:text-fg'
              }`}
            >
              Flow Topology
            </button>
          </div>
        </div>

        <Link
          href="/app"
          className="text-xs font-mono font-semibold text-accent hover:opacity-80 flex items-center gap-1"
        >
          <span>Open Live Console</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {activeTab === 'TRIAGE' ? (
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted pb-2 border-b border-line">
            <span>Simulated Sample Feed · 99.04% Empirical Conformal Coverage (α = 0.01)</span>
            <span className="text-accent">0.62% calibrated FP rate (14-dataset benchmark)</span>
          </div>

          <div className="divide-y divide-line border border-line rounded-lg overflow-hidden bg-panel">
            <div className="grid grid-cols-12 gap-2 px-3 py-2 text-xs font-mono uppercase tracking-wider text-muted bg-panel">
              <span className="col-span-2">Alert</span>
              <span className="col-span-4">Entity &amp; Rail</span>
              <span className="col-span-2 text-right">Exposure</span>
              <span className="col-span-2 text-center">Decision</span>
              <span className="col-span-2 text-right">Disposition</span>
            </div>

            {SAMPLE_QUEUE.map((row) => (
              <Link
                key={row.id}
                href={row.href}
                className="grid grid-cols-12 gap-2 items-center px-3 py-2.5 text-xs hover:bg-surface transition-colors group"
              >
                <span className="col-span-2 font-mono font-semibold text-fg group-hover:text-accent transition-colors">
                  {row.id}
                </span>
                <div className="col-span-4 min-w-0">
                  <div className="text-fg font-medium truncate">{row.entity}</div>
                  <div className="text-xs font-mono text-muted truncate">{row.rail}</div>
                </div>
                <div className="col-span-2 text-right font-mono tabular-aml">
                  <div className="text-fg">{row.amountUsd}</div>
                  <div className="text-xs text-muted">{row.amountBdt}</div>
                </div>
                <div className="col-span-2 text-center">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-mono border ${row.tierStyle}`}>
                    {row.setLabel}
                  </span>
                </div>
                <div className="col-span-2 text-right flex items-center justify-end gap-1.5 text-xs font-mono text-muted">
                  <span className="hidden sm:inline">{row.action}</span>
                  <ExternalLink className="w-3 h-3 text-muted group-hover:text-fg" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-muted">
            <span>Money Flow Map: CASE-2026-0881</span>
            <span>Click a box to inspect details</span>
          </div>

          <div className="rounded-lg border border-line bg-panel p-4">
            <svg viewBox="0 0 680 180" className="w-full h-44" role="img" aria-label="Directional TBML transaction flow graph">
              <defs>
                <marker id="arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
                </marker>
                <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
                </marker>
              </defs>

              {/* Edges */}
              <path d="M 185 90 C 235 90, 245 55, 290 55" stroke="#f59e0b" strokeWidth="2" fill="none" markerEnd="url(#arrow-amber)" />
              <path d="M 415 55 C 460 55, 470 90, 515 90" stroke="#f43f5e" strokeWidth="2" strokeDasharray="4 3" fill="none" markerEnd="url(#arrow-red)" />
              <path d="M 185 98 L 515 98" stroke="#f43f5e" strokeWidth="2.5" fill="none" markerEnd="url(#arrow-red)" />

              {/* Edge Labels */}
              <text x="345" y="122" textAnchor="middle" fill="#fda4af" fontSize="10" fontFamily="monospace">
                MT700 Wire · $182,000.00 USD
              </text>
              <text x="235" y="60" textAnchor="middle" fill="#fcd34d" fontSize="9" fontFamily="monospace">
                BoE #C-1882910
              </text>

              {/* Node 1: Applicant */}
              <g onClick={() => setSelectedNode('APPLICANT')} className="cursor-pointer">
                <rect
                  x="20"
                  y="62"
                  width="165"
                  height="56"
                  rx="8"
                  fill={selectedNode === 'APPLICANT' ? '#192231' : '#0D121A'}
                  stroke={selectedNode === 'APPLICANT' ? '#f43f5e' : '#263244'}
                  strokeWidth="1.5"
                />
                <text x="32" y="84" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
                  Padma Loom Export (BD)
                </text>
                <text x="32" y="102" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  BDMKBDDH · 94% Risk
                </text>
              </g>

              {/* Node 2: Customs */}
              <g onClick={() => setSelectedNode('CUSTOMS')} className="cursor-pointer">
                <rect
                  x="295"
                  y="24"
                  width="120"
                  height="52"
                  rx="8"
                  fill={selectedNode === 'CUSTOMS' ? '#192231' : '#0D121A'}
                  stroke={selectedNode === 'CUSTOMS' ? '#f59e0b' : '#263244'}
                  strokeWidth="1.5"
                />
                <text x="307" y="45" fill="#f8fafc" fontSize="10.5" fontWeight="bold" fontFamily="sans-serif">
                  ASYCUDA Customs
                </text>
                <text x="307" y="61" fill="#fbbf24" fontSize="9.5" fontFamily="monospace">
                  +333.3% Overpriced
                </text>
              </g>

              {/* Node 3: Beneficiary */}
              <g onClick={() => setSelectedNode('BENEFICIARY')} className="cursor-pointer">
                <rect
                  x="520"
                  y="62"
                  width="145"
                  height="56"
                  rx="8"
                  fill={selectedNode === 'BENEFICIARY' ? '#192231' : '#0D121A'}
                  stroke={selectedNode === 'BENEFICIARY' ? '#f43f5e' : '#263244'}
                  strokeWidth="1.5"
                />
                <text x="532" y="84" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
                  Coral Dunes FZE (AE)
                </text>
                <text x="532" y="102" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  EBILAEAD · Jebel Ali
                </text>
              </g>
            </svg>

            <div className="mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold text-fg">{nodeDetails.title}</div>
                <div className="text-muted text-xs mt-0.5">{nodeDetails.summary}</div>
              </div>
              <div className="text-right font-mono text-xs">
                <div className="text-accent">{nodeDetails.metric}</div>
                <div className="text-muted">{nodeDetails.bic}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
