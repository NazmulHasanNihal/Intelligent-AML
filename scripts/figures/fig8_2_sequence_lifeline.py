"""
Figure 8.2: Real-Time Operational UML Sequence Lifeline
Complete layout decompression:
  - 2.00:1 landscape canvas (14.4 x 7.2 in) tailored to A4 \LandscapeFig
  - Spacious actor headers with 2-line wrapped titles so zero text touches box edges
  - Clean vertical staggering & wide message placement so ZERO sequence labels overlap lifelines or adjacent messages
"""
import sys
from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.patches as patches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (
    setup_plt, save_figure,
    COLOR_INGEST, COLOR_INGEST_BG,
    COLOR_GNN, COLOR_GNN_BG,
    COLOR_SAFE, COLOR_SAFE_BG,
    COLOR_DARK, COLOR_MUTED
)


def generate():
    setup_plt(font_size=9.5, title_size=11.0, label_size=9.5)
    fig, ax = plt.subplots(figsize=(14.4, 7.2), dpi=300)
    ax.axis("off")
    ax.set_xlim(0.0, 100.0)
    ax.set_ylim(0.0, 100.0)

    ax.add_patch(patches.Rectangle((0, 0), 100, 100, facecolor="#ffffff", edgecolor="none"))

    # Top Header Banner
    ax.add_patch(patches.Rectangle((1.2, 92.4), 97.6, 6.6, facecolor=COLOR_DARK, edgecolor="none"))
    ax.text(2.8, 96.7, "REAL-TIME OPERATIONAL SEQUENCE LIFELINE & EXECUTION TRACE",
            ha="left", va="center", fontsize=11.0, fontweight="bold", color="#ffffff")
    ax.text(2.8, 94.0, "Deterministic Pipeline: Ingress -> Cache -> GNN Pass -> Conformal Triage -> Swarm -> Merkle WORM",
            ha="left", va="center", fontsize=8.0, color="#cbd5e1")

    ax.add_patch(patches.Rectangle((74.8, 93.2), 22.8, 5.0, facecolor="#065f46", edgecolor="#10b981", lw=1.1))
    ax.text(86.2, 95.7, "FAST-PATH: 0.45 ms (SLA < 10 ms)",
            ha="center", va="center", fontsize=8.0, fontweight="bold", color="#ecfdf5")

    # 6 Well-Spaced Lifeline Actors
    actors = [
        {"name": "Core Banking",      "sub": "ISO 20022 Feed",   "x": 9.0,  "col": COLOR_DARK,   "bg": "#f8fafc"},
        {"name": "FastAPI Gateway",   "sub": "Async Worker",     "x": 25.4, "col": COLOR_INGEST, "bg": COLOR_INGEST_BG},
        {"name": "DuckDB Cache",      "sub": "Zero-Copy Arrow",  "x": 41.8, "col": COLOR_GNN,    "bg": COLOR_GNN_BG},
        {"name": "C-STGB GNN Pod",    "sub": "TorchScript Core", "x": 58.2, "col": "#c2410c",    "bg": "#fff7ed"},
        {"name": "Conformal Arbiter", "sub": "Class-Cond. CRC",  "x": 74.6, "col": "#7c3aed",    "bg": "#faf5ff"},
        {"name": "WORM Vault",        "sub": "SHA-256 S3 Lock",  "x": 91.0, "col": COLOR_SAFE,   "bg": COLOR_SAFE_BG},
    ]

    header_y = 82.8
    header_h = 8.0
    header_w = 14.8
    lifeline_bottom_y = 3.5

    for act in actors:
        lx = act["x"]
        ax.plot([lx, lx], [lifeline_bottom_y, header_y], color="#94a3b8", linestyle=":", lw=1.4, zorder=2)
        ax.add_patch(patches.Rectangle(
            (lx - header_w / 2, header_y), header_w, header_h,
            facecolor=act["bg"], edgecolor=act["col"], lw=1.4, zorder=4
        ))
        ax.add_patch(patches.Rectangle(
            (lx - header_w / 2, header_y + header_h - 2.3), header_w, 2.3,
            facecolor=act["col"], edgecolor="none", zorder=5
        ))
        ax.text(lx, header_y + 4.1, act["name"],
                ha="center", va="center", fontsize=8.1, fontweight="bold", color=COLOR_DARK, zorder=6)
        ax.text(lx, header_y + 1.6, act["sub"],
                ha="center", va="center", fontsize=7.0, color=COLOR_MUTED, zorder=6)

    # =========================================================================
    # PHASE 1 FRAME: SYNCHRONOUS FAST-PATH (y: 34.0 to 81.2)
    # =========================================================================
    ax.add_patch(patches.Rectangle((1.2, 34.0), 97.6, 47.2, facecolor="#f0fdf4", edgecolor=COLOR_SAFE, lw=1.3, zorder=1))
    ax.add_patch(patches.Rectangle((1.2, 77.8), 48.0, 3.4, facecolor=COLOR_SAFE, edgecolor="none", zorder=2))
    ax.text(2.6, 79.5, "SYNCHRONOUS IN-FLIGHT FAST PATH (< 0.45 ms SLA)",
            ha="left", va="center", fontsize=8.2, fontweight="bold", color="#ffffff", zorder=3)
    ax.text(97.4, 79.5, "22.2x Safety Margin vs. 10 ms Banking SLA",
            ha="right", va="center", fontsize=7.8, fontweight="bold", color="#15803d", zorder=3)

    # Generous vertical separation (>= 6.8 units between every arrow) + wide non-colliding label x-offsets!
    sync_msgs = [
        {"y": 72.2, "x1": 9.0,  "x2": 25.4, "lx": 17.2, "text": "1. POST /inference/score\n(ISO 20022 Webhook)", "col": COLOR_DARK},
        {"y": 65.2, "x1": 25.4, "x2": 41.8, "lx": 33.6, "text": "2. Ego-Graph Fetch\n(DuckDB / LRU Cache)", "col": COLOR_INGEST},
        {"y": 58.2, "x1": 41.8, "x2": 58.2, "lx": 50.0, "text": "3. Arrow Tensor IPC\n(0.11 ms Zero-Copy)", "col": COLOR_GNN},
        {"y": 51.2, "x1": 58.2, "x2": 74.6, "lx": 66.4, "text": "4. GNN + Edge Gate\n(0.12 ms Forward Pass)", "col": "#c2410c"},
        {"y": 44.2, "x1": 74.6, "x2": 25.4, "lx": 50.0, "text": "5. Class-Conditional CRC Prediction Set: {0} Clear | {0,1} Review | {1} Freeze (0.04 ms)", "col": "#7c3aed"},
        {"y": 36.8, "x1": 25.4, "x2": 9.0,  "lx": 17.2, "text": "6. HTTP 200 Action\n(STP / Review / Hold)", "col": COLOR_SAFE},
    ]

    for m in sync_msgs:
        y, x1, x2, lx = m["y"], m["x1"], m["x2"], m["lx"]
        ax.annotate("", xy=(x2, y), xytext=(x1, y),
                    arrowprops=dict(arrowstyle="-|>", lw=1.9, color=m["col"], mutation_scale=12), zorder=4)
        ax.text(lx, y + 0.9, m["text"],
                ha="center", va="bottom", fontsize=7.3, fontweight="bold", color=m["col"], linespacing=1.15,
                bbox=dict(boxstyle="round,pad=0.22", fc="#ffffff", ec=m["col"], lw=0.85, alpha=0.98),
                zorder=6)

    # =========================================================================
    # PHASE 2 FRAME: ASYNCHRONOUS TIER-1/2 SWARM & WORM AUDIT (y: 4.5 to 32.0)
    # =========================================================================
    ax.add_patch(patches.Rectangle((1.2, 4.5), 97.6, 27.5, facecolor="#fefce8", edgecolor="#ca8a04", lw=1.3, ls="--", zorder=1))
    ax.add_patch(patches.Rectangle((1.2, 28.6), 54.0, 3.4, facecolor="#b45309", edgecolor="none", zorder=2))
    ax.text(2.6, 30.3, "ASYNCHRONOUS SWARM FORENSICS & WORM AUDIT (TIER 1 & 2)",
            ha="left", va="center", fontsize=8.2, fontweight="bold", color="#ffffff", zorder=3)
    ax.text(97.4, 30.3, "Non-blocking background worker pool | Zero core latency impact",
            ha="right", va="center", fontsize=7.8, fontweight="bold", color="#854d0e", zorder=3)

    async_msgs = [
        {"y": 22.8, "x1": 25.4, "x2": 58.2, "lx": 41.8, "text": "7. Async Enqueue Escalated Event (Tier 1 Quarantine / Tier 2 Review)", "col": "#b45309"},
        {"y": 15.6, "x1": 58.2, "x2": 74.6, "lx": 66.4, "text": "8. 4-Agent SAR Swarm\n(28.4 s AST-Verified)", "col": "#b45309"},
        {"y": 8.4,  "x1": 74.6, "x2": 91.0, "lx": 82.8, "text": "9. SHA-256 WORM Seal\n(S3 Lock / SR 11-7)", "col": COLOR_SAFE},
    ]

    for m in async_msgs:
        y, x1, x2, lx = m["y"], m["x1"], m["x2"], m["lx"]
        ax.annotate("", xy=(x2, y), xytext=(x1, y),
                    arrowprops=dict(arrowstyle="-|>", lw=1.9, color=m["col"], ls="--", mutation_scale=12), zorder=4)
        ax.text(lx, y + 0.9, m["text"],
                ha="center", va="bottom", fontsize=7.3, fontweight="bold", color=m["col"], linespacing=1.15,
                bbox=dict(boxstyle="round,pad=0.22", fc="#ffffff", ec=m["col"], lw=0.85, alpha=0.98),
                zorder=6)

    save_figure(fig, "fig8_2_uml_sequence_lifeline", pad_inches=0.05)
    save_figure(fig, "fig24_uml_sequence_lifeline", pad_inches=0.05)
    plt.close(fig)


if __name__ == "__main__":
    generate()
