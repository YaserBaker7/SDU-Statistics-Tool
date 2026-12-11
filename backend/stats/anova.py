"""Lecture 8: One-Way ANOVA, Family-Wise Error Rate & Bonferroni Post-Hoc Pairwise Welch t-Tests."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
from scipy import stats

from .hypothesis_two import welch_two_sample_ttest


def compute_fwer(k: int, alpha: float = 0.05) -> dict[str, Any]:
    """Compute pairwise comparison count m, FWER, and Bonferroni-adjusted alpha."""
    if k < 2:
        raise ValueError("Number of groups k must be >= 2.")
    if not (0.0 < alpha < 1.0):
        raise ValueError("Alpha must be between 0 and 1.")
    m = k * (k - 1) // 2
    fwer = 1.0 - (1.0 - alpha) ** m
    alpha_adj = alpha / m
    return {
        "k": k,
        "alpha": alpha,
        "m": m,
        "fwer": fwer,
        "fwer_percent": fwer * 100.0,
        "alpha_adjusted": alpha_adj,
    }


def analyze_one_way_anova(
    groups: list[dict[str, Any]],
    alpha: float = 0.05,
) -> dict[str, Any]:
    """
    Exact Excel 'Anova: Single Factor' + automatic Bonferroni pairwise Welch t-tests
    using Excel's nearest-integer rounded Welch df!
    """
    if len(groups) < 2:
        raise ValueError("Provide at least 2 groups (One-Way ANOVA is typically used for k >= 3).")
    if not (0.0 < alpha < 1.0):
        raise ValueError("Alpha must be between 0 and 1.")

    clean_groups = []
    for idx, g in enumerate(groups):
        vals = [float(v) for v in g["values"]]
        if len(vals) < 2:
            raise ValueError(f"Group '{g.get('name', idx + 1)}' needs at least 2 observations.")
        clean_groups.append(
            {
                "name": str(g.get("name") or f"Group {idx + 1}"),
                "values": np.asarray(vals, dtype=float),
            }
        )

    k = len(clean_groups)
    all_vals = np.concatenate([g["values"] for g in clean_groups])
    n_total = len(all_vals)
    grand_mean = float(np.mean(all_vals))

    summary_rows = []
    ss_between = 0.0
    ss_within = 0.0
    for g in clean_groups:
        arr = g["values"]
        cnt = len(arr)
        sm = float(np.sum(arr))
        avg = float(np.mean(arr))
        var_s = float(np.var(arr, ddof=1))
        sd_s = math.sqrt(var_s)
        ss_between += cnt * ((avg - grand_mean) ** 2)
        ss_within += (cnt - 1) * var_s
        summary_rows.append(
            {
                "group": g["name"],
                "count": cnt,
                "sum": sm,
                "average": avg,
                "variance": var_s,
                "std": sd_s,
            }
        )

    ss_total = ss_between + ss_within
    df_between = k - 1
    df_within = n_total - k
    df_total = n_total - 1

    ms_between = ss_between / df_between
    ms_within = ss_within / df_within
    if ms_within <= 0:
        raise ValueError("Within-groups mean square (MS_W) is 0; all groups have zero variance.")

    f_stat = ms_between / ms_within
    p_value = float(stats.f.sf(f_stat, df_between, df_within))
    f_crit = float(stats.f.ppf(1.0 - alpha, df_between, df_within))

    anova_significant = p_value <= alpha
    decision = "reject" if anova_significant else "fail_to_reject"
    error_risk = (
        f"Type I error (rejecting H₀ when true; max probability = α = {alpha})"
        if anova_significant
        else "Type II error (failing to detect a true difference among means)"
    )

    fwer_info = compute_fwer(k, alpha)
    m = fwer_info["m"]
    alpha_adj = fwer_info["alpha_adjusted"]

    # Always compute all m pairwise Welch t-tests (matching Excel ToolPak)
    pairwise = []
    for i in range(k):
        for j in range(i + 1, k):
            g1 = clean_groups[i]
            g2 = clean_groups[j]
            res = welch_two_sample_ttest(
                values1=g1["values"].tolist(),
                values2=g2["values"].tolist(),
                name1=g1["name"],
                name2=g2["name"],
                alpha=alpha,
                tail="two",
            )
            p2 = res["p_two_tail"]
            sig_bonf = p2 <= alpha_adj
            if sig_bonf:
                direction = (
                    f"{g1['name']} ({res['mean1']:.3f}) > {g2['name']} ({res['mean2']:.3f})"
                    if res["mean1"] > res["mean2"]
                    else f"{g2['name']} ({res['mean2']:.3f}) > {g1['name']} ({res['mean1']:.3f})"
                )
            else:
                direction = "No significant difference"

            pairwise.append(
                {
                    "group1": g1["name"],
                    "group2": g2["name"],
                    "mean1": res["mean1"],
                    "mean2": res["mean2"],
                    "mean_diff": res["mean_diff"],
                    "df": res["df"],
                    "df_exact": res["df_exact"],
                    "t_stat": res["t_stat"],
                    "p_one_tail": res["p_one_tail"],
                    "t_crit_one_tail": res["t_crit_one_tail"],
                    "p_two_tail": p2,
                    "t_crit_two_tail": res["t_crit_two_tail"],
                    "p_two_tail_exact_df": res["p_two_tail_exact_df"],
                    "p_bonferroni_adjusted": min(1.0, p2 * m),
                    "alpha_adjusted": alpha_adj,
                    "significant_bonferroni": sig_bonf,
                    "direction": direction,
                }
            )

    # F-distribution curve for plotting
    x_max = max(f_stat + 1.0, f_crit + 1.5, 5.0)
    x_max = min(x_max, 20.0)
    xs = np.linspace(0.01, x_max, 140)
    f_curve = {
        "df1": df_between,
        "df2": df_within,
        "f_stat": f_stat,
        "f_crit": f_crit,
        "points": [{"x": float(x), "y": float(stats.f.pdf(float(x), df_between, df_within))} for x in xs],
    }

    return {
        "k": k,
        "n_total": n_total,
        "grand_mean": grand_mean,
        "alpha": alpha,
        "summary": summary_rows,
        "anova_table": {
            "between": {
                "ss": ss_between,
                "df": df_between,
                "ms": ms_between,
                "f": f_stat,
                "p_value": p_value,
                "f_crit": f_crit,
            },
            "within": {
                "ss": ss_within,
                "df": df_within,
                "ms": ms_within,
            },
            "total": {
                "ss": ss_total,
                "df": df_total,
            },
        },
        "anova_significant": anova_significant,
        "decision": decision,
        "error_risk": error_risk,
        "fwer": fwer_info,
        "pairwise": pairwise,
        "f_curve": f_curve,
    }
