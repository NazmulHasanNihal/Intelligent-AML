"""
Figure 6.2 (Script 6.3): Worked 3-Stage Forensic Progression of a 15-Node Incident
Upgraded to 14.4 x 7.2 landscape canvas (2.00:1) matching A4 landscape bounds:
  - Large, clear nodes (s=320) and well-spaced coordinates eliminating label/circle overlap
  - Crisp 8.0–10.5pt typography across all three panels
  - Clean white pill halos around sub-labels for maximum legibility in paper print
"""
import sys
from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.patches as patches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (
    setup_plt, save_figure,
    COLOR_INGEST, COLOR_GNN, COLOR_SAFE, COLOR_RISK, COLOR_REVIEW,
    COLOR_RISK_BG, COLOR_REVIEW_BG, COLOR_DARK, COLOR_MUTED, COLOR_BORDER
)


def generate():
    setup_plt(font_size=9.5, title_size=11.0, label_size=9.5)
    fig, axes = plt.subplots(1, 3, figsize=(14.4, 7.2), dpi=300)

    for ax in axes:
        ax.set_xlim(0.0, 1.0)
        ax.set_ylim(0.0, 1.0)
        ax.axis("off")

    # Well-separated node coordinates with breathing room for labels
    nodes = {
        "Source S0": (0.12, 0.50),
        "Mule M1":   (0.39, 0.75),
        "Mule M2":   (0.39, 0.58),
        "Mule M3":   (0.39, 0.41),
        "Mule M4":   (0.39, 0.24),
        "Layer L1":  (0.66, 0.65),
        "Layer L2":  (0.66, 0.34),
        "Sink D0":   (0.89, 0.50),
    }

    # Legitimate merchant camouflage nodes positioned clear of criminal nodes
    chaff = {
        "Retail Store":  (0.22, 0.85),
        "Supermarket":   (0.22, 0.16),
        "Online Shop":   (0.53, 0.85),
        "Utility Co":    (0.53, 0.16),
        "Payroll Svcs":  (0.79, 0.84),
        "Wholesale":     (0.79, 0.16),
        "Merchant POS":  (0.89, 0.72),
    }

    causal_edges = [
        ("Source S0", "Mule M1"), ("Source S0", "Mule M2"),
        ("Source S0", "Mule M3"), ("Source S0", "Mule M4"),
        ("Mule M1", "Layer L1"),  ("Mule M2", "Layer L1"),
        ("Mule M3", "Layer L2"),  ("Mule M4", "Layer L2"),
        ("Layer L1", "Sink D0"),  ("Layer L2", "Sink D0")
    ]

    chaff_edges = [
        ("Source S0", "Retail Store"), ("Retail Store", "Mule M1"),
        ("Source S0", "Supermarket"),  ("Supermarket", "Mule M4"),
        ("Mule M1", "Online Shop"),    ("Online Shop", "Layer L1"),
        ("Mule M4", "Utility Co"),     ("Utility Co", "Layer L2"),
        ("Layer L1", "Payroll Svcs"),  ("Payroll Svcs", "Sink D0"),
        ("Layer L2", "Wholesale"),     ("Wholesale", "Sink D0"),
        ("Sink D0", "Merchant POS"),   ("Retail Store", "Online Shop")
    ]

    # =========================================================================
    # PANEL (a): Stage 1 - Raw Ingested Network
    # =========================================================================
    ax0 = axes[0]
    ax0.add_patch(patches.Rectangle((0.01, 0.01), 0.98, 0.98, facecolor="#f8fafc", edgecolor=COLOR_BORDER, lw=1.3))
    ax0.add_patch(patches.Rectangle((0.01, 0.895), 0.98, 0.095, facecolor=COLOR_INGEST, edgecolor="none"))
    ax0.text(0.50, 0.955, "STAGE 1: RAW INGESTION (t = 0 ms)", ha="center", va="center",
             fontsize=10.2, fontweight="bold", color="#ffffff")
    ax0.text(0.50, 0.916, "24 Transactions Mixed with Camouflage Noise", ha="center", va="center",
             fontsize=8.2, color="#e0f2fe")

    for u, v in chaff_edges:
        p1, p2 = nodes.get(u, chaff.get(u)), nodes.get(v, chaff.get(v))
        ax0.annotate("", xy=p2, xytext=p1,
                     arrowprops=dict(arrowstyle="->", lw=1.1, color="#94a3b8", ls=":", shrinkA=7, shrinkB=7), zorder=2)

    for u, v in causal_edges:
        p1, p2 = nodes[u], nodes[v]
        ax0.annotate("", xy=p2, xytext=p1,
                     arrowprops=dict(arrowstyle="-|>", lw=1.7, color="#334155", shrinkA=9, shrinkB=9, mutation_scale=10), zorder=3)

    for name, (x, y) in chaff.items():
        ax0.scatter(x, y, s=110, color="#f1f5f9", edgecolor="#64748b", lw=1.1, zorder=4)
        lbl_y = y - 0.036 if y > 0.78 else y + 0.036
        ax0.text(x, lbl_y, name, ha="center", va="center", fontsize=7.0, color="#475569", fontweight="bold",
                 bbox=dict(boxstyle="square,pad=0.10", fc="#f8fafc", ec="none", alpha=0.85), zorder=6)

    for name, (x, y) in nodes.items():
        is_end = ("Source" in name or "Sink" in name)
        ax0.scatter(x, y, s=340, color=COLOR_RISK_BG if is_end else COLOR_REVIEW_BG,
                    edgecolor=COLOR_RISK if is_end else COLOR_REVIEW, lw=1.7, zorder=5)
        parts = name.split()
        ax0.text(x, y, parts[1], ha="center", va="center", fontsize=8.4,
                 color=COLOR_RISK if is_end else COLOR_REVIEW, fontweight="bold", zorder=6)
        ax0.text(x, y - 0.044, parts[0], ha="center", va="top", fontsize=7.2, fontweight="bold", color="#1e293b",
                 bbox=dict(boxstyle="square,pad=0.06", fc="#f8fafc", ec="none", alpha=0.85), zorder=6)

    ax0.add_patch(patches.Rectangle((0.04, 0.025), 0.92, 0.085, facecolor="#ffffff", edgecolor=COLOR_BORDER, lw=1.1))
    ax0.text(0.50, 0.082, "Problem: Camouflage noise hides laundering loop", ha="center", va="center",
             fontsize=8.2, fontweight="bold", color=COLOR_DARK)
    ax0.text(0.50, 0.047, "65.9% of adjacent links are benign retail traffic", ha="center", va="center",
             fontsize=7.5, color=COLOR_MUTED)

    # =========================================================================
    # PANEL (b): Stage 2 - Causal Pruning Mask
    # =========================================================================
    ax1 = axes[1]
    ax1.add_patch(patches.Rectangle((0.01, 0.01), 0.98, 0.98, facecolor="#fef2f2", edgecolor="#fca5a5", lw=1.3))
    ax1.add_patch(patches.Rectangle((0.01, 0.895), 0.98, 0.095, facecolor=COLOR_RISK, edgecolor="none"))
    ax1.text(0.50, 0.955, "STAGE 2: CAUSAL PRUNING (t = 120 ms)", ha="center", va="center",
             fontsize=10.2, fontweight="bold", color="#ffffff")
    ax1.text(0.50, 0.916, "GNN Edge-Trust Gate Isolates Criminal Backbone", ha="center", va="center",
             fontsize=8.2, color="#fee2e2")

    for name, (x, y) in chaff.items():
        ax1.scatter(x, y, s=95, color="#ffffff", edgecolor="#cbd5e1", lw=0.9, ls="--", zorder=2)
        ax1.text(x, y, "X", ha="center", va="center", fontsize=8.5, fontweight="bold", color="#94a3b8", zorder=3)
        lbl_y = y - 0.036 if y > 0.78 else y + 0.036
        ax1.text(x, lbl_y, "Pruned", ha="center", va="center", fontsize=6.8, color="#64748b", fontweight="bold", zorder=3)

    for u, v in causal_edges:
        p1, p2 = nodes[u], nodes[v]
        ax1.annotate("", xy=p2, xytext=p1,
                     arrowprops=dict(arrowstyle="-|>", lw=2.4, color=COLOR_RISK, shrinkA=9, shrinkB=9, mutation_scale=11), zorder=4)

    for name, (x, y) in nodes.items():
        ax1.scatter(x, y, s=360, color=COLOR_RISK, edgecolor=COLOR_DARK, lw=1.6, zorder=5)
        parts = name.split()
        ax1.text(x, y, parts[1], ha="center", va="center", fontsize=8.4, color="#ffffff", fontweight="bold", zorder=6)
        ax1.text(x, y - 0.044, parts[0], ha="center", va="top", fontsize=7.2, fontweight="bold", color=COLOR_DARK,
                 bbox=dict(boxstyle="square,pad=0.06", fc="#fef2f2", ec="none", alpha=0.9), zorder=6)

    ax1.text(0.52, 0.50, "100% Causal Ring\nIsolated (99.4% Flow)",
             ha="center", va="center", fontsize=8.2, fontweight="bold", color=COLOR_RISK,
             bbox=dict(boxstyle="round,pad=0.3", fc="#ffffff", ec=COLOR_RISK, lw=1.2), zorder=7)

    ax1.add_patch(patches.Rectangle((0.04, 0.025), 0.92, 0.085, facecolor="#ffffff", edgecolor="#fca5a5", lw=1.1))
    ax1.text(0.50, 0.082, "Defense: 14 Chaff Edges Pruned cleanly", ha="center", va="center",
             fontsize=8.2, fontweight="bold", color=COLOR_RISK)
    ax1.text(0.50, 0.047, "Smurfing & layering pathways completely unmasked", ha="center", va="center",
             fontsize=7.5, color=COLOR_MUTED)

    # =========================================================================
    # PANEL (c): Stage 3 - Certified Regulatory SAR Dossier
    # =========================================================================
    ax2 = axes[2]
    ax2.add_patch(patches.Rectangle((0.01, 0.01), 0.98, 0.98, facecolor="#f0fdf4", edgecolor="#86efac", lw=1.3))
    ax2.add_patch(patches.Rectangle((0.01, 0.895), 0.98, 0.095, facecolor=COLOR_SAFE, edgecolor="none"))
    ax2.text(0.50, 0.955, "STAGE 3: REGULATORY SAR (t = 340 ms)", ha="center", va="center",
             fontsize=10.2, fontweight="bold", color="#ffffff")
    ax2.text(0.50, 0.916, "AST-Verified FinCEN / goAML Filing", ha="center", va="center",
             fontsize=8.2, color="#dcfce7")

    sar_fields = [
        ("Case ID",      "SAR-2026-B8F91A04",      COLOR_DARK),
        ("Subject",      "ACC_9941 ($485k Wire)",  COLOR_RISK),
        ("Action Tier",  "Tier 1: Auto Quarantine", COLOR_RISK),
        ("Typology",     "Smurfing & Layering",    COLOR_REVIEW),
        ("Dwell Time",   "Rapid Wash (12 min)",    COLOR_GNN),
        ("Retention",    "99.42% Flow Preserved",  COLOR_SAFE),
        ("Audit Seal",   "SHA-256 Merkle WORM",    COLOR_DARK),
        ("Compliance",   "FinCEN 111 / SR 11-7",   COLOR_INGEST),
    ]

    y_start = 0.825
    dy = 0.088
    for i, (label, val, val_col) in enumerate(sar_fields):
        yp = y_start - i * dy
        ax2.add_patch(patches.Rectangle((0.04, yp - 0.032), 0.92, 0.068,
                                        facecolor="#ffffff", edgecolor="#86efac", lw=0.9))
        ax2.text(0.07, yp + 0.002, label, ha="left", va="center",
                 fontsize=8.2, fontweight="bold", color="#475569")
        ax2.text(0.93, yp + 0.002, val, ha="right", va="center",
                 fontsize=8.2, fontweight="bold", color=val_col)

    ax2.add_patch(patches.Rectangle((0.04, 0.025), 0.92, 0.085, facecolor="#ffffff", edgecolor="#86efac", lw=1.1))
    ax2.text(0.50, 0.082, "Outcome: Court-Admissible SAR Dossier", ha="center", va="center",
             fontsize=8.2, fontweight="bold", color=COLOR_SAFE)
    ax2.text(0.50, 0.047, "EBNF/Pydantic AST verified; 0.0% hallucination", ha="center", va="center",
             fontsize=7.5, color=COLOR_MUTED)

    fig.subplots_adjust(left=0.01, right=0.99, top=0.97, bottom=0.03, wspace=0.08)
    save_figure(fig, "fig_15node_forensic_progression", pad_inches=0.05)
    save_figure(fig, "15_node_subgraph", pad_inches=0.05)
    plt.close(fig)


if __name__ == "__main__":
    generate()
