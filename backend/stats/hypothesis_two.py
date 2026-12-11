"""Lecture 7: Two-Sample Hypothesis Testing (Welch Independent & Paired t-tests) with Excel ToolPak parity."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
from scipy import stats

from ..formatting import excel_round_int


def _t_curve(df: int, t_stat: float, crit_val: float, tail: str) -> dict[str, Any]:
    rv = stats.t(df=df)
    bound = min(8.0, max(4.2, abs(t_stat) + 0.8, abs(crit_val) + 0.8))
    xs = np.linspace(-bound, bound, 160)
    return {
        "dist": "t",
        "df": df,
        "stat_obs": t_stat,
        "crit_val": crit_val,
        "tail": tail,
        "points": [{"x": float(x), "y": float(rv.pdf(float(x)))} for x in xs],
    }


def welch_two_sample_ttest(
    values1: list[float] | None = None,
    values2: list[float] | None = None,
    name1: str = "Variable 1",
    name2: str = "Variable 2",
    mean1: float | None = None,
    var1: float | None = None,
    std1: float | None = None,
    n1: int | None = None,
    mean2: float | None = None,
    var2: float | None = None,
    std2: float | None = None,
    n2: int | None = None,
    d0: float = 0.0,
    alpha: float = 0.05,
    tail: str = "two",
) -> dict[str, Any]:
    """
    Welch independent two-sample t-test matching Excel's
    't-Test: Two-Sample Assuming Unequal Variances' to 9+ decimal places.
    CRITICAL: Excel rounds Welch-Satterthwaite df to nearest integer (`ROUND_HALF_UP`)
    before computing P(T<=t) and t Critical!
    """
    if not (0.0 < alpha < 1.0):
        raise ValueError("Alpha must be between 0 and 1.")

    if values1 is not None and values2 is not None and len(values1) > 0 and len(values2) > 0:
        if len(values1) < 2 or len(values2) < 2:
            raise ValueError("Both groups must have at least 2 observations.")
        a1 = np.asarray(values1, dtype=float)
        a2 = np.asarray(values2, dtype=float)
        m1, m2 = float(np.mean(a1)), float(np.mean(a2))
        v1, v2 = float(np.var(a1, ddof=1)), float(np.var(a2, ddof=1))
        s1, s2 = math.sqrt(v1), math.sqrt(v2)
        c1, c2 = len(a1), len(a2)
    else:
        if (
            mean1 is None
            or mean2 is None
            or n1 is None
            or n2 is None
            or (var1 is None and std1 is None)
            or (var2 is None and std2 is None)
        ):
            raise ValueError("Provide raw arrays OR summary statistics (mean, var/std, n) for both groups.")
        c1, c2 = int(n1), int(n2)
        if c1 < 2 or c2 < 2:
            raise ValueError("Both groups must have n >= 2.")
        m1, m2 = float(mean1), float(mean2)
        v1 = float(var1) if var1 is not None else float(std1) ** 2
        v2 = float(var2) if var2 is not None else float(std2) ** 2
        s1, s2 = math.sqrt(v1), math.sqrt(v2)

    se1_sq = v1 / c1
    se2_sq = v2 / c2
    se_diff = math.sqrt(se1_sq + se2_sq)
    if se_diff <= 0:
        raise ValueError("Pooled Welch standard error is 0 (both groups have zero variance).")

    t_stat = ((m1 - m2) - d0) / se_diff
    denom = (se1_sq**2) / (c1 - 1) + (se2_sq**2) / (c2 - 1)
    df_exact = ((se1_sq + se2_sq) ** 2) / denom
    df_excel = max(1, excel_round_int(df_exact))

    rv_excel = stats.t(df=df_excel)
    p_one_tail = float(rv_excel.sf(abs(t_stat)))
    p_two_tail = float(2.0 * p_one_tail)
    p_right = float(rv_excel.sf(t_stat))
    p_left = float(rv_excel.cdf(t_stat))
    t_crit_one_tail = float(rv_excel.ppf(1.0 - alpha))
    t_crit_two_tail = float(rv_excel.ppf(1.0 - alpha / 2.0))

    # Unrounded df reference for transparency
    p_two_tail_exact_df = float(2.0 * stats.t.sf(abs(t_stat), df=df_exact))

    if tail == "two":
        p_active = p_two_tail
        crit_active = t_crit_two_tail
    elif tail == "right":
        p_active = p_right
        crit_active = t_crit_one_tail
    elif tail == "left":
        p_active = p_left
        crit_active = -t_crit_one_tail
    else:
        raise ValueError("tail must be 'two', 'right', or 'left'.")

    decision = "reject" if p_active <= alpha else "fail_to_reject"
    error_risk = (
        f"Type I error (rejecting H₀ when true; max probability = α = {alpha})"
        if decision == "reject"
        else "Type II error (failing to detect a true difference when H₀ is false)"
    )

    multi_alpha = [
        {
            "alpha": a_lvl,
            "confidence_percent": (1.0 - a_lvl) * 100.0,
            "t_crit_two_tail": float(rv_excel.ppf(1.0 - a_lvl / 2.0)),
            "decision": "reject" if p_two_tail <= a_lvl else "fail_to_reject",
        }
        for a_lvl in (0.10, 0.05, 0.01)
    ]

    mean_diff = m1 - m2
    pct_diff_vs_2 = ((mean_diff / m2) * 100.0) if abs(m2) > 1e-12 else None
    pct_diff_vs_1 = (((m2 - m1) / m1) * 100.0) if abs(m1) > 1e-12 else None

    return {
        "test_name": "t-Test: Two-Sample Assuming Unequal Variances",
        "name1": name1,
        "name2": name2,
        "mean1": m1,
        "mean2": m2,
        "variance1": v1,
        "variance2": v2,
        "std1": s1,
        "std2": s2,
        "n1": c1,
        "n2": c2,
        "d0": d0,
        "alpha": alpha,
        "tail": tail,
        "mean_diff": mean_diff,
        "se_diff": se_diff,
        "pct_diff_vs_2": pct_diff_vs_2,
        "pct_diff_vs_1": pct_diff_vs_1,
        "df": df_excel,
        "df_exact": df_exact,
        "t_stat": t_stat,
        "p_one_tail": p_one_tail,
        "t_crit_one_tail": t_crit_one_tail,
        "p_two_tail": p_two_tail,
        "t_crit_two_tail": t_crit_two_tail,
        "p_two_tail_exact_df": p_two_tail_exact_df,
        "p_active": p_active,
        "crit_active": crit_active,
        "decision": decision,
        "error_risk": error_risk,
        "multi_alpha": multi_alpha,
        "curve": _t_curve(df_excel, t_stat, crit_active, tail),
    }


def paired_two_sample_ttest(
    values1: list[float] | None = None,
    values2: list[float] | None = None,
    name1: str = "Variable 1",
    name2: str = "Variable 2",
    summary_mean_d: float | None = None,
    summary_sd_d: float | None = None,
    summary_n: int | None = None,
    d0: float = 0.0,
    alpha: float = 0.05,
    tail: str = "two",
) -> dict[str, Any]:
    """
    Paired two-sample t-test matching Excel's 't-Test: Paired Two Sample for Means'
    PLUS paired difference summary (D_i, D_bar, s_D, direction counts) that Excel omits.
    """
    if not (0.0 < alpha < 1.0):
        raise ValueError("Alpha must be between 0 and 1.")

    if values1 is not None and values2 is not None and len(values1) > 0 and len(values2) > 0:
        if len(values1) != len(values2):
            raise ValueError(f"Paired test requires equal lengths ({len(values1)} vs {len(values2)}).")
        if len(values1) < 2:
            raise ValueError("At least 2 pairs are required.")
        a1 = np.asarray(values1, dtype=float)
        a2 = np.asarray(values2, dtype=float)
        diffs = a1 - a2
        n = len(a1)
        m1, m2 = float(np.mean(a1)), float(np.mean(a2))
        v1, v2 = float(np.var(a1, ddof=1)), float(np.var(a2, ddof=1))
        s1, s2 = math.sqrt(v1), math.sqrt(v2)
        mean_d = float(np.mean(diffs))
        var_d = float(np.var(diffs, ddof=1))
        sd_d = math.sqrt(var_d)
        pearson_r = float(np.corrcoef(a1, a2)[0, 1]) if (s1 > 0 and s2 > 0) else None
        n_pos = int(np.sum(diffs > 1e-12))
        n_neg = int(np.sum(diffs < -1e-12))
        n_zero = int(n - n_pos - n_neg)
        diffs_list = [float(d) for d in diffs]
    else:
        if summary_mean_d is None or summary_sd_d is None or summary_n is None:
            raise ValueError("Provide paired raw arrays OR summary stats (mean_d, sd_d, n).")
        n = int(summary_n)
        if n < 2:
            raise ValueError("Number of pairs n must be >= 2.")
        mean_d = float(summary_mean_d)
        sd_d = float(summary_sd_d)
        var_d = sd_d**2
        m1 = m2 = v1 = v2 = s1 = s2 = pearson_r = None
        n_pos = n_neg = n_zero = None
        diffs_list = None

    se_d = sd_d / math.sqrt(n)
    if se_d <= 0:
        raise ValueError("Standard error of differences is 0 (all differences are identical).")

    df = n - 1
    t_stat = (mean_d - d0) / se_d
    rv = stats.t(df=df)
    p_one_tail = float(rv.sf(abs(t_stat)))
    p_two_tail = float(2.0 * p_one_tail)
    p_right = float(rv.sf(t_stat))
    p_left = float(rv.cdf(t_stat))
    t_crit_one_tail = float(rv.ppf(1.0 - alpha))
    t_crit_two_tail = float(rv.ppf(1.0 - alpha / 2.0))

    if tail == "two":
        p_active = p_two_tail
        crit_active = t_crit_two_tail
    elif tail == "right":
        p_active = p_right
        crit_active = t_crit_one_tail
    elif tail == "left":
        p_active = p_left
        crit_active = -t_crit_one_tail
    else:
        raise ValueError("tail must be 'two', 'right', or 'left'.")

    decision = "reject" if p_active <= alpha else "fail_to_reject"
    error_risk = (
        f"Type I error (rejecting H₀ when true; max probability = α = {alpha})"
        if decision == "reject"
        else "Type II error (failing to detect a true paired difference when H₀ is false)"
    )
    multi_alpha = [
        {
            "alpha": a_lvl,
            "confidence_percent": (1.0 - a_lvl) * 100.0,
            "t_crit_two_tail": float(rv.ppf(1.0 - a_lvl / 2.0)),
            "decision": "reject" if p_two_tail <= a_lvl else "fail_to_reject",
        }
        for a_lvl in (0.10, 0.05, 0.01)
    ]

    return {
        "test_name": "t-Test: Paired Two Sample for Means",
        "name1": name1,
        "name2": name2,
        "mean1": m1,
        "mean2": m2,
        "variance1": v1,
        "variance2": v2,
        "std1": s1,
        "std2": s2,
        "n": n,
        "pearson_correlation": pearson_r,
        "d0": d0,
        "alpha": alpha,
        "tail": tail,
        "df": df,
        "mean_d": mean_d,
        "var_d": var_d,
        "sd_d": sd_d,
        "se_d": se_d,
        "differences": diffs_list,
        "n_positive_diff": n_pos,
        "n_negative_diff": n_neg,
        "n_zero_diff": n_zero,
        "t_stat": t_stat,
        "p_one_tail": p_one_tail,
        "t_crit_one_tail": t_crit_one_tail,
        "p_two_tail": p_two_tail,
        "t_crit_two_tail": t_crit_two_tail,
        "p_active": p_active,
        "crit_active": crit_active,
        "decision": decision,
        "error_risk": error_risk,
        "multi_alpha": multi_alpha,
        "curve": _t_curve(df, t_stat, crit_active, tail),
    }
