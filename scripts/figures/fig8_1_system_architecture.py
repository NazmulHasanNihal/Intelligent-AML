"""
Figure 8.1: System Architecture of Intelligent-AML Production Serving
Pure vector matplotlib diagram replacing legacy fitz-patched PDF:
  - Moderately larger portrait format (9.4 x 10.6 in) tailored for A4 \FullPageFig{\textwidth}
  - Crisp, well-spaced vector typography (8.5-11.0pt) easily legible in paper print
  - Zero redaction artifacts or blurry embedded text
"""
import sys
from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.patches as patches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import setup_plt, save_figure


def _pill(ax, x, y, w, h, title, sub="", fc="#ffffff", ec="#1d4ed8", tc="#1e3a8a",
          title_fs=9.6, sub_fs=8.2, lw=1.4):
    ax.add_patch(patches.FancyBboxPatch(
        (x, y), w, h,
        boxstyle="round,pad=0.25,rounding_size=1.0",
        facecolor=fc, edgecolor=ec, lw=lw, zorder=4
    ))
    if sub:
        ax.text(x + w / 2, y + h * 0.64, title, ha="center", va="center",
                fontsize=title_fs, fontweight="bold", color=tc, zorder=5)
        ax.text(x + w / 2, y + h * 0.30, sub, ha="center", va="center",
                fontsize=sub_fs, color="#334155", zorder=5)
    else:
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center",
                fontsize=title_fs, fontweight="bold", color=tc, zorder=5)


def generate():
    setup_plt(font_size=9.5, title_size=11.5, label_size=9.5)
    fig, ax = plt.subplots(figsize=(9.4, 10.6), dpi=300)
    ax.axis("off")
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.add_patch(patches.Rectangle((0, 0), 100, 100, facecolor="#ffffff", edgecolor="none"))

    # =========================================================================
    # TOP SECTION: STREAMING INGESTION & ANALYTICAL ENGINE (y: 66.5 to 98.5)
    # =========================================================================
    ax.add_patch(patches.FancyBboxPatch(
        (2.0, 66.5), 96.0, 32.0,
        boxstyle="round,pad=0.3,rounding_size=1.4",
        facecolor="#f1f5ff", edgecolor="#bfdbfe", lw=1.3, zorder=1
    ))
    ax.text(4.2, 95.8, "STREAMING INGESTION & ANALYTICAL ENGINE",
            ha="left", va="center", fontsize=10.5, fontweight="bold", color="#1e3a8a", zorder=3)

    sources = [
        (3.8,  21.6, "SWIFT Wire\nMT103 / MT700"),
        (27.4, 21.6, "Domestic RTGS\n& BEFTN"),
        (51.0, 21.6, "Mobile Money\n(bKash, Nagad)"),
        (74.6, 21.6, "Crypto Ledger\n(UTXO / EVM)"),
    ]
    for sx, sw, stitle in sources:
        _pill(ax, sx, 87.8, sw, 5.8, stitle, fc="#ffffff", ec="#334155", tc="#0f172a", title_fs=7.8)
        ax.annotate("", xy=(sx + sw / 2, 84.8), xytext=(sx + sw / 2, 87.5),
                    arrowprops=dict(arrowstyle="-|>", lw=1.5, color="#334155", mutation_scale=10), zorder=4)

    _pill(ax, 4.0, 77.6, 92.0, 6.8, "Redpanda / Kafka Distributed Message Bus",
          "31,250+ msg/s  ·  Partition-ordered per account entity",
          fc="#e0f2fe", ec="#0284c7", tc="#0369a1", title_fs=10.0, sub_fs=8.5)

    ax.annotate("", xy=(50.0, 74.8), xytext=(50.0, 77.3),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#0284c7", mutation_scale=11), zorder=4)

    _pill(ax, 4.0, 68.0, 92.0, 6.6, "DuckDB Embedded OLAP + Apache Arrow Zero-Copy Engine",
          "Vectorized SQL  ·  Zero-copy tensors (0.32 ms)  ·  Schema discovery  ·  Causal slicing",
          fc="#e8f1fb", ec="#1d4ed8", tc="#1e3a8a", title_fs=10.0, sub_fs=8.5)

    # =========================================================================
    # MIDDLE ROW: 3 PARALLEL CORES (y: 26.5 to 61.5)
    # =========================================================================
    # Arrow Ingestion -> Invariant Kernel
    ax.annotate("", xy=(17.5, 61.8), xytext=(17.5, 67.6),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#1d4ed8", mutation_scale=11), zorder=4)

    # Column 1: INVARIANT KERNEL (x: 2..31.5)
    ax.add_patch(patches.FancyBboxPatch(
        (2.0, 26.5), 29.5, 35.0,
        boxstyle="round,pad=0.3,rounding_size=1.3",
        facecolor="#f8fafc", edgecolor="#bfdbfe", lw=1.3, zorder=1
    ))
    ax.text(3.8, 58.6, "INVARIANT KERNEL (12-D)", ha="left", va="center",
            fontsize=8.8, fontweight="bold", color="#1e3a8a", zorder=3)

    _pill(ax, 3.8, 50.0, 25.9, 5.4, "Mass-balance flow ratio", fc="#e8f1fb", ec="#2563eb", tc="#1e3a8a", title_fs=8.0)
    _pill(ax, 3.8, 43.0, 25.9, 5.4, "Degree asymmetry", fc="#e8f1fb", ec="#2563eb", tc="#1e3a8a", title_fs=8.0)
    _pill(ax, 3.8, 36.0, 25.9, 5.4, "Hawkes burst & taint", fc="#e8f1fb", ec="#2563eb", tc="#1e3a8a", title_fs=8.0)
    _pill(ax, 3.8, 28.2, 25.9, 6.2, "LRU ego-graph cache", "50k nodes (88.4% hit · 0.45 ms)",
          fc="#ffffff", ec="#334155", tc="#0f172a", title_fs=8.0, sub_fs=7.0)

    # Arrow Column 1 -> Column 2
    ax.annotate("", xy=(34.6, 44.0), xytext=(31.8, 44.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#1d4ed8", mutation_scale=11), zorder=4)

    # Column 2: C-STGB INFERENCE CORE (x: 34.8..66.8)
    ax.add_patch(patches.FancyBboxPatch(
        (34.8, 26.5), 32.0, 35.0,
        boxstyle="round,pad=0.3,rounding_size=1.3",
        facecolor="#f5f3ff", edgecolor="#ddd6fe", lw=1.3, zorder=1
    ))
    ax.text(36.6, 58.6, "C-STGB INFERENCE CORE", ha="left", va="center",
            fontsize=8.8, fontweight="bold", color="#5b21b6", zorder=3)

    _pill(ax, 36.8, 48.8, 28.0, 6.8, "Tri-band temporal attn.",
          "C-STGB Spatio-Temporal GNN",
          fc="#ede9fe", ec="#7c3aed", tc="#4c1d95", title_fs=8.1, sub_fs=7.1)
    ax.annotate("", xy=(50.8, 45.6), xytext=(50.8, 48.4),
                arrowprops=dict(arrowstyle="-|>", lw=1.5, color="#7c3aed", mutation_scale=10), zorder=4)

    _pill(ax, 36.8, 38.4, 28.0, 6.8, "Edge-trust camouflage gate",
          "Prunes 65.9% benign chaff links",
          fc="#ede9fe", ec="#7c3aed", tc="#4c1d95", title_fs=8.1, sub_fs=7.1)
    ax.annotate("", xy=(50.8, 35.2), xytext=(50.8, 38.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.5, color="#7c3aed", mutation_scale=10), zorder=4)

    _pill(ax, 36.8, 28.0, 28.0, 6.8, "Evidence-adaptive fusion",
          "Cold-start safe · Bayes head",
          fc="#ede9fe", ec="#7c3aed", tc="#4c1d95", title_fs=8.1, sub_fs=7.1)

    # Arrow Column 2 -> Column 3
    ax.annotate("", xy=(69.8, 44.0), xytext=(67.1, 44.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#5b21b6", mutation_scale=11), zorder=4)

    # Column 3: CONFORMAL TRIAGE (x: 70.0..98.0)
    ax.add_patch(patches.FancyBboxPatch(
        (70.0, 26.5), 28.0, 35.0,
        boxstyle="round,pad=0.3,rounding_size=1.3",
        facecolor="#f8fafc", edgecolor="#cbd5e1", lw=1.3, zorder=1
    ))
    ax.text(71.8, 58.6, "CONFORMAL TRIAGE (CRC)", ha="left", va="center",
            fontsize=8.6, fontweight="bold", color="#0f172a", zorder=3)

    _pill(ax, 71.8, 48.4, 24.4, 7.2, "Tier 1 · Auto-Block",
          "0.18% traffic · Freeze + SAR",
          fc="#fef2f2", ec="#b91c1c", tc="#991b1b", title_fs=8.2, sub_fs=7.2)
    _pill(ax, 71.8, 38.4, 24.4, 7.2, "Tier 2 · Review Queue",
          "0.49% traffic · Analyst + Swarm",
          fc="#fffbeb", ec="#d97706", tc="#92400e", title_fs=8.2, sub_fs=7.2)
    _pill(ax, 71.8, 28.4, 24.4, 7.2, "Tier 3 · Straight-Through",
          "99.33% traffic · Auto-clear",
          fc="#f0fdf4", ec="#15803d", tc="#166534", title_fs=8.2, sub_fs=7.2)

    # Escalation connector from Conformal Triage down to Swarm
    ax.plot([84.0, 84.0, 29.5], [26.2, 22.8, 22.8], color="#b45309", lw=1.8, zorder=3)
    ax.annotate("", xy=(29.5, 19.6), xytext=(29.5, 22.8),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#b45309", mutation_scale=11), zorder=4)
    ax.text(55.5, 23.4, "Tier 1 / Tier 2 Forensic Escalations", ha="center", va="bottom",
            fontsize=8.8, fontweight="bold", color="#92400e")

    # =========================================================================
    # BOTTOM ROW: FORENSIC SWARM & GOVERNANCE WORM VAULT (y: 2.0 to 19.2)
    # =========================================================================
    # Left Box: Swarm
    ax.add_patch(patches.FancyBboxPatch(
        (2.0, 2.0), 54.0, 17.2,
        boxstyle="round,pad=0.3,rounding_size=1.3",
        facecolor="#faf5ff", edgecolor="#ddd6fe", lw=1.3, zorder=1
    ))
    ax.text(4.0, 16.4, "AUTONOMOUS 4-AGENT FORENSIC SWARM", ha="left", va="center",
            fontsize=9.6, fontweight="bold", color="#5b21b6", zorder=3)

    swarm_roles = ["Forensic\nInvestigator", "SAR XML\nDrafter", "Compliance\nAuditor", "AST Schema\nVerifier"]
    for idx, rname in enumerate(swarm_roles):
        rx = 3.6 + idx * 12.9
        _pill(ax, rx, 4.2, 11.4, 9.6, rname, fc="#ffffff", ec="#7c3aed", tc="#4c1d95", title_fs=7.6)
        if idx < 3:
            ax.annotate("", xy=(rx + 12.7, 9.0), xytext=(rx + 11.6, 9.0),
                        arrowprops=dict(arrowstyle="-|>", lw=1.4, color="#7c3aed", mutation_scale=10), zorder=4)

    # Connector Swarm -> Governance
    ax.annotate("", xy=(59.8, 9.0), xytext=(56.3, 9.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#0f766e", mutation_scale=11), zorder=4)

    # Right Box: Governance & WORM Vault
    ax.add_patch(patches.FancyBboxPatch(
        (60.0, 2.0), 38.0, 17.2,
        boxstyle="round,pad=0.3,rounding_size=1.3",
        facecolor="#ecfdf5", edgecolor="#a7f3d0", lw=1.3, zorder=1
    ))
    ax.text(62.0, 16.4, "GOVERNANCE & WORM VAULT", ha="left", va="center",
            fontsize=8.8, fontweight="bold", color="#065f46", zorder=3)

    gov_cards = ["Maker-\nChecker", "FIPS 140-2\nHSM Seal", "SHA-256\nWORM Vault"]
    for idx, gname in enumerate(gov_cards):
        gx = 61.5 + idx * 11.9
        _pill(ax, gx, 4.2, 10.7, 9.6, gname, fc="#ffffff", ec="#0f766e", tc="#064e3b", title_fs=7.6)
        if idx < 2:
            ax.annotate("", xy=(gx + 11.6, 9.0), xytext=(gx + 10.8, 9.0),
                        arrowprops=dict(arrowstyle="-|>", lw=1.4, color="#0f766e", mutation_scale=10), zorder=4)

    save_figure(fig, "fig_system_architecture", pad_inches=0.05)
    plt.close(fig)


if __name__ == "__main__":
    generate()
