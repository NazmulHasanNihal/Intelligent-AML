"""
Figure 4.1: Vectorized Streaming Data Engineering Architecture
Standalone publication script for C-STGB monograph.
"""
import sys
from pathlib import Path
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Rectangle

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import setup_plt, save_figure

def generate():
    setup_plt(font_size=9.2, title_size=11.0, label_size=9.2)
    # 2.00:1 landscape canvas matching A4 landscape box (9.69 x 4.85 in)
    fig = plt.figure(figsize=(13.2, 6.6), dpi=300)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_facecolor('#ffffff')
    ax.axis('off')
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)

    # Global title bar
    title_box = FancyBboxPatch((0.012, 0.930), 0.976, 0.058, boxstyle="round,pad=0.008",
                               fc="#0f172a", ec="#0f172a", lw=1.0, zorder=2)
    ax.add_patch(title_box)
    ax.text(0.50, 0.959, "Vectorized Streaming Data Pipeline: DuckDB In-Process OLAP, Apache Arrow & LRU Caching",
            ha='center', va='center', fontsize=11.4, weight='bold', color='#ffffff', zorder=3)

    # =========================================================================
    # TOP HALF: END-TO-END STREAMING DATAFLOW ARCHITECTURE (y: 0.44 -> 0.92)
    # =========================================================================

    # -------------------------------------------------------------------------
    # Stage 1: Omni-Channel Ingress Stream (x: 0.012 -> 0.222)
    # -------------------------------------------------------------------------
    s1_bg = FancyBboxPatch((0.012, 0.445), 0.210, 0.475, boxstyle="round,pad=0.015",
                           fc="#f8fafc", ec="#cbd5e1", lw=1.2, zorder=2)
    ax.add_patch(s1_bg)
    s1_hdr = FancyBboxPatch((0.018, 0.865), 0.198, 0.048, boxstyle="round,pad=0.01",
                            fc="#0284c7", ec="#0284c7", lw=1.0, zorder=3)
    ax.add_patch(s1_hdr)
    ax.text(0.117, 0.889, "1. Omni-Channel Ingress", ha='center', va='center',
            fontsize=9.2, weight='bold', color='#ffffff', zorder=4)

    # Protocol pills
    protocols = [
        ("SWIFT MT103 / ISO-20022", "Cross-Border Core Wires", "#e0f2fe", "#0369a1"),
        ("Bitcoin & EVM Mappings", "UTXO / ERC-20 Event Logs", "#fef3c7", "#b45309"),
        ("Fast P2P / Mobile Money", "bKash / ACH Micro-Transfers", "#dcfce7", "#15803d"),
    ]
    for idx, (p_title, p_sub, p_bg, p_col) in enumerate(protocols):
        y_p = 0.772 - idx * 0.080
        p_box = FancyBboxPatch((0.020, y_p), 0.194, 0.066, boxstyle="round,pad=0.008",
                               fc=p_bg, ec=p_col, lw=1.0, zorder=3)
        ax.add_patch(p_box)
        ax.text(0.117, y_p + 0.043, p_title, ha='center', va='center',
                fontsize=8.0, weight='bold', color=p_col, zorder=4)
        ax.text(0.117, y_p + 0.018, p_sub, ha='center', va='center',
                fontsize=6.9, color="#334155", zorder=4)

    # Kafka buffer tag
    kafka_box = FancyBboxPatch((0.020, 0.456), 0.194, 0.068, boxstyle="round,pad=0.008",
                               fc="#f1f5f9", ec="#94a3b8", lw=1.0, zorder=3)
    ax.add_patch(kafka_box)
    ax.text(0.117, 0.502, "Streaming Ingest Buffer", ha='center', va='center',
            fontsize=7.8, weight='bold', color="#0f172a", zorder=4)
    ax.text(0.117, 0.474, "Kafka / Redpanda: 31,250 tx/s", ha='center', va='center',
            fontsize=7.0, color="#475569", zorder=4)

    # Arrow from Stage 1 to Stage 2
    arr1 = FancyArrowPatch((0.222, 0.680), (0.255, 0.680),
                           arrowstyle='-|>', mutation_scale=13,
                           lw=2.2, color='#0284c7', zorder=5)
    ax.add_patch(arr1)

    # -------------------------------------------------------------------------
    # Stage 2: Dual-Path Ingestion & Caching Engine (x: 0.255 -> 0.515)
    # -------------------------------------------------------------------------
    s2_bg = FancyBboxPatch((0.255, 0.445), 0.260, 0.475, boxstyle="round,pad=0.015",
                           fc="#f8fafc", ec="#cbd5e1", lw=1.2, zorder=2)
    ax.add_patch(s2_bg)
    s2_hdr = FancyBboxPatch((0.260, 0.865), 0.250, 0.048, boxstyle="round,pad=0.008",
                            fc="#0f766e", ec="#0f766e", lw=1.0, zorder=3)
    ax.add_patch(s2_hdr)
    ax.text(0.385, 0.889, "2. Causal Dual-Path Engine", ha='center', va='center',
            fontsize=9.2, weight='bold', color='#ffffff', zorder=4)

    # Fast-Path LRU Cache Card (Top Branch: y 0.692 .. 0.848 -> clean gap below 0.692!)
    fast_box = FancyBboxPatch((0.265, 0.692), 0.240, 0.156, boxstyle="round,pad=0.008",
                              fc="#ecfdf5", ec="#059669", lw=1.4, zorder=3)
    ax.add_patch(fast_box)
    ax.text(0.385, 0.822, "FAST-PATH: In-Memory LRU Cache", ha='center', va='center',
            fontsize=8.2, weight='bold', color='#047857', zorder=4)
    ax.text(0.385, 0.785, "88.4% Hit Rate | 50k nodes", ha='center', va='center',
            fontsize=7.3, color='#065f46', zorder=4)
    ax.text(0.385, 0.748, "Sub-ms Hit SLA: 0.45 ms", ha='center', va='center',
            fontsize=7.7, weight='bold', color='#059669', zorder=4)
    ax.text(0.385, 0.713, "Zero SQL Overhead | Thread-Safe RLock", ha='center', va='center',
            fontsize=6.8, color='#047857', zorder=4)

    # Slow-Path DuckDB Engine Card (Bottom Branch: y 0.458 .. 0.630 -> wide 0.062 gap 0.630..0.692!)
    slow_box = FancyBboxPatch((0.265, 0.458), 0.240, 0.172, boxstyle="round,pad=0.008",
                              fc="#fffbeb", ec="#d97706", lw=1.4, zorder=3)
    ax.add_patch(slow_box)
    ax.text(0.385, 0.605, "SLOW-PATH: Embedded DuckDB OLAP", ha='center', va='center',
            fontsize=8.2, weight='bold', color='#b45309', zorder=4)
    ax.text(0.385, 0.570, "11.6% Cache Misses | Cold Ego Scan", ha='center', va='center',
            fontsize=7.2, color='#92400e', zorder=4)
    ax.text(0.385, 0.535, "Composite B-Tree: (u, t_epoch DESC)", ha='center', va='center',
            fontsize=7.1, weight='bold', color='#b45309', zorder=4)
    ax.text(0.385, 0.500, r"Zero-Lookahead Filter: $t_e \leq t$ (2.1 ms)", ha='center', va='center',
            fontsize=6.9, color='#78350f', zorder=4)
    ax.text(0.385, 0.472, "View: v_canonical_invariants_12d", ha='center', va='center',
            fontsize=6.6, style='italic', color='#92400e', zorder=4)

    # Write-through update arrow in clean dedicated corridor between Slow-Path (0.630) and Fast-Path (0.692)
    upd_arr = FancyArrowPatch((0.465, 0.632), (0.465, 0.690),
                              arrowstyle='-|>', mutation_scale=10,
                              lw=1.4, color='#059669', linestyle='--', zorder=4)
    ax.add_patch(upd_arr)
    ax.text(0.452, 0.661, "Populate Cache", ha='right', va='center', fontsize=6.8, weight='bold',
            color='#047857', bbox=dict(boxstyle="round,pad=0.14", fc="#ffffff", ec="#10b981", lw=0.7), zorder=5)

    # Arrow from Stage 2 to Stage 3
    arr2 = FancyArrowPatch((0.515, 0.680), (0.540, 0.680),
                           arrowstyle='-|>', mutation_scale=13,
                           lw=2.2, color='#0f766e', zorder=5)
    ax.add_patch(arr2)

    # -------------------------------------------------------------------------
    # Stage 3: Apache Arrow Zero-Copy Memory Transport (x: 0.540 -> 0.750)
    # -------------------------------------------------------------------------
    s3_bg = FancyBboxPatch((0.540, 0.445), 0.210, 0.475, boxstyle="round,pad=0.015",
                           fc="#f8fafc", ec="#cbd5e1", lw=1.2, zorder=2)
    ax.add_patch(s3_bg)
    s3_hdr = FancyBboxPatch((0.545, 0.865), 0.200, 0.048, boxstyle="round,pad=0.008",
                            fc="#4338ca", ec="#4338ca", lw=1.0, zorder=3)
    ax.add_patch(s3_hdr)
    ax.text(0.645, 0.889, "3. Apache Arrow C-Interface", ha='center', va='center',
            fontsize=9.2, weight='bold', color='#ffffff', zorder=4)

    # Memory Diagram Box
    mem_box = FancyBboxPatch((0.550, 0.605), 0.190, 0.235, boxstyle="round,pad=0.008",
                             fc="#eef2ff", ec="#6366f1", lw=1.2, zorder=3)
    ax.add_patch(mem_box)
    ax.text(0.645, 0.812, "Shared RAM Virtual Memory", ha='center', va='center',
            fontsize=8.0, weight='bold', color='#3730a3', zorder=4)
    
    # Internal pointer blocks
    ax.text(0.645, 0.762, "DuckDB RecordBatch", ha='center', va='center',
            fontsize=7.4, weight='bold', color='#1e1b4b',
            bbox=dict(boxstyle="round,pad=0.22", fc="#ffffff", ec="#c7d2fe", lw=0.9), zorder=4)
    ax.text(0.645, 0.705, "Pointer Handshake (C ABI)", ha='center', va='center',
            fontsize=7.0, weight='bold', color='#4338ca', zorder=4)
    ax.text(0.645, 0.646, "Zero-Copy Tensor Pointer", ha='center', va='center',
            fontsize=7.4, weight='bold', color='#312e81',
            bbox=dict(boxstyle="round,pad=0.22", fc="#ffffff", ec="#a5b4fc", lw=0.9), zorder=4)

    # Speedup callout badge
    speed_box = FancyBboxPatch((0.550, 0.458), 0.190, 0.128, boxstyle="round,pad=0.008",
                               fc="#f5f3ff", ec="#8b5cf6", lw=1.1, zorder=3)
    ax.add_patch(speed_box)
    ax.text(0.645, 0.556, "44x Ingestion Speedup", ha='center', va='center',
            fontsize=8.4, weight='bold', color='#6d28d9', zorder=4)
    ax.text(0.645, 0.518, "14.2 ms (Copy) -> 0.32 ms", ha='center', va='center',
            fontsize=7.5, weight='bold', color='#5b21b6', zorder=4)
    ax.text(0.645, 0.480, "0 Heap Copies | Zero Ser.", ha='center', va='center',
            fontsize=6.9, color='#7c3aed', zorder=4)

    # Arrow from Stage 3 to Stage 4
    arr3 = FancyArrowPatch((0.750, 0.680), (0.775, 0.680),
                           arrowstyle='-|>', mutation_scale=13,
                           lw=2.2, color='#4338ca', zorder=5)
    ax.add_patch(arr3)

    # -------------------------------------------------------------------------
    # Stage 4: PyTorch Geometric Ego-Graph Tensors (x: 0.775 -> 0.988)
    # -------------------------------------------------------------------------
    s4_bg = FancyBboxPatch((0.775, 0.445), 0.213, 0.475, boxstyle="round,pad=0.015",
                           fc="#f8fafc", ec="#cbd5e1", lw=1.2, zorder=2)
    ax.add_patch(s4_bg)
    s4_hdr = FancyBboxPatch((0.780, 0.865), 0.203, 0.048, boxstyle="round,pad=0.008",
                            fc="#b91c1c", ec="#b91c1c", lw=1.0, zorder=3)
    ax.add_patch(s4_hdr)
    ax.text(0.881, 0.889, "4. PyTorch Geometric", ha='center', va='center',
            fontsize=9.2, weight='bold', color='#ffffff', zorder=4)

    # HeteroData Tensor Representation Card
    pyg_box = FancyBboxPatch((0.785, 0.625), 0.193, 0.215, boxstyle="round,pad=0.008",
                             fc="#fef2f2", ec="#ef4444", lw=1.2, zorder=3)
    ax.add_patch(pyg_box)
    ax.text(0.881, 0.808, "HeteroData Causal Graph", ha='center', va='center',
            fontsize=8.2, weight='bold', color='#991b1b', zorder=4)
    ax.text(0.881, 0.758, r"Nodes: $\mathbf{X}_u \in \mathbb{R}^{N \times d}$", ha='center', va='center',
            fontsize=7.5, color='#7f1d1d', zorder=4)
    ax.text(0.881, 0.710, r"Edges: $\mathbf{E} \in \mathbb{R}^{2 \times M}$", ha='center', va='center',
            fontsize=7.5, color='#7f1d1d', zorder=4)
    ax.text(0.881, 0.660, r"Invariants: $\mathbf{z}_{\mathrm{inv}} \in \mathbb{R}^{12}$", ha='center', va='center',
            fontsize=7.5, weight='bold', color='#b91c1c', zorder=4)

    # Destination Tag: Feed to GNN
    gnn_tag = FancyBboxPatch((0.785, 0.458), 0.193, 0.148, boxstyle="round,pad=0.008",
                             fc="#ffffff", ec="#dc2626", lw=1.2, zorder=3)
    ax.add_patch(gnn_tag)
    ax.text(0.881, 0.568, "To Spatio-Temporal GNN", ha='center', va='center',
            fontsize=8.2, weight='bold', color='#dc2626', zorder=4)
    ax.text(0.881, 0.526, "3-Band Harmonic Attention", ha='center', va='center',
            fontsize=7.2, color='#334155', zorder=4)
    ax.text(0.881, 0.488, "Continuous Message Passing", ha='center', va='center',
            fontsize=7.2, color='#334155', zorder=4)

    # =========================================================================
    # BOTTOM HALF: THREE EMPIRICAL BENCHMARK PANELS (y: 0.025 -> 0.420)
    # =========================================================================

    # Benchmark Panel A
    p_a_bg = FancyBboxPatch((0.012, 0.025), 0.308, 0.395, boxstyle="round,pad=0.012",
                            fc="#ffffff", ec="#cbd5e1", lw=1.2, zorder=2)
    ax.add_patch(p_a_bg)
    ax.text(0.166, 0.392, "(a) End-to-End Ingestion Latency (ms)", ha='center', va='center',
            fontsize=9.2, weight='bold', color='#0f172a', zorder=3)

    bars = [
        ("PostgreSQL + IPC Copy", 14.2, "#ef4444", "14.2 ms (Disk)"),
        ("DuckDB Cold Miss Scan", 2.1, "#f59e0b", "2.1 ms (OLAP)"),
        ("C-STGB LRU Hit (Fast-Path)", 0.45, "#10b981", "0.45 ms (SLA)")
    ]
    for idx, (label, val, bar_color, val_str) in enumerate(bars):
        y_bar = 0.295 - idx * 0.095
        ax.text(0.025, y_bar + 0.042, label, fontsize=7.6, weight='bold', color='#334155', zorder=3)
        ax.add_patch(FancyBboxPatch((0.025, y_bar), 0.270, 0.028, boxstyle="round,pad=0.002",
                                   fc="#f1f5f9", ec="#e2e8f0", lw=0.6, zorder=3))
        w_bar = min(0.270, (val / 15.0) * 0.270)
        ax.add_patch(FancyBboxPatch((0.025, y_bar), w_bar, 0.028, boxstyle="round,pad=0.002",
                                   fc=bar_color, ec=bar_color, lw=0.8, zorder=4))
        if val > 10.0:
            ax.text(0.025 + w_bar - 0.006, y_bar + 0.014, val_str,
                    fontsize=7.0, weight='bold', color="#ffffff", ha='right', va='center', zorder=5)
        else:
            ax.text(0.025 + w_bar + 0.008, y_bar + 0.014, val_str,
                    fontsize=7.0, weight='bold', color=bar_color, ha='left', va='center', zorder=5)

    ax.text(0.166, 0.045, "Speedup: 31.5x vs PostgreSQL | Meets <10ms SLA",
            ha='center', va='center', fontsize=7.2, weight='bold', color='#047857', zorder=3)

    # Benchmark Panel B
    p_b_bg = FancyBboxPatch((0.342, 0.025), 0.312, 0.395, boxstyle="round,pad=0.012",
                            fc="#ffffff", ec="#cbd5e1", lw=1.2, zorder=2)
    ax.add_patch(p_b_bg)
    ax.text(0.498, 0.392, "(b) Memory Copy Overhead & Interface", ha='center', va='center',
            fontsize=9.2, weight='bold', color='#0f172a', zorder=3)

    ax.text(0.355, 0.345, "Legacy Pipeline: 3 Heap Copies / Serialization", fontsize=7.5, weight='bold', color='#dc2626', zorder=3)
    leg_steps = ["SQL Query", "JSON/Proto", "Socket IPC", "PyG Tensor"]
    for i, st in enumerate(leg_steps):
        x_st = 0.355 + i * 0.072
        ax.add_patch(FancyBboxPatch((x_st, 0.282), 0.062, 0.042, boxstyle="round,pad=0.002",
                                   fc="#fee2e2", ec="#f87171", lw=0.8, zorder=3))
        ax.text(x_st + 0.031, 0.303, st, ha='center', va='center', fontsize=6.4, weight='bold', color='#991b1b', zorder=4)
        if i < len(leg_steps) - 1:
            ax.annotate("", xy=(x_st + 0.072, 0.303), xytext=(x_st + 0.062, 0.303),
                        arrowprops=dict(arrowstyle="->", color="#ef4444", lw=1.0), zorder=4)

    ax.text(0.498, 0.256, "Latency: 14.2 ms / 10k edges | 3 Heap Re-allocations",
            ha='center', va='center', fontsize=6.9, color='#b91c1c', zorder=3)

    ax.text(0.355, 0.212, "C-STGB Arrow C-Interface: Zero-Copy Handshake", fontsize=7.5, weight='bold', color='#16a34a', zorder=3)
    ax.add_patch(FancyBboxPatch((0.355, 0.125), 0.285, 0.062, boxstyle="round,pad=0.005",
                               fc="#f0fdf4", ec="#22c55e", lw=1.0, zorder=3))
    ax.text(0.498, 0.168, "Contiguous Shared Memory (Arrow RecordBatch)",
            ha='center', va='center', fontsize=7.2, weight='bold', color='#15803d', zorder=4)
    ax.text(0.498, 0.140, "Pointer Pass via PyCapsule -> Instant PyG (0.32 ms)",
            ha='center', va='center', fontsize=6.8, color='#166534', zorder=4)

    ax.text(0.498, 0.045, "0 Heap Duplications | 44x Tensor Ingest Speedup",
            ha='center', va='center', fontsize=7.2, weight='bold', color='#15803d', zorder=3)

    # Benchmark Panel C (Generous inset padding so y-label & x-label NEVER touch borders or footer)
    p_c_bg = FancyBboxPatch((0.676, 0.025), 0.312, 0.395, boxstyle="round,pad=0.012",
                            fc="#ffffff", ec="#cbd5e1", lw=1.2, zorder=2)
    ax.add_patch(p_c_bg)
    ax.text(0.832, 0.392, "(c) In-Memory LRU Cache Hit Dynamics", ha='center', va='center',
            fontsize=9.2, weight='bold', color='#0f172a', zorder=3)

    ax_inset = fig.add_axes([0.742, 0.145, 0.225, 0.200])
    ax_inset.set_facecolor('#fafbfc')

    capacity_k = np.array([10, 25, 50, 75, 100])
    hit_rate = np.array([54.2, 73.8, 88.4, 89.2, 89.6])

    ax_inset.plot(capacity_k, hit_rate, '-o', lw=2.0, markersize=5.0, color='#059669', zorder=4)
    ax_inset.axhline(88.4, color='#dc2626', linestyle='--', lw=1.2, alpha=0.85, zorder=2)
    ax_inset.text(28, 91.5, "88.4% Hit Plateau", fontsize=7.0, weight='bold', color='#dc2626')

    ax_inset.set_xlabel("Cache Capacity (k entities)", fontsize=7.4, weight='bold', color='#0f172a', labelpad=3)
    ax_inset.set_ylabel("Hit Rate (%)", fontsize=7.4, weight='bold', color='#0f172a', labelpad=3)
    ax_inset.set_xlim(5, 105)
    ax_inset.set_ylim(42, 102)
    ax_inset.set_xticks([10, 50, 100])
    ax_inset.set_xticklabels(['10k', '50k', '100k'], fontsize=6.8)
    ax_inset.set_yticks([50, 70, 88, 100])
    ax_inset.set_yticklabels(['50%', '70%', '88%', '100%'], fontsize=6.8)
    ax_inset.grid(True, linestyle=':', alpha=0.55, color='#cbd5e1')

    ax.text(0.832, 0.045, "Footprint: ~250 MB (50k nodes) | 88.4% Hits",
            ha='center', va='center', fontsize=7.2, weight='bold', color='#047857', zorder=3)

    return fig


if __name__ == "__main__":
    fig = generate()
    save_figure(fig, "fig4_1_duckdb_arrow_pipeline", pad_inches=0.05)
    plt.close(fig)
