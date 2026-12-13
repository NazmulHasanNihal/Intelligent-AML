"""
Figure 2.5 (Script 2.3): Chronological SOTA Frontier in Graph Financial Crime Surveillance
Redesigned for zero label collisions, zero clipped data points (GAT included at 31.35%),
clear era progression bands, and crisp readability in A4 paper print.
"""
import sys
from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.lines as mlines
import matplotlib.patches as mpatches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (
    setup_plt, save_figure,
    COLOR_INGEST, COLOR_SAFE, COLOR_REVIEW, COLOR_DARK, COLOR_MUTED, COLOR_BORDER
)


def generate():
    setup_plt(font_size=9.5, title_size=11.5, label_size=10.5)
    fig, ax = plt.subplots(figsize=(12.2, 6.1), dpi=300)

    # Era background bands for instant chronological intuition
    era_bands = [
        (0.3, 2.3, "#f8fafc", "Era I: Static GNNs\n(2017-2019)"),
        (2.3, 5.4, "#eff6ff", "Era II: Tabular, Dynamic & Camouflage\n(2016-2022)"),
        (5.4, 8.7, "#f0fdf4", "Era III: Wavelet & Neuro-Symbolic\n(2024-2026)"),
    ]
    for x0, x1, col, lbl in era_bands:
        ax.axvspan(x0, x1, color=col, alpha=0.65, zorder=0)
        ly = 45.0 if x0 > 5.0 else 24.5
        ax.text((x0 + x1) / 2.0, ly, lbl, ha="center", va="bottom",
                fontsize=8.2, fontweight="bold", color="#64748b", alpha=0.95)

    models = [
        {"name": "GAT", "year": 1.35, "f1": 31.35, "col": COLOR_MUTED, "ox": 10, "oy": 10, "ha": "left"},
        {"name": "GCN", "year": 0.95, "f1": 43.55, "col": COLOR_MUTED, "ox": -8, "oy": 13, "ha": "right"},
        {"name": "GraphSAGE", "year": 1.85, "f1": 49.07, "col": COLOR_MUTED, "ox": 8, "oy": -13, "ha": "left"},
        {"name": "XGBoost", "year": 2.75, "f1": 88.35, "col": COLOR_DARK, "ox": 0, "oy": -18, "ha": "center"},
        {"name": "EvolveGCN", "year": 3.20, "f1": 51.04, "col": COLOR_INGEST, "ox": 10, "oy": -12, "ha": "left"},
        {"name": "Skip-GCN", "year": 3.55, "f1": 62.40, "col": COLOR_MUTED, "ox": -10, "oy": 11, "ha": "right"},
        {"name": "CARE-GNN", "year": 4.00, "f1": 64.50, "col": COLOR_REVIEW, "ox": 10, "oy": -12, "ha": "left"},
        {"name": "TGN", "year": 4.45, "f1": 68.40, "col": COLOR_INGEST, "ox": -10, "oy": 12, "ha": "right"},
        {"name": "GraphSMOTE", "year": 5.05, "f1": 72.10, "col": "#7c3aed", "ox": 10, "oy": -10, "ha": "left"},
        {"name": "ChronoWave-GNN", "year": 6.35, "f1": 84.20, "col": COLOR_INGEST, "ox": -10, "oy": -15, "ha": "right"},
        {"name": "C-STGB (Proposed)", "year": 7.95, "f1": 91.42, "col": COLOR_SAFE, "ox": -16, "oy": 11, "ha": "right"},
    ]

    # Industrial Tabular Baseline line & well-separated label
    ax.axhline(88.35, color="#475569", linestyle="--", lw=1.4, alpha=0.8, zorder=2)
    ax.text(0.45, 92.2, "Industrial Tabular Baseline (XGBoost): 88.35%",
            fontsize=8.6, fontweight="bold", color="#334155",
            bbox=dict(boxstyle="round,pad=0.28", fc="#ffffff", ec="#94a3b8", lw=0.8, alpha=0.95),
            zorder=4)

    # SOTA Frontier Curve
    frontier_x = [0.95, 3.55, 4.45, 5.05, 6.35, 7.95]
    frontier_y = [43.55, 62.40, 68.40, 72.10, 84.20, 91.42]
    ax.plot(frontier_x, frontier_y, color=COLOR_SAFE, linestyle="-", lw=2.6, alpha=0.88, zorder=3)
    ax.text(2.40, 52.8, "Pareto SOTA Frontier", fontsize=8.5, fontweight="bold",
            color=COLOR_SAFE, rotation=18,
            bbox=dict(boxstyle="round,pad=0.25", fc="#f0fdf4", ec=COLOR_SAFE, lw=0.8, alpha=0.95),
            zorder=4)

    # Delta Gain Callout Bracket (+3.07 pp over XGBoost, +7.22 pp over ChronoWave)
    ax.annotate("", xy=(7.95, 91.42), xytext=(7.95, 88.35),
                arrowprops=dict(arrowstyle="<->", color="#b91c1c", lw=1.4), zorder=4)
    ax.text(8.05, 89.88, "+3.07 pp vs.\nTabular Best", fontsize=8.0, fontweight="bold",
            color="#b91c1c", va="center", ha="left", zorder=6)

    for m in models:
        is_cstgb = "C-STGB" in m["name"]
        is_xgb = "XGBoost" in m["name"]

        size = 240 if is_cstgb else (140 if is_xgb else 95)
        marker = "*" if is_cstgb else ("s" if is_xgb else "o")

        ax.scatter(m["year"], m["f1"], s=size, color=m["col"], marker=marker,
                   edgecolors=COLOR_DARK, lw=1.2, zorder=5)

        lbl_text = f"{m['name']}\n({m['f1']:.2f}%)" if is_cstgb else f"{m['name']} ({m['f1']:.2f}%)"
        fw = "bold" if (is_cstgb or is_xgb or "ChronoWave" in m["name"]) else "normal"
        fc = COLOR_SAFE if is_cstgb else (COLOR_DARK if is_xgb else "#0f172a")

        if is_cstgb:
            bbox_style = dict(boxstyle="round,pad=0.32", fc="#dcfce7", ec=COLOR_SAFE, lw=1.5)
        elif is_xgb:
            bbox_style = dict(boxstyle="round,pad=0.26", fc="#f1f5f9", ec=COLOR_DARK, lw=1.1)
        else:
            bbox_style = dict(boxstyle="round,pad=0.22", fc="#ffffff", ec="#cbd5e1", lw=0.75, alpha=0.94)

        ax.annotate(lbl_text, (m["year"], m["f1"]),
                    xytext=(m["ox"], m["oy"]), textcoords="offset points",
                    ha=m["ha"], va="center", fontsize=8.2 if not is_cstgb else 8.8,
                    fontweight=fw, color=fc, bbox=bbox_style, zorder=6)

    ax.set_xticks([1.0, 2.0, 3.8, 5.0, 6.4, 7.95])
    ax.set_xticklabels([
        "2017\n(Static GNN)",
        "2018\n(Attention)",
        "2020\n(Dynamic/Camo.)",
        "2021\n(SMOTE)",
        "2024-2026\n(Wavelet GNN)",
        "2026\n(C-STGB)"
    ], fontsize=8.8, fontweight="bold")

    ax.set_xlabel("Chronological Evolution & Architectural Paradigm Milestones", fontsize=10.0, fontweight="bold", labelpad=8)
    ax.set_ylabel("Elliptic-v1 Illicit Macro F1-Score (%)", fontsize=10.0, fontweight="bold")
    ax.set_xlim([0.25, 8.85])
    ax.set_ylim([22, 99])
    ax.tick_params(axis="y", labelsize=9.0)
    ax.grid(True, linestyle=":", alpha=0.55)

    legend_elements = [
        mlines.Line2D([], [], color=COLOR_MUTED, marker='o', ls='', markersize=7, label='Static GNN (2017-19)'),
        mlines.Line2D([], [], color=COLOR_INGEST, marker='o', ls='', markersize=7, label='Temporal GNN (2020-26)'),
        mlines.Line2D([], [], color=COLOR_REVIEW, marker='o', ls='', markersize=7, label='Camouflage GNN (2020-22)'),
        mlines.Line2D([], [], color='#7c3aed', marker='o', ls='', markersize=7, label='Imbalance GNN (2021)'),
        mlines.Line2D([], [], color=COLOR_DARK, marker='s', ls='', markersize=7, label='XGBoost Baseline'),
        mlines.Line2D([], [], color=COLOR_SAFE, marker='*', ls='', markersize=12, label='C-STGB (Proposed Apex)'),
    ]
    ax.legend(handles=legend_elements, loc="lower right", framealpha=0.96, facecolor="#ffffff",
              edgecolor=COLOR_BORDER, fontsize=8.2, ncol=2)
    ax.set_title("Evolutionary SOTA Frontier in Financial Crime Graph Surveillance (Elliptic-v1)",
                 fontweight="bold", fontsize=11.5, pad=10)

    plt.tight_layout()
    save_figure(fig, "fig_lit_evolution_frontier", pad_inches=0.08)
    plt.close(fig)


if __name__ == "__main__":
    generate()
