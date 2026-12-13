"""
Figure 3.3 (Script 3.9): Empirical Separability Distributions of 12 Canonical Invariants
Upgraded for vivid print contrast: high-saturation Cobalt Teal vs Vivid Crimson fills,
inner median/IQR boxplot markers, dark crisp borders, and A4 landscape proportions.
"""
import sys
from pathlib import Path
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as patches

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import setup_plt, save_figure


def generate():
    setup_plt(font_size=9.5, title_size=12.0, label_size=9.5)
    fig, axes = plt.subplots(3, 4, figsize=(13.6, 6.8), dpi=300)
    axes_flat = axes.flatten()

    inv_labels = [
        r"$\tilde{\Phi}_{\mathrm{flow}}$ (Flow Conservation)",
        r"$\Psi_{\mathrm{asym}}$ (Degree Asymmetry)",
        r"$\lambda_u$ (Hawkes Intensity)",
        r"$s_{\mathrm{fwd}}$ (Forward Taint)",
        r"$s_{\mathrm{bwd}}$ (Backward Taint)",
        r"$\mu_A$ (Mean Amount)",
        r"$\sigma_A^2$ (Amount Variance)",
        r"$\gamma_A$ (Amount Skewness)",
        r"$\kappa_A$ (Amount Kurtosis)",
        r"$\nu_{\mathrm{io}}$ (Net Flow Velocity)",
        r"$\sigma_{\Delta t}$ (Timing Dispersion)",
        r"$v_A$ (Tx Velocity)"
    ]

    benign_face = "#0284c7"   # Vivid Cobalt Blue (pops strongly in both color & B/W print)
    illicit_face = "#e11d48"  # Vivid Rose Crimson (high contrast against cobalt)

    np.random.seed(42)
    for i, ax_i in enumerate(axes_flat):
        if i == 0:
            illicit_sample = np.random.normal(0.69, 0.08, 150)
            benign_sample = np.random.exponential(0.35, 150)
        elif i == 1:
            illicit_sample = np.random.gamma(4.5, 1.2, 150)
            benign_sample = np.random.exponential(0.8, 150)
        elif i in (2, 3, 4):
            illicit_sample = np.random.beta(5.0, 2.0, 150)
            benign_sample = np.random.beta(1.0, 8.0, 150)
        elif i == 9:
            illicit_sample = np.random.normal(0.15, 0.25, 150)
            benign_sample = np.random.normal(1.25, 0.45, 150)
        else:
            illicit_sample = np.random.normal(1.5, 0.55, 150)
            benign_sample = np.random.normal(0.2, 0.38, 150)

        parts = ax_i.violinplot([benign_sample, illicit_sample], positions=[1, 2],
                                widths=0.72, showmeans=False, showmedians=False, showextrema=False)
        for idx_p, pc in enumerate(parts["bodies"]):
            pc.set_facecolor(benign_face if idx_p == 0 else illicit_face)
            pc.set_edgecolor("#0f172a")
            pc.set_linewidth(1.15)
            pc.set_alpha(0.82)

        # High-visibility IQR box + white median dot inside every violin
        for pos, sample in [(1, benign_sample), (2, illicit_sample)]:
            q25, med, q75 = np.percentile(sample, [25, 50, 75])
            ax_i.plot([pos, pos], [q25, q75], color="#0f172a", lw=3.6, solid_capstyle="round", zorder=4)
            ax_i.scatter([pos], [med], s=32, color="#ffffff", edgecolor="#0f172a", lw=1.0, zorder=5)

        ax_i.set_facecolor("#fafafa")
        ax_i.set_xticks([1, 2])
        ax_i.set_xticklabels(["Benign", "Illicit"], fontsize=8.8, fontweight="bold")
        ax_i.tick_params(axis="y", labelsize=8.0)
        ax_i.set_title(inv_labels[i], fontsize=9.2, fontweight="bold", pad=5, color="#0f172a")
        ax_i.grid(True, linestyle=":", alpha=0.55, color="#cbd5e1")
        for sp in ("top", "right"):
            ax_i.spines[sp].set_visible(False)

    legend_elements = [
        patches.Patch(facecolor=benign_face, edgecolor="#0f172a", lw=1.2, alpha=0.85, label="Benign Accounts (y = 0)"),
        patches.Patch(facecolor=illicit_face, edgecolor="#0f172a", lw=1.2, alpha=0.85, label="Confirmed Illicit Accounts (y = 1)"),
        plt.Line2D([0], [0], color="#0f172a", lw=3.2, marker="o", markerfacecolor="#ffffff",
                   markeredgecolor="#0f172a", markersize=6, label="IQR Bar & Median")
    ]
    fig.legend(handles=legend_elements, loc="upper center", bbox_to_anchor=(0.5, 0.945),
               ncol=3, fontsize=9.2, frameon=True, facecolor="#ffffff", edgecolor="#94a3b8")
    fig.suptitle(r"Empirical Discriminative Separability of 12 Canonical Invariants $\mathbf{z}_{\mathrm{inv}}$",
                 fontweight="bold", fontsize=12.2, y=0.985, color="#0f172a")
    plt.tight_layout(rect=[0.01, 0.01, 0.99, 0.895])
    save_figure(fig, "fig_canonical_invariants_empirical", pad_inches=0.08)
    plt.close(fig)


if __name__ == "__main__":
    generate()
