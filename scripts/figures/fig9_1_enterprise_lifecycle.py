"""
Figure 9.1: 8-Week Enterprise Production Deployment Roadmap
Clean, easy-to-understand 8-Week PFD tailored for A4 \LandscapeFig (14.4 x 7.2 in):
  - Stage I (Weeks 1-2): Passive Shadow Calibration
  - Stage II (Weeks 3-5): Dual-Run Co-Pilot Validation
  - Stage III (Weeks 6-8): Autonomous Straight-Through Production
  - Clear Gate 1 (Week 2) and Gate 2 (Week 5) readiness diamonds
  - Spacious readable text (>= 6.8pt to 11pt) with zero cramped or colliding cards
"""
import sys
from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.patches as patches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (
    setup_plt, save_figure,
    COLOR_INGEST, COLOR_INGEST_BG,
    COLOR_SAFE, COLOR_SAFE_BG,
    COLOR_RISK, COLOR_REVIEW, COLOR_REVIEW_BG,
    COLOR_DARK, COLOR_MUTED, COLOR_BORDER
)


def draw_pfd_node(ax, x, y, w, h, step_tag, title, subtitle, bullets, border_color, header_color, badge=""):
    box = patches.FancyBboxPatch(
        (x, y), w, h,
        boxstyle="round,pad=0.2,rounding_size=0.6",
        facecolor="#ffffff", edgecolor=border_color, lw=1.3, zorder=2
    )
    ax.add_patch(box)

    hdr_h = 4.4
    ax.add_patch(patches.Rectangle((x, y + h - hdr_h), w, hdr_h, facecolor=header_color, edgecolor="none", zorder=3))
    ax.text(x + 1.0, y + h - 2.2, step_tag, ha="left", va="center", fontsize=7.0, fontweight="bold", color="#ffffff", zorder=4)
    ax.text(x + w - 1.0, y + h - 2.2, title, ha="right", va="center", fontsize=7.2, fontweight="bold", color="#ffffff", zorder=4)

    ax.text(x + w / 2, y + h - 6.1, subtitle, ha="center", va="center", fontsize=6.2, fontstyle="italic", color=COLOR_MUTED, zorder=4)

    n_b = len(bullets)
    content_top = y + h - 7.8
    content_bot = y + 4.3 if badge else y + 1.2
    dy = (content_top - content_bot) / max(n_b, 1)
    for i, btxt in enumerate(bullets):
        cur_y = content_top - (i + 0.5) * dy
        ax.plot([x + 1.4], [cur_y], marker=">", markersize=2.6, color=header_color, zorder=4)
        ax.text(x + 2.3, cur_y, btxt, ha="left", va="center", fontsize=6.4, color="#1e293b", zorder=4)

    if badge:
        ax.add_patch(patches.FancyBboxPatch(
            (x + 1.0, y + 0.8), w - 2.0, 2.9,
            boxstyle="round,pad=0.1,rounding_size=0.3",
            facecolor="#f8fafc", edgecolor=border_color, lw=0.8, zorder=3
        ))
        ax.text(x + w / 2, y + 2.25, badge, ha="center", va="center", fontsize=6.4, fontweight="bold", color=border_color, zorder=4)


def draw_gateway_diamond(ax, cx, cy, w, h, title, subtitle, border_color, fill_color):
    pts = [[cx, cy + h / 2], [cx + w / 2, cy], [cx, cy - h / 2], [cx - w / 2, cy]]
    ax.add_patch(patches.Polygon(pts, facecolor=fill_color, edgecolor=border_color, lw=1.4, zorder=3))
    ax.text(cx, cy + 1.5, title, ha="center", va="center", fontsize=6.8, fontweight="bold", color=COLOR_DARK, zorder=4)
    ax.text(cx, cy - 1.3, subtitle, ha="center", va="center", fontsize=5.2, fontstyle="italic", color=COLOR_MUTED, zorder=4)


def generate():
    setup_plt(font_size=9.5, title_size=11.0, label_size=9.5)
    fig, ax = plt.subplots(figsize=(14.4, 7.2), dpi=300)
    ax.axis("off")
    ax.set_xlim(0.0, 100.0)
    ax.set_ylim(0.0, 100.0)
    ax.add_patch(patches.Rectangle((0, 0), 100, 100, facecolor="#ffffff", edgecolor="none"))

    # Top Title Banner
    ax.add_patch(patches.Rectangle((1.2, 92.4), 97.6, 6.6, facecolor=COLOR_DARK, edgecolor="none", zorder=2))
    ax.text(50.0, 96.7, "C-STGB: 8-WEEK ENTERPRISE PRODUCTION DEPLOYMENT ROADMAP",
            ha="center", va="center", fontsize=11.4, fontweight="bold", color="#ffffff", zorder=3)
    ax.text(50.0, 94.0, "Three-Stage Governance Transition: Shadow Mirror (Wks 1-2) -> Dual-Run Co-Pilot (Wks 3-5) -> Autonomous STP (Wks 6-8)",
            ha="center", va="center", fontsize=8.0, color="#cbd5e1", zorder=3)

    lane_y = 16.5
    lane_h = 74.0
    lanes_meta = [
        {"x": 1.4,  "w": 26.8, "stage_tag": "STAGE I (WEEKS 1-2)", "title": "PASSIVE SHADOW",
         "mandate": "Zero Live Impact & KS Baseline", "fc": COLOR_INGEST_BG, "ec": COLOR_INGEST, "hdr": COLOR_INGEST},
        {"x": 36.8, "w": 26.8, "stage_tag": "STAGE II (WEEKS 3-5)", "title": "DUAL-RUN CO-PILOT",
         "mandate": "Four-Eyes Pilot & Burst Testing", "fc": COLOR_REVIEW_BG, "ec": COLOR_REVIEW, "hdr": COLOR_REVIEW},
        {"x": 72.2, "w": 26.4, "stage_tag": "STAGE III (WEEKS 6-8)", "title": "AUTONOMOUS STP",
         "mandate": "99.33% STP & Auto-SAR Vault", "fc": COLOR_SAFE_BG, "ec": COLOR_SAFE, "hdr": COLOR_SAFE},
    ]

    for lm in lanes_meta:
        ax.add_patch(patches.FancyBboxPatch(
            (lm["x"], lane_y), lm["w"], lane_h,
            boxstyle="round,pad=0.2,rounding_size=0.6",
            facecolor=lm["fc"], edgecolor=lm["ec"], lw=1.2, alpha=0.35, zorder=1
        ))
        ax.add_patch(patches.FancyBboxPatch(
            (lm["x"] + 0.5, 84.6), lm["w"] - 1.0, 5.2,
            boxstyle="round,pad=0.15,rounding_size=0.4",
            facecolor=lm["hdr"], edgecolor="none", zorder=3
        ))
        ax.text(lm["x"] + lm["w"] / 2, 87.9, f"{lm['stage_tag']}: {lm['title']}",
                ha="center", va="center", fontsize=7.8, fontweight="bold", color="#ffffff", zorder=4)
        ax.text(lm["x"] + lm["w"] / 2, 85.6, lm["mandate"],
                ha="center", va="center", fontsize=6.3, fontstyle="italic", color="#f8fafc", zorder=4)

    # STAGE I (Weeks 1-2)
    draw_pfd_node(
        ax, x=2.0, y=64.5, w=25.6, h=18.0,
        step_tag="WK 1 · 1.1", title="Kafka Mirror Tap", subtitle="Read-Only Stream Tap",
        bullets=["• 0.0 ms latency on live rails", "• Arrow tap: 31,250 tx/s", "• Isolated shadow deployment"],
        border_color=COLOR_INGEST, header_color=COLOR_INGEST, badge="SLA Impact: 0.00 ms"
    )
    ax.annotate("", xy=(14.8, 59.8), xytext=(14.8, 64.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color=COLOR_INGEST, mutation_scale=10), zorder=4)
    ax.text(15.6, 61.9, "Mirrored Events", ha="left", va="center", fontsize=6.0, fontweight="bold", color=COLOR_INGEST)

    draw_pfd_node(
        ax, x=2.0, y=41.5, w=25.6, h=18.0,
        step_tag="WK 1-2 · 1.2", title="Zero-Copy Profiling", subtitle="Rolling Conformal Calibration",
        bullets=["• Builds chronological D_cal", "• Verifies 12-D flow laws", "• Tracks 2-sample KS drift"],
        border_color=COLOR_INGEST, header_color=COLOR_INGEST, badge="1M+ Events Profiled"
    )
    ax.annotate("", xy=(14.8, 36.8), xytext=(14.8, 41.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color=COLOR_INGEST, mutation_scale=10), zorder=4)
    ax.text(15.6, 38.9, "Calibrated Quantiles", ha="left", va="center", fontsize=6.0, fontweight="bold", color=COLOR_INGEST)

    draw_pfd_node(
        ax, x=2.0, y=18.5, w=25.6, h=18.0,
        step_tag="WK 2 · 1.3", title="Drift & Bound Audit", subtitle="Week 2 Stability Checkpoint",
        bullets=["• Enforces KS p > 0.05", "• Validates coverage >= 99.0%", "• Freezes calibration weights"],
        border_color=COLOR_INGEST, header_color=COLOR_INGEST, badge="Ready for Gate 1"
    )

    # GATE 1 (Week 2)
    ax.annotate("", xy=(29.4, 27.5), xytext=(27.8, 27.5),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color=COLOR_DARK, mutation_scale=10), zorder=4)
    draw_gateway_diamond(ax, cx=32.4, cy=27.5, w=6.0, h=11.5, title="GATE 1", subtitle="Wk 2 Check",
                         border_color=COLOR_RISK, fill_color="#fee2e2")
    ax.add_patch(patches.FancyBboxPatch((29.3, 41.8), 6.2, 17.5, boxstyle="round,pad=0.15,rounding_size=0.4",
                                        facecolor="#ffffff", edgecolor=COLOR_RISK, lw=1.0, zorder=3))
    ax.text(32.4, 57.0, "CRITERIA 1", ha="center", va="center", fontsize=6.6, fontweight="bold", color=COLOR_RISK)
    ax.plot([29.9, 34.9], [54.8, 54.8], color=COLOR_BORDER, lw=0.7)
    ax.text(32.4, 51.8, "KS Drift:", ha="center", va="center", fontsize=6.0, color="#475569")
    ax.text(32.4, 49.0, "p > 0.05", ha="center", va="center", fontsize=7.0, fontweight="bold", color=COLOR_SAFE)
    ax.text(32.4, 45.8, "Coverage:", ha="center", va="center", fontsize=6.0, color="#475569")
    ax.text(32.4, 43.2, ">= 99.0%", ha="center", va="center", fontsize=7.0, fontweight="bold", color=COLOR_INGEST)
    ax.plot([32.4, 32.4], [41.8, 33.25], color=COLOR_RISK, lw=1.3, ls=":", zorder=4)

    ax.plot([35.4, 36.1, 36.1, 37.4], [27.5, 27.5, 73.5, 73.5], color=COLOR_SAFE, lw=1.9, zorder=4)
    ax.annotate("", xy=(37.4, 73.5), xytext=(36.6, 73.5),
                arrowprops=dict(arrowstyle="-|>", lw=1.9, color=COLOR_SAFE, mutation_scale=11), zorder=5)
    ax.text(36.1, 50.5, "PASS -> STAGE II", ha="center", va="center", rotation=90,
            fontsize=6.0, fontweight="bold", color=COLOR_SAFE,
            bbox=dict(boxstyle="round,pad=0.18", fc="#ffffff", ec=COLOR_SAFE, lw=0.8), zorder=6)

    # STAGE II (Weeks 3-5)
    draw_pfd_node(
        ax, x=37.4, y=64.5, w=25.6, h=18.0,
        step_tag="WK 3 · 2.1", title="Dual-Run Pilot", subtitle="Side-by-Side Legacy Comparison",
        bullets=["• Scores live feed in parallel", "• Unmasks multi-hop smurfing", "• Legacy rules retain hold lock"],
        border_color=COLOR_REVIEW, header_color=COLOR_REVIEW, badge="Shadow + Legacy Sync"
    )
    ax.annotate("", xy=(50.2, 59.8), xytext=(50.2, 64.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color=COLOR_REVIEW, mutation_scale=10), zorder=4)
    ax.text(51.0, 61.9, "Tier-2 Alerts", ha="left", va="center", fontsize=6.0, fontweight="bold", color=COLOR_REVIEW)

    draw_pfd_node(
        ax, x=37.4, y=41.5, w=25.6, h=18.0,
        step_tag="WK 4 · 2.2", title="Four-Eyes Co-Pilot", subtitle="Human-in-the-Loop Desk Pilot",
        bullets=["• Routes Tier-2 with GNN maps", "• Verifies AST SAR accuracy", "• Captures analyst feedback"],
        border_color=COLOR_REVIEW, header_color=COLOR_REVIEW, badge="99.51% Queue Cut Verified"
    )
    ax.annotate("", xy=(50.2, 36.8), xytext=(50.2, 41.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color=COLOR_REVIEW, mutation_scale=10), zorder=4)
    ax.text(51.0, 38.9, "Stress Signoff", ha="left", va="center", fontsize=6.0, fontweight="bold", color=COLOR_REVIEW)

    draw_pfd_node(
        ax, x=37.4, y=18.5, w=25.6, h=18.0,
        step_tag="WK 5 · 2.3", title="Burst SLA Stress Test", subtitle="Week 5 Production Readiness",
        bullets=["• Sustained 10,000+ tx/s load", "• Tail latency P99 < 2.50 ms", "• HPA replica failover check"],
        border_color=COLOR_REVIEW, header_color=COLOR_REVIEW, badge="Ready for Gate 2"
    )

    # GATE 2 (Week 5)
    ax.annotate("", xy=(64.8, 27.5), xytext=(63.2, 27.5),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color=COLOR_DARK, mutation_scale=10), zorder=4)
    draw_gateway_diamond(ax, cx=67.8, cy=27.5, w=6.0, h=11.5, title="GATE 2", subtitle="Wk 5 Check",
                         border_color=COLOR_REVIEW, fill_color="#fffbeb")
    ax.add_patch(patches.FancyBboxPatch((64.7, 41.8), 6.2, 17.5, boxstyle="round,pad=0.15,rounding_size=0.4",
                                        facecolor="#ffffff", edgecolor=COLOR_REVIEW, lw=1.0, zorder=3))
    ax.text(67.8, 57.0, "CRITERIA 2", ha="center", va="center", fontsize=6.6, fontweight="bold", color=COLOR_REVIEW)
    ax.plot([65.3, 70.3], [54.8, 54.8], color=COLOR_BORDER, lw=0.7)
    ax.text(67.8, 51.8, "P99 SLA:", ha="center", va="center", fontsize=6.0, color="#475569")
    ax.text(67.8, 49.0, "< 2.5 ms", ha="center", va="center", fontsize=7.0, fontweight="bold", color=COLOR_SAFE)
    ax.text(67.8, 45.8, "Burst Rate:", ha="center", va="center", fontsize=6.0, color="#475569")
    ax.text(67.8, 43.2, "10k+ tx/s", ha="center", va="center", fontsize=7.0, fontweight="bold", color=COLOR_INGEST)
    ax.plot([67.8, 67.8], [41.8, 33.25], color=COLOR_REVIEW, lw=1.3, ls=":", zorder=4)

    ax.plot([70.8, 71.5, 71.5, 72.8], [27.5, 27.5, 73.5, 73.5], color=COLOR_SAFE, lw=1.9, zorder=4)
    ax.annotate("", xy=(72.8, 73.5), xytext=(72.0, 73.5),
                arrowprops=dict(arrowstyle="-|>", lw=1.9, color=COLOR_SAFE, mutation_scale=11), zorder=5)
    ax.text(71.5, 50.5, "PASS -> GO LIVE", ha="center", va="center", rotation=90,
            fontsize=6.0, fontweight="bold", color=COLOR_SAFE,
            bbox=dict(boxstyle="round,pad=0.18", fc="#ffffff", ec=COLOR_SAFE, lw=0.8), zorder=6)

    # STAGE III (Weeks 6-8)
    draw_pfd_node(
        ax, x=72.8, y=64.5, w=25.2, h=18.0,
        step_tag="WK 6 · 3.1", title="Autonomous STP Cutover", subtitle="Live Payment Authority",
        bullets=["• 99.33% auto-cleared STP", "• 0.45 ms Fast-Path P50", "• Full production wire authority"],
        border_color=COLOR_SAFE, header_color=COLOR_SAFE, badge="Clearance SLA: 0.45 ms"
    )
    ax.annotate("", xy=(85.4, 59.8), xytext=(85.4, 64.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color=COLOR_SAFE, mutation_scale=10), zorder=4)
    ax.text(86.2, 61.9, "Tier-1 Freeze", ha="left", va="center", fontsize=6.0, fontweight="bold", color=COLOR_SAFE)

    draw_pfd_node(
        ax, x=72.8, y=41.5, w=25.2, h=18.0,
        step_tag="WK 7 · 3.2", title="Tier-1 SAR Automation", subtitle="Auto-Quarantine & XML Filing",
        bullets=["• 0.18% instant hold freeze", "• FinCEN/goAML XML (28.4 s)", "• Mandatory 4-Eyes signoff"],
        border_color=COLOR_SAFE, header_color=COLOR_SAFE, badge="0.0% AST Hallucination"
    )
    ax.annotate("", xy=(85.4, 36.8), xytext=(85.4, 41.0),
                arrowprops=dict(arrowstyle="-|>", lw=1.6, color=COLOR_SAFE, mutation_scale=10), zorder=4)
    ax.text(86.2, 38.9, "WORM Receipts", ha="left", va="center", fontsize=6.0, fontweight="bold", color=COLOR_SAFE)

    draw_pfd_node(
        ax, x=72.8, y=18.5, w=25.2, h=18.0,
        step_tag="WK 8 · 3.3", title="Statutory Governance", subtitle="Merkle WORM & SR 11-7 Signoff",
        bullets=["• SHA-256 Merkle root lock", "• 7-year immutable S3 WORM", "• Full SR 11-7 / BFIU signoff"],
        border_color=COLOR_SAFE, header_color=COLOR_SAFE, badge="8-WEEK GO-LIVE COMPLETE"
    )

    # Bottom Executive Footer Strip
    footer_cards = [
        {"x": 1.4,  "w": 30.8, "title": "STAGE I (WEEKS 1-2): SHADOW TAP",
         "lines": ["• Read-only Kafka mirror (0.00 ms impact).", "• 12-D invariants & KS drift stability check."],
         "border": COLOR_INGEST, "bg": COLOR_INGEST_BG},
        {"x": 34.4, "w": 31.2, "title": "STAGE II (WEEKS 3-5): DUAL-RUN PILOT",
         "lines": ["• Side-by-side scoring + Four-Eyes desk pilot.", "• Burst stress verification at 10,000+ tx/s."],
         "border": COLOR_REVIEW, "bg": COLOR_REVIEW_BG},
        {"x": 67.8, "w": 30.8, "title": "STAGE III (WEEKS 6-8): LIVE STP",
         "lines": ["• 99.33% STP clearance at 0.45 ms latency.", "• Automated 28.4 s SAR + SHA-256 WORM seal."],
         "border": COLOR_SAFE, "bg": COLOR_SAFE_BG},
    ]

    for fc in footer_cards:
        ax.add_patch(patches.FancyBboxPatch(
            (fc["x"], 2.2), fc["w"], 12.0,
            boxstyle="round,pad=0.15,rounding_size=0.5",
            facecolor=fc["bg"], edgecolor=fc["border"], lw=1.0, zorder=2
        ))
        ax.text(fc["x"] + fc["w"] / 2, 11.8, fc["title"], ha="center", va="center",
                fontsize=7.4, fontweight="bold", color=COLOR_DARK, zorder=3)
        ax.text(fc["x"] + fc["w"] / 2, 8.0, fc["lines"][0], ha="center", va="center",
                fontsize=6.6, color="#334155", zorder=3)
        ax.text(fc["x"] + fc["w"] / 2, 4.6, fc["lines"][1], ha="center", va="center",
                fontsize=6.6, color="#334155", zorder=3)

    save_figure(fig, "fig_enterprise_deployment_lifecycle", pad_inches=0.05)
    save_figure(fig, "fig_26week_roadmap_gantt", pad_inches=0.05)
    plt.close(fig)


if __name__ == "__main__":
    generate()
