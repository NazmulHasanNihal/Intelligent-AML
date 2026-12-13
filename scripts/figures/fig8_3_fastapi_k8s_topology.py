"""
Figure 8.3: Enterprise Cloud-Native Deployment Topology and Kubernetes Orchestration
Upgraded for A4 Landscape fit (14.4 x 7.2 -> 2.00:1 aspect ratio) with wrapped card text
so ZERO strings spill past card borders and every pod/tier block is crisp in paper print.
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
    COLOR_REVIEW, COLOR_REVIEW_BG,
    COLOR_DARK, COLOR_BORDER
)


def generate():
    setup_plt(font_size=9.5, title_size=11.0, label_size=9.5)
    fig, (ax_top, ax_bot) = plt.subplots(2, 1, figsize=(14.4, 7.2), dpi=300)

    for ax in (ax_top, ax_bot):
        ax.axis("off")
        ax.set_xlim(0.0, 100.0)
        ax.set_ylim(0.0, 100.0)
        ax.add_patch(patches.Rectangle((0, 0), 100, 100, facecolor="#ffffff", edgecolor="none"))

    # =========================================================================
    # TOP PANEL (A): INGRESS GATEWAY & KUBERNETES COMPUTE MESH
    # =========================================================================
    ax_top.add_patch(patches.Rectangle((1.0, 86.5), 98.0, 12.5, facecolor=COLOR_DARK, edgecolor="none"))
    ax_top.text(2.4, 94.8, "(a) INGRESS GATEWAY & ELASTIC KUBERNETES COMPUTE MESH (HPA 4 TO 32 PODS)",
                ha="left", va="center", fontsize=10.6, fontweight="bold", color="#ffffff")
    ax_top.text(2.4, 89.6, "Mutual TLS 1.3 Ingress -> Envoy Rate Limiter -> HPA Pod Scaling -> Sub-0.45 ms GNN Pass",
                ha="left", va="center", fontsize=8.4, color="#cbd5e1")
    ax_top.add_patch(patches.Rectangle((75.5, 88.2), 22.0, 9.0, facecolor=COLOR_SAFE, edgecolor="none"))
    ax_top.text(86.5, 92.7, "BURST SLA: 31,250 TX/S", ha="center", va="center", fontsize=8.6, fontweight="bold", color="#ffffff")

    # Ingress Block
    ax_top.add_patch(patches.Rectangle((1.0, 3.0), 25.0, 81.0, facecolor="#f8fafc", edgecolor=COLOR_INGEST, lw=1.4))
    ax_top.add_patch(patches.Rectangle((1.0, 75.5), 25.0, 8.5, facecolor=COLOR_INGEST, edgecolor="none"))
    ax_top.text(13.5, 79.7, "SECURE INGRESS GATEWAY", ha="center", va="center", fontsize=8.8, fontweight="bold", color="#ffffff")

    ingress_items = [
        ("Core Banking Stream", "ISO 20022 pacs.008 & camt.053\nKafka / Redpanda Webhooks"),
        ("Envoy Edge Proxy", "Mutual TLS 1.3 Termination\nToken-Bucket Rate Limiter"),
        ("Zero-Trust Security", "OAuth2 / JWT Authentication\nSHA-256 PII Pseudonymization")
    ]
    for idx, (title, sub) in enumerate(ingress_items):
        iy = 63.2 - idx * 23.0
        ax_top.add_patch(patches.Rectangle((2.2, iy - 10.0), 22.6, 20.0, facecolor=COLOR_INGEST_BG, edgecolor=COLOR_INGEST, lw=1.1))
        ax_top.text(13.5, iy + 5.0, title, ha="center", va="center", fontsize=8.4, fontweight="bold", color=COLOR_DARK)
        ax_top.text(13.5, iy - 3.4, sub, ha="center", va="center", fontsize=7.5, color="#334155", linespacing=1.22)

    # Ingress -> K8s Connector
    ax_top.annotate("", xy=(30.0, 44.0), xytext=(26.0, 44.0),
                    arrowprops=dict(arrowstyle="-|>", lw=2.4, color=COLOR_DARK, mutation_scale=13))
    ax_top.text(28.0, 50.5, "mTLS\nStream", ha="center", va="center", fontsize=7.4, fontweight="bold", color=COLOR_DARK)

    # Kubernetes Mesh Block
    ax_top.add_patch(patches.Rectangle((30.0, 3.0), 69.0, 81.0, facecolor="#f0fdf4", edgecolor=COLOR_SAFE, lw=1.4))
    ax_top.add_patch(patches.Rectangle((30.0, 75.5), 69.0, 8.5, facecolor=COLOR_SAFE, edgecolor="none"))
    ax_top.text(64.5, 79.7, "KUBERNETES PRODUCTION COMPUTE MESH (ELASTIC AUTOSCALER)",
                ha="center", va="center", fontsize=9.0, fontweight="bold", color="#ffffff")

    ax_top.add_patch(patches.Rectangle((31.8, 60.5), 65.4, 12.2, facecolor="#ffffff", edgecolor=COLOR_SAFE, lw=1.2))
    ax_top.text(64.5, 68.2, "Horizontal Pod Autoscaler (HPA Controller: Elastic 4 to 32 Replicas)",
                ha="center", va="center", fontsize=8.8, fontweight="bold", color=COLOR_SAFE)
    ax_top.text(64.5, 63.5, "Autoscaling Trigger: Scales Out when CPU > 70% or P99 Queue Latency > 2.5 ms",
                ha="center", va="center", fontsize=7.8, color="#334155")

    pod_w = 31.2
    pod_h = 52.0
    for pi, pname in enumerate(["FastAPI Worker Pod 1 (Primary)", "FastAPI Worker Pod N (Scaled)"]):
        px = 32.0 + pi * 33.8
        ax_top.add_patch(patches.Rectangle((px, 5.5), pod_w, pod_h, facecolor="#ffffff", edgecolor=COLOR_GNN, lw=1.3))
        ax_top.add_patch(patches.Rectangle((px, 5.5 + pod_h - 7.5), pod_w, 7.5, facecolor=COLOR_GNN, edgecolor="none"))
        ax_top.text(px + pod_w / 2, 5.5 + pod_h - 3.75, pname, ha="center", va="center",
                    fontsize=8.2, fontweight="bold", color="#ffffff")

        pod_mods = [
            ("TorchScript Inference Core", "CPU-Native LibTorch GNN (0.12 ms)", COLOR_GNN_BG, COLOR_GNN),
            ("In-Memory Graph Buffer", "DuckDB Arrow 2-Hop (<0.18 ms)", COLOR_INGEST_BG, COLOR_INGEST),
            ("Conformal CRC Arbiter", "Guaranteed >= 99.0% Coverage", COLOR_SAFE_BG, COLOR_SAFE)
        ]
        for mi, (mtitle, msub, mbg, mec) in enumerate(pod_mods):
            my = 36.2 - mi * 14.5
            ax_top.add_patch(patches.Rectangle((px + 1.4, my), pod_w - 2.8, 12.4, facecolor=mbg, edgecolor=mec, lw=1.0))
            ax_top.text(px + pod_w / 2, my + 8.1, mtitle, ha="center", va="center", fontsize=8.2, fontweight="bold", color=COLOR_DARK)
            ax_top.text(px + pod_w / 2, my + 3.4, msub, ha="center", va="center", fontsize=7.4, color="#334155")

    # =========================================================================
    # BOTTOM PANEL (B): DISTRIBUTED STATE STORAGE & WORM VAULT
    # =========================================================================
    ax_bot.add_patch(patches.Rectangle((1.0, 86.5), 98.0, 12.5, facecolor=COLOR_DARK, edgecolor="none"))
    ax_bot.text(2.4, 94.8, "(b) DISTRIBUTED STATE STORE, ZERO-COPY CACHE & WORM COMPLIANCE VAULT",
                ha="left", va="center", fontsize=10.6, fontweight="bold", color="#ffffff")
    ax_bot.text(2.4, 89.6, "Tier 1: DuckDB Graph Cache -> Tier 2: TimescaleDB State Ledger -> Tier 3: SHA-256 WORM Vault",
                ha="left", va="center", fontsize=8.4, color="#cbd5e1")
    ax_bot.add_patch(patches.Rectangle((75.5, 88.2), 22.0, 9.0, facecolor="#0284c7", edgecolor="none"))
    ax_bot.text(86.5, 92.7, "7-YEAR STATUTORY HOLD", ha="center", va="center", fontsize=8.4, fontweight="bold", color="#ffffff")

    tiers = [
        {
            "x": 1.0, "w": 31.2,
            "title": "TIER 1: IN-MEMORY CACHE",
            "tech": "DuckDB & Apache Arrow Engine",
            "fc": COLOR_INGEST_BG, "ec": COLOR_INGEST,
            "items": [
                ("Zero-Copy Memory", "Shared Arrow pointers (0 heap copies)"),
                ("2-Hop Subgraph", "Sub-0.18 ms causal ego-graph scan"),
                ("50k Node LRU Cache", "~250 MB RAM | 88.4% fast-path hits")
            ]
        },
        {
            "x": 34.4, "w": 31.2,
            "title": "TIER 2: STATE STORE",
            "tech": "PostgreSQL & TimescaleDB",
            "fc": COLOR_REVIEW_BG, "ec": COLOR_REVIEW,
            "items": [
                ("Customer KYC Master", "Entity identity & statutory risk tier"),
                ("Case Audit Records", "Dual 4-eyes signoff & RFI log"),
                ("Partitioned Ledger", "Time-indexed SQLCipher tables")
            ]
        },
        {
            "x": 67.8, "w": 31.2,
            "title": "TIER 3: WORM VAULT",
            "tech": "AWS S3 Object Lock + HSM",
            "fc": COLOR_SAFE_BG, "ec": COLOR_SAFE,
            "items": [
                ("FRE Rule 902(11)", "Self-authenticating court evidence"),
                ("SHA-256 Merkle Root", "Immutable leaf digest per filing"),
                ("Write-Once Hold", "7-year non-erasable compliance lock")
            ]
        }
    ]

    for t in tiers:
        tx, tw = t["x"], t["w"]
        ax_bot.add_patch(patches.Rectangle((tx, 3.0), tw, 81.0, facecolor=t["fc"], edgecolor=t["ec"], lw=1.4))
        ax_bot.add_patch(patches.Rectangle((tx, 75.5), tw, 8.5, facecolor=t["ec"], edgecolor="none"))
        ax_bot.text(tx + tw / 2, 79.7, t["title"], ha="center", va="center", fontsize=8.6, fontweight="bold", color="#ffffff")

        ax_bot.add_patch(patches.Rectangle((tx + 1.4, 66.2), tw - 2.8, 7.2, facecolor="#ffffff", edgecolor=t["ec"], lw=1.0))
        ax_bot.text(tx + tw / 2, 69.8, t["tech"], ha="center", va="center", fontsize=8.2, fontweight="bold", color=t["ec"])

        for ii, (ititle, isub) in enumerate(t["items"]):
            iy = 53.0 - ii * 19.5
            ax_bot.add_patch(patches.Rectangle((tx + 1.4, iy - 9.0), tw - 2.8, 17.5, facecolor="#ffffff", edgecolor=COLOR_BORDER, lw=0.9))
            ax_bot.text(tx + 2.8, iy + 3.8, ititle, ha="left", va="center", fontsize=8.2, fontweight="bold", color=COLOR_DARK)
            ax_bot.text(tx + 2.8, iy - 3.2, isub, ha="left", va="center", fontsize=7.4, color="#334155")

    ax_bot.annotate("", xy=(34.2, 44.0), xytext=(32.4, 44.0),
                    arrowprops=dict(arrowstyle="-|>", lw=2.2, color=COLOR_DARK, mutation_scale=12))
    ax_bot.annotate("", xy=(67.6, 44.0), xytext=(65.8, 44.0),
                    arrowprops=dict(arrowstyle="-|>", lw=2.2, color=COLOR_DARK, mutation_scale=12))

    plt.subplots_adjust(left=0.01, right=0.99, top=0.98, bottom=0.02, hspace=0.10)
    save_figure(fig, "fig8_1_fastapi_k8s_topology", pad_inches=0.05)
    save_figure(fig, "fig23_fastapi_k8s_topology", pad_inches=0.05)
    plt.close(fig)


if __name__ == "__main__":
    generate()
