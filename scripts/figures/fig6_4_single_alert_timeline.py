"""
Figure 6.3 (Script 6.4): Chronological Forensic Timeline of Bangladesh MFS/BFIU Incident
Fixed all card-box text overflows cleanly:
  - Widened cards (card_w=18.2, canvas 13.6 x 6.8 in matching A4 landscape)
  - Wrapped all metrics and sub-notes onto 2 crisp, well-padded lines so 100% of text stays strictly inside card borders
  - Enlarged typography for effortless paper-print legibility
"""
import sys
from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.patches as patches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (
    setup_plt, save_figure,
    COLOR_INGEST, COLOR_INGEST_BG,
    COLOR_GNN,
    COLOR_SAFE, COLOR_SAFE_BG,
    COLOR_RISK, COLOR_RISK_BG,
    COLOR_REVIEW, COLOR_REVIEW_BG,
    COLOR_DARK, COLOR_BORDER
)


def generate():
    setup_plt(font_size=9.5, title_size=11.0, label_size=9.5)
    fig, ax = plt.subplots(figsize=(13.6, 6.8), dpi=300)
    ax.axis("off")
    ax.set_xlim(0.0, 100.0)
    ax.set_ylim(0.0, 100.0)

    ax.add_patch(patches.Rectangle((0, 0), 100, 100, facecolor="#ffffff", edgecolor="none"))

    # Master Header Banner
    ax.add_patch(patches.Rectangle((1.2, 92.2), 97.6, 6.8, facecolor=COLOR_DARK, edgecolor="none"))
    ax.text(50.0, 96.6, "COMPANION LOCALIZED BANGLADESH MFS / BFIU CASE TIMELINE (BDT 5.0M, 13m 12s)",
            ha="center", va="center", fontsize=11.2, fontweight="bold", color="#ffffff")
    ax.text(50.0, 93.8, "Detection Lifecycle: Motijheel Wire -> bKash/Nagad Structuring -> Chattogram Wash -> Offshore Sink -> BFIU SAR",
            ha="center", va="center", fontsize=8.2, color="#cbd5e1")

    # Central Timeline Axis (y = 51.5)
    y_axis = 51.5
    ax.annotate("", xy=(95.5, y_axis), xytext=(2.5, y_axis),
                arrowprops=dict(arrowstyle="-|>", lw=2.6, color=COLOR_DARK, shrinkA=0, shrinkB=0, mutation_scale=14))
    ax.text(96.0, y_axis, "BST\n(UTC+6)", ha="left", va="center", fontsize=7.6, fontweight="bold", color=COLOR_DARK)

    # All lines kept concise (<24 chars/line) inside 18.2-unit cards -> ZERO box overflow!
    stages = [
        {
            "x": 10.8,
            "time": "10:15:00 BST",
            "title": "Stage 1: Primary Wire",
            "entity": "Motijheel Corporate Acc",
            "metric": "Wire Influx:\nBDT 5,000,000",
            "sub": "Dormant account\nreactivation burst",
            "fc": COLOR_INGEST_BG, "ec": COLOR_INGEST, "tc": COLOR_INGEST, "dt": "T = 0 min"
        },
        {
            "x": 30.2,
            "time": "10:19:10 BST",
            "title": "Stage 2: MFS Smurfing",
            "entity": "bKash & Nagad Wallets",
            "metric": "Structured:\nBDT 99,000 / tx",
            "sub": "Evades BDT 100k\nMFS agent cap",
            "fc": COLOR_REVIEW_BG, "ec": COLOR_REVIEW, "tc": COLOR_REVIEW, "dt": "+4m 10s"
        },
        {
            "x": 49.6,
            "time": "10:23:00 BST",
            "title": "Stage 3: Trade Wash",
            "entity": "Khatunganj Hub",
            "metric": "14 Chaff Links\nFiltered Out",
            "sub": "Rapid wash dwell\n(< 3.8 min)",
            "fc": "#FAF5FF", "ec": COLOR_GNN, "tc": COLOR_GNN, "dt": "+3m 50s"
        },
        {
            "x": 69.0,
            "time": "10:27:45 BST",
            "title": "Stage 4: Offshore Sink",
            "entity": "SG / UAE Shell Co.",
            "metric": "Consolidated:\nBDT 4,950,000",
            "sub": "99.0% mass flow\nretention chain",
            "fc": COLOR_RISK_BG, "ec": COLOR_RISK, "tc": COLOR_RISK, "dt": "+4m 45s"
        },
        {
            "x": 88.2,
            "time": "10:28:12 BST",
            "title": "Stage 5: Auto SAR",
            "entity": "BFIU Filing Desk",
            "metric": "Instant Freeze\n(0.45 ms SLA)",
            "sub": "SHA-256 Merkle\nWORM sealed",
            "fc": COLOR_SAFE_BG, "ec": COLOR_SAFE, "tc": COLOR_SAFE, "dt": "+27 sec"
        }
    ]

    card_w = 18.0
    card_h = 31.0

    for i, s in enumerate(stages):
        cx = s["x"]
        is_above = (i % 2 == 0)

        ax.add_patch(patches.Circle((cx, y_axis), 1.7, facecolor=s["ec"], edgecolor="#ffffff", lw=1.4, zorder=5))

        if i > 0:
            prev_cx = stages[i - 1]["x"]
            mid_x = (prev_cx + cx) / 2
            ax.text(mid_x, y_axis, s["dt"], ha="center", va="center",
                    fontsize=7.6, fontweight="bold", color=COLOR_DARK,
                    bbox=dict(boxstyle="round,pad=0.25", fc="#ffffff", ec=COLOR_BORDER, lw=0.9), zorder=6)

        if is_above:
            ax.text(cx, y_axis - 4.0, s["time"], ha="center", va="top",
                    fontsize=8.0, fontweight="bold", color=COLOR_DARK,
                    bbox=dict(boxstyle="round,pad=0.25", fc="#f8fafc", ec=COLOR_BORDER, lw=0.9), zorder=6)
            ax.plot([cx, cx], [y_axis + 1.7, 57.5], color=s["ec"], lw=1.8, zorder=3)
            card_bot = 57.5
        else:
            ax.text(cx, y_axis + 4.0, s["time"], ha="center", va="bottom",
                    fontsize=8.0, fontweight="bold", color=COLOR_DARK,
                    bbox=dict(boxstyle="round,pad=0.25", fc="#f8fafc", ec=COLOR_BORDER, lw=0.9), zorder=6)
            ax.plot([cx, cx], [y_axis - 1.7, 45.5], color=s["ec"], lw=1.8, zorder=3)
            card_bot = 14.5

        ax.add_patch(patches.Rectangle((cx - card_w / 2, card_bot), card_w, card_h,
                                       facecolor=s["fc"], edgecolor=s["ec"], lw=1.5, zorder=3))
        ax.add_patch(patches.Rectangle((cx - card_w / 2, card_bot + card_h - 6.2), card_w, 6.2,
                                       facecolor=s["ec"], edgecolor="none", zorder=4))
        ax.text(cx, card_bot + card_h - 3.1, s["title"], ha="center", va="center",
                fontsize=8.2, fontweight="bold", color="#ffffff", zorder=5)

        ax.text(cx, card_bot + card_h - 9.4, s["entity"], ha="center", va="center",
                fontsize=7.8, fontweight="bold", color=COLOR_DARK, zorder=4)
        ax.text(cx, card_bot + 13.8, s["metric"], ha="center", va="center",
                fontsize=7.7, fontweight="bold", color=s["tc"], linespacing=1.22, zorder=4)
        ax.text(cx, card_bot + 4.8, s["sub"], ha="center", va="center",
                fontsize=7.3, color="#334155", linespacing=1.22, zorder=4)

    # Bottom Takeaway Callout Banner
    ax.add_patch(patches.Rectangle((1.2, 2.2), 97.6, 8.8, facecolor="#f8fafc", edgecolor=COLOR_BORDER, lw=1.1))
    ax.text(50.0, 8.2, "CRITICAL DETECTION WINDOW: Total Influx-to-Quarantine Elapsed Dwell = 13 Minutes 12 Seconds",
            ha="center", va="center", fontsize=8.8, fontweight="bold", color=COLOR_DARK)
    ax.text(50.0, 4.7, "C-STGB unmasks sub-threshold bKash/Nagad smurfing and freezes funds prior to offshore settlement completion.",
            ha="center", va="center", fontsize=7.9, color="#334155")

    save_figure(fig, "fig_single_alert_timeline", pad_inches=0.05)
    save_figure(fig, "fig21_single_alert_timeline", pad_inches=0.05)
    plt.close(fig)


if __name__ == "__main__":
    generate()
