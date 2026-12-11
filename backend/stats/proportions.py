"""Lectures 11 & 12: Hypothesis Tests & Confidence Intervals for One & Two Proportions (NOT in Excel ToolPak)."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
from scipy import stats


def _z_curve(z_obs: float, crit_val: float, tail: str) -> dict[str, Any]:
    rv = stats.norm(0, 1)
    bound = min(6.0, max(4.0, abs(z_obs) + 0.7, abs(crit_val) + 0.7))
    xs = np.linspace(-bound, bound, 160)
    return {
        "dist": "z",
        "df": None,
        "stat_obs": z_obs,
        "crit_val": crit_val,
        "tail": tail,
        "points": [{"x": float(x), "y": float(rv.pdf(float(x)))} for x in xs],
    }


def analyze_one_proportion(
    n: int | None = None,
    x: int | None = None,
    p_hat_input: float | None = None,
    raw_labels: list[str] | None = None,
    success_label: str | None = None,
    p0: float | None = None,
    alpha: float = 0.05,
    confidence_level: float | None = None,
    tail: str = "two",
) -> dict[str, Any]:
    """
    Lecture 11: One-proportion Z-test, assumption checks (np0 >= 5, n(1-p0) >= 5),
    and normal-approximation confidence interval (n*p_hat >= 5, n*(1-p_hat) >= 5).
    """
    if raw_labels is not None and len(raw_labels) > 0:
        if not success_label:
            raise ValueError("Specify which label counts as a success.")
        cleaned = [str(v).strip() for v in raw_labels if str(v).strip() != ""]
        n_val = len(cleaned)
        x_val = sum(1 for v in cleaned if v == str(success_label).strip())
        p_hat = x_val / n_val
    else:
        if n is None or n < 1:
            raise ValueError("Sample size n must be >= 1.")
        n_val = int(n)
        if x is not None:
            if x < 0 or x > n_val:
                raise ValueError(f"Number of successes x={x} must be between 0 and n={n_val}.")
            x_val = int(x)
            p_hat = x_val / n_val
        elif p_hat_input is not None:
            if not (0.0 <= p_hat_input <= 1.0):
                raise ValueError("Sample proportion p_hat must be between 0 and 1.")
            p_hat = float(p_hat_input)
            x_val = round(p_hat * n_val)
        else:
            raise ValueError("Provide either number of successes (x), sample proportion (p_hat), or raw labels.")

    if not (0.0 < alpha < 1.0):
        raise ValueError("Alpha must be between 0 and 1.")

    cl = confidence_level if confidence_level is not None else (1.0 - alpha)
    a_ci = 1.0 - cl
    z_crit_ci = float(stats.norm.ppf(1.0 - a_ci / 2.0))
    se_ci = math.sqrt(p_hat * (1.0 - p_hat) / n_val)
    margin = z_crit_ci * se_ci
    ci_lower = p_hat - margin
    ci_upper = p_hat + margin

    np_hat = n_val * p_hat
    nq_hat = n_val * (1.0 - p_hat)
    ci_assumptions_met = (np_hat >= 5.0 - 1e-9) and (nq_hat >= 5.0 - 1e-9)
    ci_warning = None
    if p_hat == 0.0 or p_hat == 1.0:
        ci_warning = (
            "Observed proportion is 0 (or 1), so the normal-approximation CI collapses to [0, 0] (or [1, 1]). "
            "In reality, a reasonable 95% CI has positive width (e.g., (0, positive upper bound))."
        )
    elif not ci_assumptions_met:
        ci_warning = (
            f"Rule of thumb n·p̂ ≥ 5 and n·(1-p̂) ≥ 5 is NOT satisfied "
            f"(n·p̂ = {np_hat:.2f}, n·(1-p̂) = {nq_hat:.2f})."
        )

    test_res = None
    curve = None
    if p0 is not None:
        if not (0.0 < p0 < 1.0):
            raise ValueError("Null proportion p0 must be strictly between 0 and 1.")
        np0 = n_val * p0
        nq0 = n_val * (1.0 - p0)
        test_assumptions_met = (np0 >= 5.0 - 1e-9) and (nq0 >= 5.0 - 1e-9)
        strict_10_met = (np0 >= 10.0 - 1e-9) and (nq0 >= 10.0 - 1e-9)

        se_h0 = math.sqrt(p0 * (1.0 - p0) / n_val)
        z_obs = (p_hat - p0) / se_h0
        p_two_tail = float(2.0 * stats.norm.cdf(-abs(z_obs)))
        p_right = float(stats.norm.sf(z_obs))
        p_left = float(stats.norm.cdf(z_obs))
        z_crit_two = float(stats.norm.ppf(1.0 - alpha / 2.0))
        z_crit_one = float(stats.norm.ppf(1.0 - alpha))

        if tail == "two":
            p_active = p_two_tail
            crit_active = z_crit_two
        elif tail == "right":
            p_active = p_right
            crit_active = z_crit_one
        elif tail == "left":
            p_active = p_left
            crit_active = -z_crit_one
        else:
            raise ValueError("tail must be 'two', 'right', or 'left'.")

        decision = "reject" if p_active <= alpha else "fail_to_reject"
        test_res = {
            "p0": p0,
            "alpha": alpha,
            "tail": tail,
            "np0": np0,
            "n_one_minus_p0": nq0,
            "assumptions_met": test_assumptions_met,
            "strict_10_met": strict_10_met,
            "se_h0": se_h0,
            "z_obs": z_obs,
            "p_two_tail": p_two_tail,
            "p_right": p_right,
            "p_left": p_left,
            "p_active": p_active,
            "z_crit_two": z_crit_two,
            "z_crit_one": z_crit_one,
            "crit_active": crit_active,
            "decision": decision,
        }
        curve = _z_curve(z_obs, crit_active, tail)

    return {
        "n": n_val,
        "x": x_val,
        "p_hat": p_hat,
        "p_hat_percent": p_hat * 100.0,
        "confidence_interval": {
            "confidence_level": cl,
            "confidence_percent": cl * 100.0,
            "z_crit": z_crit_ci,
            "se_ci": se_ci,
            "margin": margin,
            "lower": ci_lower,
            "upper": ci_upper,
            "lower_percent": ci_lower * 100.0,
            "upper_percent": ci_upper * 100.0,
            "np_hat": np_hat,
            "n_one_minus_p_hat": nq_hat,
            "assumptions_met": ci_assumptions_met,
            "warning": ci_warning,
            "contains_p0": (ci_lower <= p0 <= ci_upper) if p0 is not None else None,
        },
        "test": test_res,
        "curve": curve,
    }


def solve_one_proportion_reverse(
    mode: str,
    p_hat: float | None = None,
    n: int | None = None,
    ci_bound: float | None = None,
    p0: float | None = None,
    p_value: float | None = None,
    z_obs: float | None = None,
    alpha: float | None = None,
) -> dict[str, Any]:
    """
    Reverse & lookup solvers for Lecture 11 exam tricks:
    - missing_cl: given p_hat, n, and one CI bound -> z, alpha, confidence level (Set 1 Ex 10)
    - missing_n: given p0, p_hat, and p_value (or z_obs) -> |z|, exact n, ceil(n) (Set 2 Ex 4)
    - z_lookup: given z_obs -> p-values, and/or given alpha -> critical z
    """
    if mode == "missing_cl":
        if p_hat is None or n is None or ci_bound is None:
            raise ValueError("Provide p_hat, n, and a CI bound (lower or upper).")
        se = math.sqrt(p_hat * (1.0 - p_hat) / n)
        margin = abs(ci_bound - p_hat)
        z = margin / se
        a = float(2.0 * stats.norm.sf(z))
        cl = 1.0 - a
        return {
            "mode": mode,
            "margin": margin,
            "se": se,
            "z_alpha_half": z,
            "alpha": a,
            "confidence_level": cl,
            "confidence_percent": cl * 100.0,
        }

    if mode == "missing_n":
        if p0 is None or p_hat is None or (p_value is None and z_obs is None):
            raise ValueError("Provide p0, p_hat, and either two-sided p_value or z_obs.")
        if abs(p_hat - p0) < 1e-12:
            raise ValueError("p_hat cannot equal p0 when solving for n.")
        if p_value is not None:
            if not (0.0 < p_value < 1.0):
                raise ValueError("p_value must be between 0 and 1.")
            abs_z = float(stats.norm.ppf(1.0 - p_value / 2.0))
        else:
            abs_z = abs(float(z_obs))
        n_exact = (abs_z**2) * p0 * (1.0 - p0) / ((p_hat - p0) ** 2)
        return {
            "mode": mode,
            "abs_z": abs_z,
            "n_exact": n_exact,
            "n_ceil": int(math.ceil(n_exact)),
            "n_round": int(round(n_exact)),
        }

    if mode == "z_lookup":
        out: dict[str, Any] = {"mode": mode}
        if z_obs is not None:
            z = float(z_obs)
            out["z_obs"] = z
            out["p_two_tail"] = float(2.0 * stats.norm.cdf(-abs(z)))
            out["p_le"] = float(stats.norm.cdf(z))
            out["p_ge"] = float(stats.norm.sf(z))
        if alpha is not None:
            a = float(alpha)
            out["alpha"] = a
            out["z_crit_two"] = float(stats.norm.ppf(1.0 - a / 2.0))
            out["z_crit_one"] = float(stats.norm.ppf(1.0 - a))
        return out

    raise ValueError("mode must be 'missing_cl', 'missing_n', or 'z_lookup'.")


def analyze_two_proportions(
    n1: int,
    n2: int,
    x1: int | None = None,
    x2: int | None = None,
    p1_input: float | None = None,
    p2_input: float | None = None,
    alpha: float = 0.05,
    tail: str = "two",
) -> dict[str, Any]:
    """Lecture 12: Pooled two-proportion Z-test + 4-way normality assumption check."""
    if n1 < 1 or n2 < 1:
        raise ValueError("Both sample sizes n1 and n2 must be >= 1.")
    if not (0.0 < alpha < 1.0):
        raise ValueError("Alpha must be between 0 and 1.")

    if x1 is not None:
        if x1 < 0 or x1 > n1:
            raise ValueError(f"x1={x1} must be in [0, {n1}].")
        x1_val = float(x1)
        p1 = x1_val / n1
    elif p1_input is not None:
        p1 = float(p1_input)
        x1_val = p1 * n1
    else:
        raise ValueError("Provide x1 or p1 for Group 1.")

    if x2 is not None:
        if x2 < 0 or x2 > n2:
            raise ValueError(f"x2={x2} must be in [0, {n2}].")
        x2_val = float(x2)
        p2 = x2_val / n2
    elif p2_input is not None:
        p2 = float(p2_input)
        x2_val = p2 * n2
    else:
        raise ValueError("Provide x2 or p2 for Group 2.")

    n1p1 = n1 * p1
    n1q1 = n1 * (1.0 - p1)
    n2p2 = n2 * p2
    n2q2 = n2 * (1.0 - p2)
    checks = [
        {"label": "n₁ · p̂₁ ≥ 5", "value": n1p1, "ok": n1p1 >= 5.0 - 1e-9},
        {"label": "n₁ · (1 - p̂₁) ≥ 5", "value": n1q1, "ok": n1q1 >= 5.0 - 1e-9},
        {"label": "n₂ · p̂₂ ≥ 5", "value": n2p2, "ok": n2p2 >= 5.0 - 1e-9},
        {"label": "n₂ · (1 - p̂₂) ≥ 5", "value": n2q2, "ok": n2q2 >= 5.0 - 1e-9},
    ]
    assumptions_met = all(c["ok"] for c in checks)

    p_pool = (x1_val + x2_val) / (n1 + n2)
    se_pool = math.sqrt(p_pool * (1.0 - p_pool) * (1.0 / n1 + 1.0 / n2))
    diff = p1 - p2
    z_obs = (diff / se_pool) if se_pool > 0 else 0.0

    p_two_tail = float(2.0 * stats.norm.cdf(-abs(z_obs)))
    p_right = float(stats.norm.sf(z_obs))
    p_left = float(stats.norm.cdf(z_obs))
    z_crit_two = float(stats.norm.ppf(1.0 - alpha / 2.0))
    z_crit_one = float(stats.norm.ppf(1.0 - alpha))

    if tail == "two":
        p_active = p_two_tail
        crit_active = z_crit_two
    elif tail == "right":
        p_active = p_right
        crit_active = z_crit_one
    elif tail == "left":
        p_active = p_left
        crit_active = -z_crit_one
    else:
        raise ValueError("tail must be 'two', 'right', or 'left'.")

    decision = "reject" if p_active <= alpha else "fail_to_reject"

    # Unpooled confidence interval for p1 - p2
    se_unpooled = math.sqrt(p1 * (1.0 - p1) / n1 + p2 * (1.0 - p2) / n2)
    margin = z_crit_two * se_unpooled

    return {
        "n1": n1,
        "n2": n2,
        "x1": x1_val,
        "x2": x2_val,
        "p1": p1,
        "p2": p2,
        "diff": diff,
        "p_pool": p_pool,
        "se_pool": se_pool,
        "alpha": alpha,
        "tail": tail,
        "assumptions_met": assumptions_met,
        "assumption_checks": checks,
        "z_obs": z_obs,
        "p_two_tail": p_two_tail,
        "p_right": p_right,
        "p_left": p_left,
        "p_active": p_active,
        "z_crit_two": z_crit_two,
        "z_crit_one": z_crit_one,
        "crit_active": crit_active,
        "decision": decision,
        "ci_diff": {
            "lower": diff - margin,
            "upper": diff + margin,
            "margin": margin,
        },
        "curve": _z_curve(z_obs, crit_active, tail),
    }
