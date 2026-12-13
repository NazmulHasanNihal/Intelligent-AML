"""
Figure 5.1: Fast-Path Latency Workflow and Selective Conformal Triage
Pure vector matplotlib diagram replacing legacy fitz-patched PDF:
  - Eliminates "C-STGB Neural / Core" overlapping text artifact completely
  - Uses vertical portrait proportion (9.2 x 11.4 in -> 0.80:1) to fill the full A4 portrait page cleanly
  - Crisp 9.0–12.0pt typography across all 5 operational phases
"""
import sys
from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.patches as patches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import setup_plt, save_figure


def _card(ax, cx, cy, w, h, title, sub, fc="#ffffff", ec="#1e40af", tc="#1e3a8a",
          lw=1.5, title_fs=8.2, sub_fs=7.2):
    box = patches.FancyBboxPatch(
        (cx - w / 2, cy - h / 2), w, h,
        boxstyle="round,pad=0.25,rounding_size=1.0",
        facecolor=fc, edgecolor=ec, lw=lw, zorder=4
    )
    ax.add_patch(box)
    ax.text(cx, cy + h * 0.19, title, ha="center", va="center",
            fontsize=title_fs, fontweight="bold", color=tc, linespacing=1.1, zorder=5)
    ax.text(cx, cy - h * 0.22, sub, ha="center", va="center",
            fontsize=sub_fs, color="#334155", linespacing=1.18, zorder=5)


def generate():
    setup_plt(font_size=9.5, title_size=11.5, label_size=9.5)
    fig, ax = plt.subplots(figsize=(9.2, 11.4), dpi=300)
    ax.axis("off")
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.add_patch(patches.Rectangle((0, 0), 100, 100, facecolor="#ffffff", edgecolor="none"))

    # =========================================================================
    # PHASE 1-2: INGEST, CACHE LOOKUP & SCORING (y: 72 to 98)
    # =========================================================================
    ax.add_patch(patches.FancyBboxPatch(
        (2.0, 72.0), 96.0, 26.0,
        boxstyle="round,pad=0.3,rounding_size=1.4",
        facecolor="#f1f5ff", edgecolor="#bfdbfe", lw=1.3, zorder=1
    ))
    ax.text(4.5, 95.6, "PHASE 1-2  ·  INGEST, CACHE LOOKUP & NEURAL SCORING",
            ha="left", va="center", fontsize=10.2, fontweight="bold", color="#1e3a8a", zorder=3)

    # Start dot
    ax.add_patch(patches.Circle((5.0, 84.5), 1.3, facecolor="#0f172a", zorder=4))
    ax.annotate("", xy=(7.8, 84.5), xytext=(6.3, 84.5),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#0f172a", mutation_scale=11), zorder=4)

    # Inbound payment arrives
    _card(ax, 15.6, 84.5, 15.2, 11.2, "Inbound payment\narrives", "SWIFT · RTGS ·\nbKash · Crypto",
          fc="#ffffff", ec="#334155", tc="#0f172a", title_fs=8.0, sub_fs=7.0)

    # Arrow -> Diamond
    ax.annotate("", xy=(25.6, 84.5), xytext=(23.5, 84.5),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#334155", mutation_scale=11), zorder=4)

    # LRU Cache Diamond
    dx, dy, drx, dry = 32.5, 84.5, 6.8, 6.2
    ax.add_patch(patches.Polygon(
        [[dx - drx, dy], [dx, dy + dry], [dx + drx, dy], [dx, dy - dry]],
        facecolor="#ffffff", edgecolor="#334155", lw=1.5, zorder=4
    ))
    ax.text(dx, dy, "LRU cache\nhit?", ha="center", va="center",
            fontsize=8.0, fontweight="bold", color="#0f172a", zorder=5)

    # Fast-path & Dynamic k-hop branches (wider boxes w=19.4, safe padding)
    _card(ax, 52.8, 89.2, 19.6, 6.8, "Fast-path ego-graph", "cache hit · 0.18 ms",
          fc="#e8f1fb", ec="#1d4ed8", tc="#1e3a8a", title_fs=8.1, sub_fs=7.2)
    _card(ax, 52.8, 77.8, 19.6, 6.8, "Dynamic k-hop exp.", "DuckDB query · 2.1 ms",
          fc="#e8f1fb", ec="#1d4ed8", tc="#1e3a8a", title_fs=8.1, sub_fs=7.2)

    # Split Orthogonal Arrows from Diamond
    ax.plot([39.3, 41.2, 41.2], [84.5, 84.5, 89.2], color="#15803d", lw=1.6, zorder=3)
    ax.annotate("", xy=(42.7, 89.2), xytext=(41.2, 89.2),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#15803d", mutation_scale=11), zorder=4)
    ax.text(41.2, 91.2, "Yes", ha="center", va="bottom", fontsize=8.0, fontweight="bold", color="#15803d")

    ax.plot([39.3, 41.2, 41.2], [84.5, 84.5, 77.8], color="#b91c1c", lw=1.6, zorder=3)
    ax.annotate("", xy=(42.7, 77.8), xytext=(41.2, 77.8),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#b91c1c", mutation_scale=11), zorder=4)
    ax.text(41.2, 75.8, "No", ha="center", va="top", fontsize=8.0, fontweight="bold", color="#b91c1c")

    # Merge -> 12-D Invariants
    ax.plot([62.9, 64.4, 64.4], [89.2, 89.2, 83.5], color="#334155", lw=1.5, zorder=3)
    ax.plot([62.9, 64.4, 64.4], [77.8, 77.8, 83.5], color="#334155", lw=1.5, zorder=3)
    ax.annotate("", xy=(65.8, 83.5), xytext=(64.4, 83.5),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#334155", mutation_scale=11), zorder=4)

    _card(ax, 73.2, 83.5, 14.2, 11.2, "12-D\ninvariants", "Mass balance ·\nHawkes burst",
          fc="#e8f1fb", ec="#1d4ed8", tc="#1e3a8a", title_fs=8.1, sub_fs=7.1)

    ax.annotate("", xy=(82.4, 83.5), xytext=(80.6, 83.5),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#334155", mutation_scale=11), zorder=4)

    # Clean, Zero-Overlap C-STGB Neural Core Card
    _card(ax, 89.8, 83.5, 14.2, 11.2, "C-STGB Neural\nCore", "Non-conformity\n(0.45 ms SLA)",
          fc="#e8f1fb", ec="#1d4ed8", tc="#1e3a8a", title_fs=8.0, sub_fs=7.1)

    # =========================================================================
    # PHASE 3: CONFORMAL RISK CONTROL & THREE-TIER ROUTING (y: 23 to 69)
    # =========================================================================
    ax.add_patch(patches.FancyBboxPatch(
        (2.0, 23.0), 96.0, 46.0,
        boxstyle="round,pad=0.3,rounding_size=1.4",
        facecolor="#f8fafc", edgecolor="#cbd5e1", lw=1.3, zorder=1
    ))
    ax.text(4.5, 66.8, "PHASE 3  ·  CONFORMAL RISK CONTROL & THREE-TIER ROUTING",
            ha="left", va="center", fontsize=9.8, fontweight="bold", color="#0f172a", zorder=3)

    # Downward routing arrow from C-STGB Neural Core cleanly BELOW Phase 3 header!
    ax.plot([89.8, 89.8, 50.0], [77.6, 61.8, 61.8], color="#334155", lw=1.6, zorder=3)
    ax.annotate("", xy=(50.0, 58.8), xytext=(50.0, 61.8),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#334155", mutation_scale=11), zorder=4)
    ax.text(70.5, 62.6, "dual non-conformity scores vs. calibrated quantiles",
            ha="center", va="bottom", fontsize=8.0, fontweight="bold", color="#475569")

    # Conformal Decision Diamond (slightly lower y=52.5 for generous header air)
    cx, cy, crx, cry = 50.0, 52.8, 13.8, 5.8
    ax.add_patch(patches.Polygon(
        [[cx - crx, cy], [cx, cy + cry], [cx + crx, cy], [cx, cy - cry]],
        facecolor="#ffffff", edgecolor="#334155", lw=1.6, zorder=4
    ))
    ax.text(cx, cy, "Class-conditional\nCRC triage", ha="center", va="center",
            fontsize=9.2, fontweight="bold", color="#0f172a", zorder=5)

    # Branch Arrows to Tier 1, Tier 2, Tier 3
    ax.plot([36.2, 18.0], [52.8, 52.8], color="#b91c1c", lw=1.8, zorder=3)
    ax.annotate("", xy=(18.0, 46.2), xytext=(18.0, 52.8),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#b91c1c", mutation_scale=12), zorder=4)
    ax.text(26.5, 54.0, r"$\Gamma(X) = \{1\}$ illicit", ha="center", va="bottom",
            fontsize=8.6, fontweight="bold", color="#b91c1c")

    ax.annotate("", xy=(50.0, 46.2), xytext=(50.0, 47.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#b45309", mutation_scale=12), zorder=4)
    ax.text(59.0, 47.6, r"$\Gamma(X) = \{0,1\}$ ambiguous", ha="left", va="center",
            fontsize=8.4, fontweight="bold", color="#b45309")

    ax.plot([63.8, 82.0], [52.8, 52.8], color="#15803d", lw=1.8, zorder=3)
    ax.annotate("", xy=(82.0, 46.2), xytext=(82.0, 52.8),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#15803d", mutation_scale=12), zorder=4)
    ax.text(73.5, 54.0, r"$\Gamma(X) = \{0\}$ benign", ha="center", va="bottom",
            fontsize=8.6, fontweight="bold", color="#15803d")

    col_defs = [
        {
            "x": 18.0, "ec": "#b91c1c", "fc": "#fef2f2", "tc": "#991b1b",
            "cards": [
                ("Tier 1 · Instant auto-block", "18 of 10k tx (0.18%)"),
                ("Freeze assets, draft SAR", "Precision > 99.4%"),
                ("Trigger forensic swarm", "Multi-agent dossier"),
            ]
        },
        {
            "x": 50.0, "ec": "#d97706", "fc": "#fffbeb", "tc": "#92400e",
            "cards": [
                ("Tier 2 · Manual review", "49 of 10k tx (0.49%)"),
                ("SLA timer + review", "Swarm dossier attached"),
                ("Issue RFI or clear", "Decision to sign-off"),
            ]
        },
        {
            "x": 82.0, "ec": "#15803d", "fc": "#f0fdf4", "tc": "#166534",
            "cards": [
                ("Tier 3 · Straight-through", "9,933 of 10k tx (99.33%)"),
                ("Auto-clear instantly", "Benign guarantee > 99.9%"),
                ("Silent WORM audit log", "Append-only record"),
            ]
        },
    ]

    ys = [42.0, 34.2, 26.6]
    for col in col_defs:
        cx_c = col["x"]
        for r_idx, (ct, cs) in enumerate(col["cards"]):
            _card(ax, cx_c, ys[r_idx], 27.6, 5.2, ct, cs,
                  fc=col["fc"], ec=col["ec"], tc=col["tc"], title_fs=8.6, sub_fs=7.7)
            if r_idx < 2:
                ax.annotate("", xy=(cx_c, ys[r_idx + 1] + 2.85), xytext=(cx_c, ys[r_idx] - 2.85),
                            arrowprops=dict(arrowstyle="-|>", lw=1.5, color=col["ec"], mutation_scale=11), zorder=4)

    # =========================================================================
    # PHASE 4-5: RESOLUTION & CRYPTOGRAPHIC SEALING (y: 2.5 to 19.0)
    # =========================================================================
    ax.add_patch(patches.FancyBboxPatch(
        (2.0, 2.5), 96.0, 16.5,
        boxstyle="round,pad=0.3,rounding_size=1.4",
        facecolor="#f0fdf4", edgecolor="#86efac", lw=1.3, zorder=1
    ))
    ax.text(4.5, 16.5, "PHASE 4-5  ·  FORENSIC RESOLUTION & WORM SEALING",
            ha="left", va="center", fontsize=9.8, fontweight="bold", color="#14532d", zorder=3)

    ax.annotate("", xy=(18.0, 12.8), xytext=(18.0, 23.7),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#b91c1c", mutation_scale=11), zorder=4)
    ax.annotate("", xy=(50.0, 12.8), xytext=(50.0, 23.7),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#d97706", mutation_scale=11), zorder=4)
    ax.annotate("", xy=(82.0, 12.8), xytext=(82.0, 23.7),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#15803d", mutation_scale=11), zorder=4)

    _card(ax, 18.0, 8.2, 27.6, 7.2, "4-agent forensic swarm",
          "Investigator · SAR drafter\nAuditor · AST verifier",
          fc="#faf5ff", ec="#7c3aed", tc="#5b21b6", title_fs=8.8, sub_fs=7.6)
    _card(ax, 50.0, 8.2, 27.6, 7.2, "Maker-checker sign-off",
          "Primary analyst +\nsenior officer (4 eyes)",
          fc="#ecfdf5", ec="#0f766e", tc="#115e59", title_fs=8.8, sub_fs=7.6)
    _card(ax, 82.0, 8.2, 27.6, 7.2, "HSM seal & WORM vault",
          "FIPS 140-2 token ·\nSHA-256 Merkle chain",
          fc="#ecfdf5", ec="#15803d", tc="#14532d", title_fs=8.8, sub_fs=7.6)

    ax.annotate("", xy=(36.0, 8.2), xytext=(32.1, 8.2),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#0f766e", mutation_scale=12), zorder=4)
    ax.annotate("", xy=(68.0, 8.2), xytext=(64.1, 8.2),
                arrowprops=dict(arrowstyle="-|>", lw=1.8, color="#15803d", mutation_scale=12), zorder=4)

    save_figure(fig, "fig_operational_workflow", pad_inches=0.05)
    plt.close(fig)


if __name__ == "__main__":
    generate()
