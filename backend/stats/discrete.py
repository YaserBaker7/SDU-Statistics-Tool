"""Lecture 4: Discrete Random Variables (Custom PMF/CDF, Transformations, Bernoulli, Binomial)."""

from __future__ import annotations

import math
from collections import defaultdict
from typing import Any

from scipy import stats


def _cdf_at(table: list[dict[str, float]], val: float) -> float:
    """Right-continuous CDF F_X(val) = sum_{x_i <= val} f_X(x_i)."""
    total = 0.0
    for row in table:
        if row["x"] <= val + 1e-12:
            total = row["cdf"]
        else:
            break
    return total


def _pmf_at(table: list[dict[str, float]], val: float) -> float:
    for row in table:
        if abs(row["x"] - val) <= 1e-12:
            return row["pmf"]
    return 0.0


def analyze_custom_discrete(
    mode: str,
    rows: list[dict[str, float]],
    query_x: float | None = None,
    interval_a: float | None = None,
    interval_b: float | None = None,
    transform_type: str | None = None,
    transform_a: float = 1.0,
    transform_b: float = 0.0,
) -> dict[str, Any]:
    """
    Analyze a discrete random variable given either its PMF or its CDF table.
    Supports validation (negative probabilities, sum != 1, non-monotonic CDF),
    PMF <-> CDF conversion, E[X], Var(X), SD, queries, and Y = aX+b or Y = X^2.
    """
    if not rows:
        raise ValueError("Provide at least one outcome row (x, probability).")

    sorted_rows = sorted(rows, key=lambda r: float(r["x"]))
    # Check duplicate x
    xs = [float(r["x"]) for r in sorted_rows]
    for i in range(len(xs) - 1):
        if abs(xs[i + 1] - xs[i]) < 1e-12:
            raise ValueError(f"Duplicate x value {xs[i]} in distribution table.")

    errors: list[str] = []
    probs = [float(r["p"]) for r in sorted_rows]

    table: list[dict[str, float]] = []
    if mode == "pmf":
        for x_val, p_val in zip(xs, probs):
            if p_val < -1e-9:
                errors.append(f"Negative probability f({x_val}) = {p_val:.6g} < 0 (violates Axiom I).")
            if p_val > 1.0 + 1e-9:
                errors.append(f"Probability f({x_val}) = {p_val:.6g} > 1.")
        total_p = sum(probs)
        if abs(total_p - 1.0) > 1e-4:
            errors.append(f"Sum of probabilities is {total_p:.6g}, which must equal 1 (violates Axiom II).")

        cum = 0.0
        for x_val, p_val in zip(xs, probs):
            cum += p_val
            table.append({"x": x_val, "pmf": p_val, "cdf": min(1.0, cum) if abs(cum - 1.0) < 1e-9 else cum})

    elif mode == "cdf":
        prev = 0.0
        for x_val, f_val in zip(xs, probs):
            if f_val < -1e-9 or f_val > 1.0 + 1e-9:
                errors.append(f"CDF F({x_val}) = {f_val:.6g} is outside [0, 1].")
            if f_val < prev - 1e-9:
                errors.append(f"CDF is not monotonically non-decreasing at x = {x_val} ({f_val:.6g} < {prev:.6g}).")
            pmf_val = f_val - prev
            table.append({"x": x_val, "pmf": pmf_val, "cdf": f_val})
            prev = f_val
        if abs(probs[-1] - 1.0) > 1e-4:
            errors.append(f"Final CDF value is {probs[-1]:.6g}, which must equal 1.")
    else:
        raise ValueError("mode must be 'pmf' or 'cdf'.")

    is_valid = len(errors) == 0
    mean_val = sum(r["x"] * r["pmf"] for r in table) if is_valid else None
    var_val = sum(((r["x"] - mean_val) ** 2) * r["pmf"] for r in table) if (is_valid and mean_val is not None) else None
    std_val = math.sqrt(max(0.0, var_val)) if var_val is not None else None

    modes: list[float] = []
    median_val = None
    if is_valid:
        max_p = max(r["pmf"] for r in table)
        modes = [r["x"] for r in table if abs(r["pmf"] - max_p) < 1e-12]
        for r in table:
            if r["cdf"] >= 0.5 - 1e-12:
                median_val = r["x"]
                break

    point_query = None
    if is_valid and query_x is not None:
        p_eq = _pmf_at(table, query_x)
        p_le = _cdf_at(table, query_x)
        p_lt = max(0.0, p_le - p_eq)
        p_ge = max(0.0, 1.0 - p_lt)
        p_gt = max(0.0, 1.0 - p_le)
        point_query = {
            "x": query_x,
            "p_eq": p_eq,
            "p_le": p_le,
            "p_lt": p_lt,
            "p_ge": p_ge,
            "p_gt": p_gt,
        }

    interval_query = None
    if is_valid and interval_a is not None and interval_b is not None:
        if interval_a > interval_b:
            raise ValueError("Interval lower bound a must be <= upper bound b.")
        p_inc_inc = sum(r["pmf"] for r in table if interval_a - 1e-12 <= r["x"] <= interval_b + 1e-12)
        p_exc_inc = sum(r["pmf"] for r in table if interval_a + 1e-12 < r["x"] <= interval_b + 1e-12)
        p_inc_exc = sum(r["pmf"] for r in table if interval_a - 1e-12 <= r["x"] < interval_b - 1e-12)
        p_exc_exc = sum(r["pmf"] for r in table if interval_a + 1e-12 < r["x"] < interval_b - 1e-12)
        interval_query = {
            "a": interval_a,
            "b": interval_b,
            "p_a_le_x_le_b": p_inc_inc,
            "p_a_lt_x_le_b": p_exc_inc,
            "p_a_le_x_lt_b": p_inc_exc,
            "p_a_lt_x_lt_b": p_exc_exc,
        }

    transformed = None
    if is_valid and transform_type in ("linear", "square"):
        agg: dict[float, float] = defaultdict(float)
        for r in table:
            y = (transform_a * r["x"] + transform_b) if transform_type == "linear" else (r["x"] ** 2)
            # Snap near-identical floats
            key = round(y, 12)
            agg[key] += r["pmf"]
        y_rows = [{"x": k, "p": v} for k, v in sorted(agg.items())]
        transformed = analyze_custom_discrete(
            mode="pmf",
            rows=y_rows,
            query_x=query_x,
            interval_a=interval_a,
            interval_b=interval_b,
            transform_type=None,
        )

    return {
        "is_valid": is_valid,
        "validation_errors": errors,
        "sum_probabilities": sum(r["pmf"] for r in table),
        "table": table,
        "mean": mean_val,
        "variance": var_val,
        "std": std_val,
        "modes": modes,
        "median": median_val,
        "point_query": point_query,
        "interval_query": interval_query,
        "transformed": transformed,
    }


def analyze_binomial(
    n: int,
    p: float,
    k: int | None = None,
    interval_a: int | None = None,
    interval_b: int | None = None,
    quantile_prob: float | None = None,
) -> dict[str, Any]:
    """Analyze X ~ Bin(n, p) (and Bernoulli when n == 1) matching Excel BINOM.DIST."""
    if n < 1:
        raise ValueError("n must be >= 1.")
    if not (0.0 <= p <= 1.0):
        raise ValueError("Success probability p must be between 0 and 1.")

    dist = stats.binom(n=n, p=p)
    mean_val = float(n * p)
    var_val = float(n * p * (1.0 - p))
    std_val = math.sqrt(var_val)

    point_query = None
    if k is not None:
        p_eq = float(dist.pmf(k)) if 0 <= k <= n else 0.0
        p_le = float(dist.cdf(k))
        p_lt = float(dist.cdf(k - 1)) if k > 0 else 0.0
        p_ge = 1.0 - p_lt
        p_gt = 1.0 - p_le
        point_query = {
            "k": k,
            "p_eq": p_eq,
            "p_le": p_le,
            "p_lt": p_lt,
            "p_ge": p_ge,
            "p_gt": p_gt,
        }

    interval_query = None
    if interval_a is not None and interval_b is not None:
        if interval_a > interval_b:
            raise ValueError("Interval lower bound a must be <= b.")
        p_inc_inc = float(dist.cdf(interval_b) - (dist.cdf(interval_a - 1) if interval_a > 0 else 0.0))
        p_exc_inc = float(dist.cdf(interval_b) - dist.cdf(interval_a))
        p_inc_exc = float(
            (dist.cdf(interval_b - 1) if interval_b > 0 else 0.0)
            - (dist.cdf(interval_a - 1) if interval_a > 0 else 0.0)
        )
        p_exc_exc = float((dist.cdf(interval_b - 1) if interval_b > 0 else 0.0) - dist.cdf(interval_a))
        interval_query = {
            "a": interval_a,
            "b": interval_b,
            "p_a_le_x_le_b": max(0.0, p_inc_inc),
            "p_a_lt_x_le_b": max(0.0, p_exc_inc),
            "p_a_le_x_lt_b": max(0.0, p_inc_exc),
            "p_a_lt_x_lt_b": max(0.0, p_exc_exc),
        }

    inv_k = None
    if quantile_prob is not None:
        if not (0.0 <= quantile_prob <= 1.0):
            raise ValueError("Quantile probability must be in [0, 1].")
        inv_k = int(dist.ppf(quantile_prob))

    # Build table (show full 0..n if n <= 60, else window around mean +/- 5*std, always including k)
    if n <= 60:
        ks = list(range(0, n + 1))
    else:
        lo = max(0, int(math.floor(mean_val - 5 * std_val - 2)))
        hi = min(n, int(math.ceil(mean_val + 5 * std_val + 2)))
        if k is not None and 0 <= k <= n:
            lo = min(lo, max(0, k - 5))
            hi = max(hi, min(n, k + 5))
        if hi - lo > 80:
            lo = max(0, int(mean_val) - 40)
            hi = min(n, lo + 80)
        ks = list(range(lo, hi + 1))

    table = [
        {"k": kv, "pmf": float(dist.pmf(kv)), "cdf": float(dist.cdf(kv))}
        for kv in ks
    ]

    return {
        "n": n,
        "p": p,
        "mean": mean_val,
        "variance": var_val,
        "std": std_val,
        "point_query": point_query,
        "interval_query": interval_query,
        "inverse_k": inv_k,
        "quantile_prob": quantile_prob,
        "table": table,
    }
