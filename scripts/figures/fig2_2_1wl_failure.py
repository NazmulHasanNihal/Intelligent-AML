"""
Figure 2.3 & 2.4 (Script 2.2): 1-WL Graph Isomorphism Failure vs C-STGB Invariant Disambiguation
Exported as TWO LARGE STANDALONE LANDSCAPE PANELS:
  - fig2_2a_1wl_failure: Panel (a) Conventional 1-WL Isomorphism Collapse
  - fig2_2b_1wl_defense: Panel (b) C-STGB Invariant-Guided Mass-Flow Disambiguation
"""
import sys
from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.patches as patches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (
    setup_plt, save_figure,
    COLOR_INGEST, COLOR_SAFE, COLOR_RISK, COLOR_DARK
)


def build_left_panel(ax):
    """Panel (a): Conventional 1-WL Failure under Topological Isomorphism."""
    ax.axis("off")
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)

    ax.add_patch(patches.Rectangle((0, 0), 100, 100, facecolor="#ffffff", edgecolor="#cbd5e1", lw=1.0, zorder=1))
    ax.add_patch(patches.Rectangle((0, 93.2), 100, 6.8, facecolor="#fef2f2", edgecolor=COLOR_RISK, lw=1.1, zorder=2))
    ax.text(50, 96.6, "(a) CONVENTIONAL GNN FAILURE: 1-WL GRAPH ISOMORPHISM BOTTLENECK",
            ha="center", va="center", fontsize=11.5, fontweight="bold", color=COLOR_RISK, zorder=3)

    # Sub-Card 1: Account A (Retail Merchant)
    ax.add_patch(patches.FancyBboxPatch(
        (3.5, 36.0), 44.5, 54.0,
        boxstyle="round,pad=0.2,rounding_size=0.8",
        facecolor="#f8fafc", edgecolor="#cbd5e1", lw=1.2, zorder=2
    ))
    ax.add_patch(patches.Rectangle((3.5, 83.2), 44.5, 6.8, facecolor="#e0f2fe", edgecolor="none", zorder=3))
    ax.text(25.75, 87.3, "ACCOUNT A: RETAIL STORE", ha="center", va="center", fontsize=9.8, fontweight="bold", color=COLOR_INGEST, zorder=4)
    ax.text(25.75, 84.5, "Coffee Shop / Supermarket Merchant", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=4)

    ax.add_patch(patches.Circle((29.5, 62.0), 7.4, facecolor="#e0f2fe", edgecolor=COLOR_INGEST, lw=1.6, zorder=4))
    ax.text(29.5, 63.4, "Retail", ha="center", va="center", fontsize=9.2, fontweight="bold", color=COLOR_INGEST, zorder=5)
    ax.text(29.5, 60.2, "Store", ha="center", va="center", fontsize=9.2, fontweight="bold", color=COLOR_INGEST, zorder=5)

    y_in = [74.0, 66.0, 58.0, 50.0]
    amounts_a = ["$15.00", "$25.50", "$12.00", "$17.50"]
    for yi, amt in zip(y_in, amounts_a):
        ax.annotate("", xy=(21.5, yi), xytext=(7.5, yi),
                    arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#64748b", mutation_scale=11), zorder=4)
        ax.text(14.0, yi + 1.4, amt, ha="center", va="bottom", fontsize=8.2, fontweight="bold", color="#475569", zorder=5)

    ax.add_patch(patches.FancyBboxPatch(
        (5.5, 38.2), 40.5, 8.2,
        boxstyle="round,pad=0.15,rounding_size=0.5",
        facecolor="#ffffff", edgecolor="#cbd5e1", lw=1.0, zorder=4
    ))
    ax.text(25.75, 43.8, r"Topological In-Degree: $\mathrm{deg}_{\mathrm{in}} = 4$", ha="center", va="center", fontsize=8.4, fontweight="bold", color=COLOR_DARK, zorder=5)
    ax.text(25.75, 40.4, r"1-WL Multiset: $\{\{1, 1, 1, 1\}\}$", ha="center", va="center", fontsize=8.0, color="#475569", zorder=5)

    # Sub-Card 2: Account B (Smurfing Mule)
    ax.add_patch(patches.FancyBboxPatch(
        (52.0, 36.0), 44.5, 54.0,
        boxstyle="round,pad=0.2,rounding_size=0.8",
        facecolor="#fff1f2", edgecolor="#fca5a5", lw=1.2, zorder=2
    ))
    ax.add_patch(patches.Rectangle((52.0, 83.2), 44.5, 6.8, facecolor="#fee2e2", edgecolor="none", zorder=3))
    ax.text(74.25, 87.3, "ACCOUNT B: SMURFING MULE", ha="center", va="center", fontsize=9.8, fontweight="bold", color=COLOR_RISK, zorder=4)
    ax.text(74.25, 84.5, "Criminal Structuring / Conduit Mule", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=4)

    ax.add_patch(patches.Circle((78.0, 62.0), 7.4, facecolor="#fee2e2", edgecolor=COLOR_RISK, lw=1.6, zorder=4))
    ax.text(78.0, 63.4, "Mule", ha="center", va="center", fontsize=9.2, fontweight="bold", color=COLOR_RISK, zorder=5)
    ax.text(78.0, 60.2, "Conduit", ha="center", va="center", fontsize=9.2, fontweight="bold", color=COLOR_RISK, zorder=5)

    amounts_b = ["$9,850", "$9,800", "$9,900", "$9,750"]
    for yi, amt in zip(y_in, amounts_b):
        ax.annotate("", xy=(70.0, yi), xytext=(56.0, yi),
                    arrowprops=dict(arrowstyle="-|>", lw=1.7, color=COLOR_RISK, mutation_scale=11), zorder=4)
        ax.text(62.5, yi + 1.4, amt, ha="center", va="bottom", fontsize=8.2, fontweight="bold", color=COLOR_RISK, zorder=5)

    ax.add_patch(patches.FancyBboxPatch(
        (54.0, 38.2), 40.5, 8.2,
        boxstyle="round,pad=0.15,rounding_size=0.5",
        facecolor="#ffffff", edgecolor="#fca5a5", lw=1.0, zorder=4
    ))
    ax.text(74.25, 43.8, r"Topological In-Degree: $\mathrm{deg}_{\mathrm{in}} = 4$", ha="center", va="center", fontsize=8.4, fontweight="bold", color=COLOR_DARK, zorder=5)
    ax.text(74.25, 40.4, r"1-WL Multiset: $\{\{1, 1, 1, 1\}\}$", ha="center", va="center", fontsize=8.0, color="#475569", zorder=5)

    # Bottom Callout Box
    ax.add_patch(patches.FancyBboxPatch(
        (3.5, 3.5), 93.0, 29.5,
        boxstyle="round,pad=0.2,rounding_size=0.8",
        facecolor="#fff1f2", edgecolor=COLOR_RISK, lw=1.3, zorder=2
    ))
    ax.text(50.0, 29.5, "1-WL GRAPH ISOMORPHISM BOTTLENECK: NON-INJECTIVE COLLAPSE",
            ha="center", va="center", fontsize=9.8, fontweight="bold", color=COLOR_RISK, zorder=3)
    ax.text(5.8, 24.5, "> Standard GNNs (GCN, GAT, GraphSAGE) map both accounts to identical multiset hashes.",
            fontsize=8.3, color="#1e293b", zorder=3)
    ax.text(5.8, 20.3, r"> Spatial aggregation ignores continuous flow magnitude (\$15 vs \$9,800) and inter-arrival timing.",
            fontsize=8.3, color="#1e293b", zorder=3)
    ax.text(5.8, 16.1, r"> Color hashing collapses structurally identical neighborhoods: $h(\mathrm{Retail}) = h(\mathrm{Mule})$.",
            fontsize=8.3, color="#1e293b", zorder=3)

    ax.add_patch(patches.FancyBboxPatch(
        (6.0, 5.5), 88.0, 7.0,
        boxstyle="round,pad=0.15,rounding_size=0.4",
        facecolor="#fee2e2", edgecolor=COLOR_RISK, lw=1.0, zorder=3
    ))
    ax.text(50.0, 9.0, "CONVENTIONAL VERDICT: FALSE NEGATIVE (Laundering Ring Missed, Recall < 12%)",
            ha="center", va="center", fontsize=9.0, fontweight="bold", color=COLOR_RISK, zorder=4)


def build_right_panel(ax):
    """Panel (b): C-STGB Solution via 12-D Mass-Flow Invariants."""
    ax.axis("off")
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)

    ax.add_patch(patches.Rectangle((0, 0), 100, 100, facecolor="#ffffff", edgecolor="#cbd5e1", lw=1.0, zorder=1))
    ax.add_patch(patches.Rectangle((0, 93.2), 100, 6.8, facecolor="#f0fdf4", edgecolor=COLOR_SAFE, lw=1.1, zorder=2))
    ax.text(50, 96.6, "(b) C-STGB SOLUTION: INVARIANT-GUIDED MASS-FLOW DISAMBIGUATION",
            ha="center", va="center", fontsize=11.5, fontweight="bold", color=COLOR_SAFE, zorder=3)

    # Sub-Card 1: Account A
    ax.add_patch(patches.FancyBboxPatch(
        (3.5, 36.0), 44.5, 54.0,
        boxstyle="round,pad=0.2,rounding_size=0.8",
        facecolor="#f0fdf4", edgecolor="#86efac", lw=1.2, zorder=2
    ))
    ax.add_patch(patches.Rectangle((3.5, 83.2), 44.5, 6.8, facecolor="#dcfce7", edgecolor="none", zorder=3))
    ax.text(25.75, 87.3, "ACCOUNT A: RETAIL STORE", ha="center", va="center", fontsize=9.8, fontweight="bold", color=COLOR_SAFE, zorder=4)
    ax.text(25.75, 84.5, "Absorptive Commercial Capital Sink", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=4)

    ax.annotate("", xy=(18.5, 68.0), xytext=(6.5, 68.0),
                arrowprops=dict(arrowstyle="-|>", lw=2.0, color=COLOR_INGEST, mutation_scale=12), zorder=4)
    ax.text(12.5, 70.6, "In: $70.00", ha="center", va="bottom", fontsize=8.4, fontweight="bold", color=COLOR_INGEST, zorder=5)

    ax.add_patch(patches.FancyBboxPatch(
        (18.5, 57.5), 14.5, 20.5,
        boxstyle="round,pad=0.2,rounding_size=0.6",
        facecolor="#dcfce7", edgecolor=COLOR_SAFE, lw=1.4, zorder=4
    ))
    ax.text(25.75, 70.5, "Capital Sink", ha="center", va="center", fontsize=9.0, fontweight="bold", color=COLOR_SAFE, zorder=5)
    ax.text(25.75, 66.2, "Absorbs", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=5)
    ax.text(25.75, 62.6, "Consumer", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=5)
    ax.text(25.75, 59.0, "Revenue", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=5)

    ax.annotate("", xy=(45.0, 68.0), xytext=(33.0, 68.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.3, color="#64748b", mutation_scale=10), zorder=4)
    ax.text(39.0, 70.6, "Out: $6.50", ha="center", va="bottom", fontsize=8.0, fontweight="bold", color="#475569", zorder=5)

    ax.add_patch(patches.FancyBboxPatch(
        (5.5, 38.0), 40.5, 16.5,
        boxstyle="round,pad=0.15,rounding_size=0.5",
        facecolor="#ffffff", edgecolor="#86efac", lw=1.0, zorder=4
    ))
    ax.text(25.75, 51.8, "INVARIANT METRICS (ACCOUNT A):", ha="center", va="center", fontsize=8.2, fontweight="bold", color=COLOR_SAFE, zorder=5)
    ax.text(7.2, 47.6, r"> Net Retention: $\Phi_{\mathrm{flow}} = 90.7\%$", fontsize=7.8, color="#1e293b", zorder=5)
    ax.text(7.2, 43.8, r"> Hawkes Burst: $\lambda = 0.04/\mathrm{min}$ (Steady)", fontsize=7.8, color="#1e293b", zorder=5)
    ax.text(7.2, 40.0, "> Temporal Span: 14-day retail dispersion", fontsize=7.8, color="#1e293b", zorder=5)

    # Sub-Card 2: Account B
    ax.add_patch(patches.FancyBboxPatch(
        (52.0, 36.0), 44.5, 54.0,
        boxstyle="round,pad=0.2,rounding_size=0.8",
        facecolor="#fff1f2", edgecolor="#fca5a5", lw=1.2, zorder=2
    ))
    ax.add_patch(patches.Rectangle((52.0, 83.2), 44.5, 6.8, facecolor="#fee2e2", edgecolor="none", zorder=3))
    ax.text(74.25, 87.3, "ACCOUNT B: SMURFING MULE", ha="center", va="center", fontsize=9.8, fontweight="bold", color=COLOR_RISK, zorder=4)
    ax.text(74.25, 84.5, "High-Velocity Pass-Through Conduit", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=4)

    ax.annotate("", xy=(67.0, 68.0), xytext=(55.0, 68.0),
                arrowprops=dict(arrowstyle="-|>", lw=2.3, color=COLOR_RISK, mutation_scale=12), zorder=4)
    ax.text(61.0, 70.6, "In: $39.3k", ha="center", va="bottom", fontsize=8.4, fontweight="bold", color=COLOR_RISK, zorder=5)

    ax.add_patch(patches.FancyBboxPatch(
        (67.0, 57.5), 14.5, 20.5,
        boxstyle="round,pad=0.2,rounding_size=0.6",
        facecolor="#fee2e2", edgecolor=COLOR_RISK, lw=1.4, zorder=4
    ))
    ax.text(74.25, 70.5, "Pass-Through", ha="center", va="center", fontsize=9.0, fontweight="bold", color=COLOR_RISK, zorder=5)
    ax.text(74.25, 66.2, "Zero Retain", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=5)
    ax.text(74.25, 62.6, "Rapid Wire", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=5)
    ax.text(74.25, 59.0, "Tunnel", ha="center", va="center", fontsize=8.0, color=COLOR_DARK, zorder=5)

    ax.annotate("", xy=(93.5, 68.0), xytext=(81.5, 68.0),
                arrowprops=dict(arrowstyle="-|>", lw=2.3, color=COLOR_RISK, mutation_scale=12), zorder=4)
    ax.text(87.5, 70.6, "Out: $39.2k", ha="center", va="bottom", fontsize=8.4, fontweight="bold", color=COLOR_RISK, zorder=5)

    ax.add_patch(patches.FancyBboxPatch(
        (54.0, 38.0), 40.5, 16.5,
        boxstyle="round,pad=0.15,rounding_size=0.5",
        facecolor="#ffffff", edgecolor="#fca5a5", lw=1.0, zorder=4
    ))
    ax.text(74.25, 51.8, "INVARIANT METRICS (ACCOUNT B):", ha="center", va="center", fontsize=8.2, fontweight="bold", color=COLOR_RISK, zorder=5)
    ax.text(55.7, 47.6, r"> Net Retention: $\Phi_{\mathrm{flow}} = 0.25\%$", fontsize=7.8, fontweight="bold", color=COLOR_RISK, zorder=5)
    ax.text(55.7, 43.8, r"> Hawkes Burst: $\lambda = 74.2/\mathrm{hr}$ (Burst)", fontsize=7.8, fontweight="bold", color=COLOR_RISK, zorder=5)
    ax.text(55.7, 40.0, "> Temporal Span: Drained in 12 minutes", fontsize=7.8, fontweight="bold", color=COLOR_RISK, zorder=5)

    ax.add_patch(patches.FancyBboxPatch(
        (3.5, 3.5), 93.0, 29.5,
        boxstyle="round,pad=0.2,rounding_size=0.8",
        facecolor="#f0fdf4", edgecolor=COLOR_SAFE, lw=1.3, zorder=2
    ))
    ax.text(50.0, 29.5, "C-STGB DISAMBIGUATION: PHYSICAL INVARIANTS ESTABLISH STRICT INJECTIVITY",
            ha="center", va="center", fontsize=9.8, fontweight="bold", color=COLOR_SAFE, zorder=3)
    ax.text(5.8, 24.5, "> 12-D Canonical Invariants enforce Kirchhoff flow conservation and self-exciting Hawkes arrival timing.",
            fontsize=8.3, color="#1e293b", zorder=3)
    ax.text(5.8, 20.3, r"> Breaks topological symmetry: $\Delta\Phi_{\mathrm{flow}} = 90.45\ \mathrm{pp}$ cleanly separates commercial sink from conduit mule.",
            fontsize=8.3, color="#1e293b", zorder=3)
    ax.text(5.8, 16.1, "> Continuous harmonic attention detects the 12-minute dwell window for real-time conformal interdiction.",
            fontsize=8.3, color="#1e293b", zorder=3)

    ax.add_patch(patches.FancyBboxPatch(
        (6.0, 5.5), 88.0, 7.0,
        boxstyle="round,pad=0.15,rounding_size=0.4",
        facecolor="#dcfce7", edgecolor=COLOR_SAFE, lw=1.0, zorder=3
    ))
    ax.text(50.0, 9.0, "C-STGB VERDICT: TIER-1 INTERDICTION (100% Identification with Instant Quarantine)",
            ha="center", va="center", fontsize=9.0, fontweight="bold", color=COLOR_SAFE, zorder=4)


def generate():
    setup_plt(font_size=9.5, title_size=11.0, label_size=9.5)
    fig_a, ax_a = plt.subplots(figsize=(13.2, 6.6), dpi=300)
    build_left_panel(ax_a)
    plt.subplots_adjust(left=0.015, right=0.985, top=0.98, bottom=0.02)
    save_figure(fig_a, "fig2_2a_1wl_failure", pad_inches=0.05)
    plt.close(fig_a)

    fig_b, ax_b = plt.subplots(figsize=(13.2, 6.6), dpi=300)
    build_right_panel(ax_b)
    plt.subplots_adjust(left=0.015, right=0.985, top=0.98, bottom=0.02)
    save_figure(fig_b, "fig2_2b_1wl_defense", pad_inches=0.05)
    plt.close(fig_b)


if __name__ == "__main__":
    generate()
