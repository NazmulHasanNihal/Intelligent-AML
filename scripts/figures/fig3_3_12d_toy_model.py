"""
Figure 3.2 (Script 3.3): 12-Dimensional Canonical Invariant Physical Toy-Model Schematic
Exported as TWO SEPARATE LARGE LANDSCAPE PAGES:
  - fig_12d_toy_part1: Panels (a) Hydrodynamic Mass-Flow Balance + (b) Hawkes Burst Arrival Dynamics
  - fig_12d_toy_part2: Panels (c) Bi-Directional Causal Taint Reachability + (d) Normalized Invariant Signature Comparison
"""
import sys
from pathlib import Path
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as patches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (
    setup_plt, save_figure,
    COLOR_INGEST, COLOR_SAFE, COLOR_RISK,
    COLOR_DARK, COLOR_BORDER
)


def _draw_panel_a(ax_a):
    ax_a.axis("off")
    ax_a.set_xlim(0, 1)
    ax_a.set_ylim(0, 1)
    ax_a.set_title("(a) Hydrodynamic Mass-Flow Balance (Kirchhoff Law)",
                   fontsize=11.5, fontweight="bold", color=COLOR_DARK, pad=10)

    ax_a.add_patch(patches.Rectangle((0.01, 0.01), 0.98, 0.98, facecolor="#ffffff", edgecolor=COLOR_BORDER, lw=1.2))

    # Inflow Tank
    ax_a.add_patch(patches.FancyBboxPatch((0.04, 0.44), 0.23, 0.36, boxstyle="round,pad=0.01,rounding_size=0.03",
                                          facecolor="#eff6ff", edgecolor=COLOR_INGEST, lw=1.6))
    ax_a.text(0.155, 0.68, "Inflow Tank", ha="center", va="center", fontsize=10.5, fontweight="bold", color=COLOR_INGEST)
    ax_a.text(0.155, 0.54, "Capital Ingress\n($50,000)", ha="center", va="center", fontsize=9.2, color="#1e40af")

    # Inflow Arrow
    ax_a.annotate("", xy=(0.375, 0.62), xytext=(0.275, 0.62),
                  arrowprops=dict(arrowstyle="-|>", lw=2.6, color=COLOR_INGEST, mutation_scale=15))

    # Central Conduit Pipe
    ax_a.add_patch(patches.FancyBboxPatch((0.375, 0.46), 0.25, 0.32, boxstyle="round,pad=0.01,rounding_size=0.03",
                                          facecolor="#f8fafc", edgecolor="#94a3b8", lw=1.4))
    ax_a.add_patch(patches.Circle((0.50, 0.62), 0.095, facecolor="#fee2e2", edgecolor=COLOR_RISK, lw=1.8))
    ax_a.text(0.50, 0.62, "Conduit\nMule", ha="center", va="center", fontsize=9.5, fontweight="bold", color=COLOR_RISK)

    # Outflow Arrow
    ax_a.annotate("", xy=(0.725, 0.62), xytext=(0.625, 0.62),
                  arrowprops=dict(arrowstyle="-|>", lw=2.6, color=COLOR_RISK, mutation_scale=15))

    # Outflow Destination
    ax_a.add_patch(patches.FancyBboxPatch((0.725, 0.44), 0.23, 0.36, boxstyle="round,pad=0.01,rounding_size=0.03",
                                          facecolor="#fef2f2", edgecolor=COLOR_RISK, lw=1.6))
    ax_a.text(0.84, 0.68, "Outflow Sink", ha="center", va="center", fontsize=10.5, fontweight="bold", color=COLOR_RISK)
    ax_a.text(0.84, 0.54, "Capital Egress\n(~ $49,800)", ha="center", va="center", fontsize=9.2, color="#991b1b")

    # Formula pill at top
    ax_a.text(0.50, 0.90, r"Flow Ratio  $\Phi_{\mathrm{flow}} = \frac{\min(\Sigma A_{\mathrm{in}}, \Sigma A_{\mathrm{out}})}{\max(\Sigma A_{\mathrm{in}}, \Sigma A_{\mathrm{out}}) + \epsilon} \approx 0.996$",
              ha="center", va="center", fontsize=9.4, fontweight="bold", color=COLOR_DARK,
              bbox=dict(boxstyle="round,pad=0.35", fc="#f1f5f9", ec="#94a3b8", lw=0.9))

    # Bottom Callout Box
    ax_a.add_patch(patches.Rectangle((0.04, 0.05), 0.92, 0.32, facecolor="#f8fafc", edgecolor=COLOR_BORDER, lw=1.1))
    ax_a.text(0.50, 0.30, "Physical Mass-Flow Disambiguation", ha="center", va="center", fontsize=10.0, fontweight="bold", color=COLOR_DARK)
    ax_a.text(0.50, 0.21, "• Laundering Conduit: Pass-Through (Outflow ~ Inflow, Retention < 0.5%)",
              ha="center", va="center", fontsize=7.9, fontweight="bold", color=COLOR_RISK)
    ax_a.text(0.50, 0.11, "• Benign Commercial Hub: High Retention (Payroll, Inventory > 90%)",
              ha="center", va="center", fontsize=7.9, fontweight="bold", color=COLOR_SAFE)


def _draw_panel_b(ax_b):
    ax_b.set_title("(b) Hawkes Burst Arrival Dynamics (Smurfing vs. Benign)",
                   fontsize=11.5, fontweight="bold", color=COLOR_DARK, pad=10)

    t_span = np.linspace(0, 24, 400)
    mu_base = 0.08
    smurf_times = [6.0, 6.3, 6.7, 7.1, 7.5, 7.9]
    intensity_smurf = np.full_like(t_span, mu_base)
    for st in smurf_times:
        mask = t_span >= st
        intensity_smurf[mask] += 1.4 * np.exp(-1.1 * (t_span[mask] - st))

    np.random.seed(42)
    poisson_times = np.sort(np.random.uniform(1, 23, 7))
    intensity_benign = np.full_like(t_span, mu_base)
    for pt in poisson_times:
        mask = t_span >= pt
        intensity_benign[mask] += 0.28 * np.exp(-1.5 * (t_span[mask] - pt))

    ax_b.plot(t_span, intensity_smurf, color=COLOR_RISK, lw=2.5, label="Coordinated Burst Cascade (Illicit)")
    ax_b.plot(t_span, intensity_benign, color="#475569", lw=1.8, linestyle="--", label="Benign Random Baseline (Poisson)")
    ax_b.vlines(smurf_times, 0, 0.45, color=COLOR_RISK, lw=1.5, alpha=0.8)

    # Clear callout cleanly above the peak with zero overlap against line/legend
    peak_idx = np.argmax(intensity_smurf)
    peak_t = t_span[peak_idx]
    peak_y = intensity_smurf[peak_idx]
    ax_b.annotate("High-Frequency Arrival Spike\n(Smurfing Cluster, λ = 74.2/hr)",
                  xy=(peak_t, peak_y), xytext=(11.2, 2.75),
                  arrowprops=dict(arrowstyle="-|>", color=COLOR_RISK, lw=1.6, connectionstyle="arc3,rad=-0.12"),
                  fontsize=9.2, fontweight="bold", color=COLOR_RISK,
                  bbox=dict(boxstyle="round,pad=0.35", fc="#fff1f2", ec=COLOR_RISK, lw=1.0))

    ax_b.set_xlabel("Observation Window (Hours)", fontsize=10.2, fontweight="bold")
    ax_b.set_ylabel("Hawkes Intensity λ(t)", fontsize=10.2, fontweight="bold")
    ax_b.set_xlim(0, 24)
    ax_b.set_ylim(0, 3.6)
    ax_b.tick_params(labelsize=9.0)
    ax_b.grid(True, linestyle=":", alpha=0.55)
    ax_b.legend(fontsize=9.0, loc="upper right", framealpha=0.95)


def _draw_panel_c(ax_c):
    ax_c.axis("off")
    ax_c.set_xlim(0, 1)
    ax_c.set_ylim(0, 1)
    ax_c.set_title("(c) Bi-Directional Causal Taint Reachability (Forward & Backward PPR)",
                   fontsize=11.5, fontweight="bold", color=COLOR_DARK, pad=10)
    ax_c.add_patch(patches.Rectangle((0.01, 0.01), 0.98, 0.98, facecolor="#ffffff", edgecolor=COLOR_BORDER, lw=1.2))

    ax_c.add_patch(patches.FancyBboxPatch((0.04, 0.38), 0.21, 0.32, boxstyle="round,pad=0.01,rounding_size=0.03",
                                          facecolor="#fee2e2", edgecolor=COLOR_RISK, lw=1.6))
    ax_c.text(0.145, 0.59, "Sanctioned\nSource", ha="center", va="center", fontsize=10.2, fontweight="bold", color=COLOR_RISK)
    ax_c.text(0.145, 0.45, "100% Forward\nTaint Origin", ha="center", va="center", fontsize=8.8, color="#991b1b")

    ax_c.add_patch(patches.FancyBboxPatch((0.39, 0.64), 0.22, 0.26, boxstyle="round,pad=0.01,rounding_size=0.03",
                                          facecolor="#eff6ff", edgecolor=COLOR_INGEST, lw=1.5))
    ax_c.text(0.50, 0.81, "Conduit Mule A", ha="center", va="center", fontsize=10.0, fontweight="bold", color=COLOR_INGEST)
    ax_c.text(0.50, 0.70, "Forward Taint Flow", ha="center", va="center", fontsize=8.8, color="#1e40af")

    ax_c.add_patch(patches.FancyBboxPatch((0.39, 0.17), 0.22, 0.26, boxstyle="round,pad=0.01,rounding_size=0.03",
                                          facecolor="#eff6ff", edgecolor=COLOR_INGEST, lw=1.5))
    ax_c.text(0.50, 0.34, "Conduit Mule B", ha="center", va="center", fontsize=10.0, fontweight="bold", color=COLOR_INGEST)
    ax_c.text(0.50, 0.23, "Forward Taint Flow", ha="center", va="center", fontsize=8.8, color="#1e40af")

    ax_c.add_patch(patches.FancyBboxPatch((0.75, 0.38), 0.21, 0.32, boxstyle="round,pad=0.01,rounding_size=0.03",
                                          facecolor="#fee2e2", edgecolor=COLOR_RISK, lw=1.6))
    ax_c.text(0.855, 0.59, "High-Risk\nCashout Sink", ha="center", va="center", fontsize=10.2, fontweight="bold", color=COLOR_RISK)
    ax_c.text(0.855, 0.45, "100% Backward\nTaint Target", ha="center", va="center", fontsize=8.8, color="#991b1b")

    ax_c.annotate("", xy=(0.385, 0.76), xytext=(0.255, 0.59), arrowprops=dict(arrowstyle="-|>", lw=2.2, color=COLOR_RISK, mutation_scale=13))
    ax_c.annotate("", xy=(0.385, 0.31), xytext=(0.255, 0.48), arrowprops=dict(arrowstyle="-|>", lw=2.2, color=COLOR_RISK, mutation_scale=13))
    ax_c.annotate("", xy=(0.745, 0.59), xytext=(0.615, 0.76), arrowprops=dict(arrowstyle="-|>", lw=2.2, color=COLOR_RISK, mutation_scale=13))
    ax_c.annotate("", xy=(0.745, 0.48), xytext=(0.615, 0.31), arrowprops=dict(arrowstyle="-|>", lw=2.2, color=COLOR_RISK, mutation_scale=13))

    ax_c.add_patch(patches.Rectangle((0.04, 0.04), 0.92, 0.09, facecolor="#f8fafc", edgecolor=COLOR_BORDER, lw=0.9))
    ax_c.text(0.50, 0.085, "Dual forward-backward PPR isolates multi-hop laundering loops.",
              ha="center", va="center", fontsize=8.4, fontweight="bold", color=COLOR_DARK)


def _draw_panel_d(ax_d):
    ax_d.set_title("(d) Normalized Invariant Signature Separation",
                   fontsize=11.5, fontweight="bold", color=COLOR_DARK, pad=10)

    metrics = [
        "Flow Conservation",
        "Arrival Velocity",
        "Forward Taint",
        "Backward Taint",
        "Time Variance",
        "Degree Asymmetry"
    ]
    illicit_vals = [0.95, 0.90, 0.85, 0.80, 0.88, 0.78]
    benign_vals = [0.15, 0.20, 0.10, 0.08, 0.25, 0.12]

    y_pos = np.arange(len(metrics))[::-1]
    bh = 0.36

    b1 = ax_d.barh(y_pos + bh / 2, illicit_vals, height=bh, color=COLOR_RISK, edgecolor=COLOR_DARK, lw=0.9, label="Illicit Syndicate Pattern")
    b2 = ax_d.barh(y_pos - bh / 2, benign_vals, height=bh, color=COLOR_INGEST, edgecolor=COLOR_DARK, lw=0.9, label="Benign Commercial Pattern")

    for bar in b1:
        w = bar.get_width()
        ax_d.text(w + 0.02, bar.get_y() + bar.get_height() / 2, f"{w:.2f}",
                  va="center", ha="left", fontsize=8.6, fontweight="bold", color=COLOR_RISK)
    for bar in b2:
        w = bar.get_width()
        ax_d.text(w + 0.02, bar.get_y() + bar.get_height() / 2, f"{w:.2f}",
                  va="center", ha="left", fontsize=8.6, fontweight="bold", color=COLOR_INGEST)

    ax_d.set_yticks(y_pos)
    ax_d.set_yticklabels(metrics, fontsize=9.5, fontweight="bold")
    ax_d.set_xlabel("Normalized Invariant Magnitude", fontsize=10.2, fontweight="bold")
    ax_d.set_xlim(0, 1.15)
    ax_d.tick_params(axis="x", labelsize=9.0)
    ax_d.grid(True, axis="x", linestyle=":", alpha=0.55)
    ax_d.legend(fontsize=9.0, loc="lower right", framealpha=0.95)


def generate():
    setup_plt(font_size=10.0, title_size=11.5, label_size=10.0)

    # Part 1: Panels (a) and (b)
    fig1, (ax_a, ax_b) = plt.subplots(1, 2, figsize=(13.6, 6.6), dpi=300)
    plt.subplots_adjust(wspace=0.18, left=0.02, right=0.98, top=0.90, bottom=0.10)
    _draw_panel_a(ax_a)
    _draw_panel_b(ax_b)
    save_figure(fig1, "fig_12d_toy_part1", pad_inches=0.08)
    plt.close(fig1)

    # Part 2: Panels (c) and (d)
    fig2, (ax_c, ax_d) = plt.subplots(1, 2, figsize=(13.6, 6.6), dpi=300)
    plt.subplots_adjust(wspace=0.30, left=0.02, right=0.98, top=0.90, bottom=0.10)
    _draw_panel_c(ax_c)
    _draw_panel_d(ax_d)
    save_figure(fig2, "fig_12d_toy_part2", pad_inches=0.08)
    plt.close(fig2)


if __name__ == "__main__":
    generate()
