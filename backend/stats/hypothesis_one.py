"""Lecture 6: One-Sample Hypothesis Testing (t-test & z-test) and Confidence Intervals."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
from scipy import stats

from .descriptive import analyze_single_dataset


def _distribution_curve(dist_type: str, df: int | None, stat_obs: float, crit_val: float, tail: str) -> dict[str, Any]:
    rv = stats.t(df=df) if dist_type == "t" and df is not None else stats.norm(0, 1)
    bound = max(4.2, abs(stat_obs) + 0.8, crit_val + 0.8)
    bound = min(bound, 8.0)
    xs = np.linspace(-bound, bound, 160)
    points = [{"x": float(x), "y": float(rv.pdf(float(x)))} for x in xs]
    return {
        "dist": dist_type,
        "df": df,
        "stat_obs": stat_obs,
        "crit_val": crit_val,
        "tail": tail,
        "points": points,
    }


def analyze_one_sample(
    values: list[float] | None = None,
    summary_mean: float | None = None,
    summary_std: float | None = None,
    summary_var: float | None = None,
    summary_n: int | None = None,
    mu0: float | None = None,
    alpha: float = 0.05,
    tail: str = "two",
    test_type: str = "t",
    confidence_level: float | None = None,
) -> dict[str, Any]:
    """
    Native One-Sample t-test / z-test and multi-level Confidence Intervals.
    Works from raw data OR summary statistics (mean, std/var, n).
    """
    if not (0.0 < alpha < 1.0):
        raise ValueError("Significance level α must be between 0 and 1.")

    desc = None
    if values is not None and len(values) > 0:
        if len(values) < 2:
            raise ValueError("At least 2 observations are required.")
        desc = analyze_single_dataset("Sample", values, confidence_level=1.0 - alpha)
        n = desc["count"]
        mean = desc["mean"]
        std = desc["sample_std"]
        var = desc["sample_variance"]
        se = desc["standard_error"]
    else:
        if summary_mean is None or summary_n is None or (summary_std is None and summary_var is None):
            raise ValueError("Provide raw data OR summary statistics (mean, std/variance, and n).")
        if summary_n < 2:
            raise ValueError("Sample size n must be >= 2.")
        n = int(summary_n)
        mean = float(summary_mean)
        if summary_std is not None:
            std = float(summary_std)
            var = std**2
        else:
            var = float(summary_var)
            if var < 0:
                raise ValueError("Variance cannot be negative.")
            std = math.sqrt(var)
        se = std / math.sqrt(n)

    if se <= 0:
        raise ValueError("Standard error is 0 (all sample values are identical).")

    df = n - 1
    use_z = test_type.lower() == "z"
    cl_active = confidence_level if confidence_level is not None else (1.0 - alpha)

    # Confidence intervals for 90%, 95%, 99%, plus active CL
    def build_ci(cl: float) -> dict[str, Any]:
        a_cl = 1.0 - cl
        crit = float(stats.norm.ppf(1.0 - a_cl / 2.0)) if use_z else float(stats.t.ppf(1.0 - a_cl / 2.0, df=df))
        margin = crit * se
        lower = mean - margin
        upper = mean + margin
        contains_mu0 = (lower <= mu0 <= upper) if mu0 is not None else None
        return {
            "confidence_level": cl,
            "confidence_percent": cl * 100.0,
            "alpha": a_cl,
            "crit": crit,
            "margin": margin,
            "lower": lower,
            "upper": upper,
            "width": upper - lower,
            "contains_mu0": contains_mu0,
        }

    ci_active = build_ci(cl_active)
    ci_table = [build_ci(cl) for cl in (0.90, 0.95, 0.99)]

    test_result = None
    curve = None
    if mu0 is not None:
        stat_obs = (mean - mu0) / se
        rv = stats.norm(0, 1) if use_z else stats.t(df=df)
        p_one_tail_abs = float(rv.sf(abs(stat_obs)))
        p_two_tail = float(2.0 * p_one_tail_abs)
        p_right = float(rv.sf(stat_obs))
        p_left = float(rv.cdf(stat_obs))

        crit_one_tail = float(rv.ppf(1.0 - alpha))
        crit_two_tail = float(rv.ppf(1.0 - alpha / 2.0))

        if tail == "two":
            p_active = p_two_tail
            crit_active = crit_two_tail
        elif tail == "right":
            p_active = p_right
            crit_active = crit_one_tail
        elif tail == "left":
            p_active = p_left
            crit_active = -crit_one_tail
        else:
            raise ValueError("tail must be 'two', 'right', or 'left'.")

        def decide(a_level: float) -> str:
            return "reject" if p_active <= a_level else "fail_to_reject"

        decision = decide(alpha)
        error_risk = (
            f"Type I error (falsely rejecting H₀ when true; max probability = α = {alpha})"
            if decision == "reject"
            else "Type II error (failing to detect a true difference when H₀ is false)"
        )

        # Multi-alpha table (for two-tailed comparison like Ex 2)
        multi_alpha = []
        for a_lvl in (0.10, 0.05, 0.01):
            c_two = float(rv.ppf(1.0 - a_lvl / 2.0))
            dec = "reject" if p_two_tail <= a_lvl else "fail_to_reject"
            multi_alpha.append(
                {
                    "alpha": a_lvl,
                    "confidence_percent": (1.0 - a_lvl) * 100.0,
                    "t_crit_two_tail": c_two,
                    "decision": dec,
                }
            )

        test_result = {
            "test_type": "z" if use_z else "t",
            "mu0": mu0,
            "tail": tail,
            "alpha": alpha,
            "df": None if use_z else df,
            "stat_obs": stat_obs,
            "p_one_tail": p_one_tail_abs,
            "p_two_tail": p_two_tail,
            "p_active": p_active,
            "crit_one_tail": crit_one_tail,
            "crit_two_tail": crit_two_tail,
            "crit_active": crit_active,
            "decision": decision,
            "error_risk": error_risk,
            "multi_alpha": multi_alpha,
        }
        curve = _distribution_curve("z" if use_z else "t", None if use_z else df, stat_obs, crit_active, tail)

    return {
        "n": n,
        "df": df,
        "mean": mean,
        "variance": var,
        "std": std,
        "standard_error": se,
        "descriptive": desc,
        "ci_active": ci_active,
        "ci_table": ci_table,
        "test": test_result,
        "curve": curve,
    }
