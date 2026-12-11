"""Lecture 1: Descriptive Statistics — exact Excel parity."""

from __future__ import annotations

import math
from collections import Counter
from typing import Any

import numpy as np
from scipy import stats

from ..formatting import clean_float


def percentile_inc(sorted_x: list[float], k: float) -> float:
    """
    Exact Excel PERCENTILE.INC(array, k), with 0 <= k <= 1.
    Uses linear interpolation at position h = k * (n - 1).
    """
    if not (0.0 <= k <= 1.0):
        raise ValueError("Percentile k must be between 0 and 1 (or 0% and 100%).")
    n = len(sorted_x)
    if n == 0:
        raise ValueError("Dataset cannot be empty.")
    if n == 1:
        return float(sorted_x[0])
    pos = k * (n - 1)
    lo = int(math.floor(pos))
    hi = int(math.ceil(pos))
    frac = pos - lo
    return float(sorted_x[lo] + frac * (sorted_x[hi] - sorted_x[lo]))


def percentrank_inc(sorted_x: list[float], target: float) -> dict[str, Any]:
    """
    Exact Excel PERCENTRANK.INC(array, x) * 100.

    - Out of [min, max]: returns error (Excel #N/A).
    - Exact match: uses FIRST index i where sorted_x[i] == target -> i / (n - 1) * 100.
    - Strictly between: uses LARGEST index i where sorted_x[i] < target and linearly
      interpolates to i + 1 -> (i + (target - x[i])/(x[i+1] - x[i])) / (n - 1) * 100.
    """
    n = len(sorted_x)
    if n < 2:
        return {
            "target": target,
            "valid": False,
            "percent_rank": None,
            "fraction": None,
            "error": "At least 2 observations are required for PERCENTRANK.INC.",
        }
    if target < sorted_x[0] or target > sorted_x[-1]:
        return {
            "target": target,
            "valid": False,
            "percent_rank": None,
            "fraction": None,
            "error": f"Value {target} is outside data range [{sorted_x[0]}, {sorted_x[-1]}] (#N/A in Excel).",
        }
    for i, v in enumerate(sorted_x):
        if v == target:
            frac = i / (n - 1)
            return {
                "target": target,
                "valid": True,
                "fraction": frac,
                "percent_rank": frac * 100.0,
                "error": None,
            }
    # Strictly between two adjacent distinct values
    lo_idx = 0
    for i in range(n - 1):
        if sorted_x[i] < target < sorted_x[i + 1]:
            lo_idx = i
            break
    span = sorted_x[lo_idx + 1] - sorted_x[lo_idx]
    interp_idx = lo_idx + (target - sorted_x[lo_idx]) / span
    frac = interp_idx / (n - 1)
    return {
        "target": target,
        "valid": True,
        "fraction": frac,
        "percent_rank": frac * 100.0,
        "error": None,
    }


def compute_modes(values: list[float]) -> dict[str, Any]:
    """
    Exact Excel MODE.MULT / MODE.SNGL behavior.
    If max frequency == 1, there is no mode (#N/A in Excel).
    """
    counts = Counter(values)
    max_freq = max(counts.values())
    if max_freq <= 1:
        return {
            "has_mode": False,
            "modes": [],
            "mode_sngl": None,
            "max_frequency": 1,
            "label": "No mode (#N/A in Excel)",
        }
    # Preserve first-seen order for MODE.SNGL parity, and sorted list for clean display
    first_seen_modes: list[float] = []
    for v in values:
        if counts[v] == max_freq and v not in first_seen_modes:
            first_seen_modes.append(float(v))
    sorted_modes = sorted(first_seen_modes)
    return {
        "has_mode": True,
        "modes": sorted_modes,
        "mode_sngl": first_seen_modes[0],
        "max_frequency": int(max_freq),
        "label": ", ".join(str(int(m) if m.is_integer() else m) for m in sorted_modes),
    }


def build_histogram(
    values: list[float],
    bin_width: float | None = None,
    num_bins: int | None = None,
) -> dict[str, Any]:
    """
    Build histogram bins following Excel convention:
    First bin [b0, b1] inclusive on both sides; subsequent bins (b_k, b_{k+1}].
    """
    arr = np.asarray(values, dtype=float)
    x_min = float(np.min(arr))
    x_max = float(np.max(arr))
    span = x_max - x_min

    if span == 0:
        edges = [x_min - 0.5, x_max + 0.5]
    elif bin_width is not None and bin_width > 0:
        n_b = max(1, int(math.ceil(span / bin_width)))
        # Ensure x_max falls inside the last bin if span is exact multiple
        edges = [x_min + i * bin_width for i in range(n_b + 1)]
        if edges[-1] < x_max:
            edges.append(edges[-1] + bin_width)
    else:
        if num_bins is not None and num_bins >= 1:
            k = int(num_bins)
        else:
            # Sturges / Excel-like nice bin count
            k = max(3, min(15, int(math.ceil(math.log2(len(arr)) + 1))))
        width = span / k
        edges = [x_min + i * width for i in range(k)] + [x_max]

    bins = []
    for i in range(len(edges) - 1):
        lo = edges[i]
        hi = edges[i + 1]
        if i == 0:
            count = int(np.sum((arr >= lo - 1e-12) & (arr <= hi + 1e-12)))
            label = f"[{lo:.2f}, {hi:.2f}]"
        else:
            count = int(np.sum((arr > lo + 1e-12) & (arr <= hi + 1e-12)))
            label = f"({lo:.2f}, {hi:.2f}]"
        bins.append({"lower": lo, "upper": hi, "count": count, "label": label})

    return {"bins": bins, "min": x_min, "max": x_max}


def analyze_single_dataset(
    name: str,
    values: list[float],
    percentiles: list[float] | None = None,
    percentrank_targets: list[float] | None = None,
    confidence_level: float = 0.95,
    bin_width: float | None = None,
    num_bins: int | None = None,
) -> dict[str, Any]:
    """Compute complete Excel-exact descriptive statistics for one dataset."""
    if not values:
        raise ValueError(f"Dataset '{name}' is empty.")

    arr = np.asarray(values, dtype=float)
    n = len(arr)
    sorted_x = sorted(float(v) for v in arr)

    mean_val = float(np.mean(arr))
    median_val = float(np.median(arr))
    sum_val = float(np.sum(arr))
    x_min = float(sorted_x[0])
    x_max = float(sorted_x[-1])
    range_val = x_max - x_min

    var_sample = float(np.var(arr, ddof=1)) if n >= 2 else None
    std_sample = float(np.std(arr, ddof=1)) if n >= 2 else None
    se_val = (std_sample / math.sqrt(n)) if std_sample is not None else None

    var_pop = float(np.var(arr, ddof=0))
    std_pop = float(np.std(arr, ddof=0))

    modes_info = compute_modes([float(v) for v in arr])

    q1 = percentile_inc(sorted_x, 0.25)
    q2 = percentile_inc(sorted_x, 0.50)
    q3 = percentile_inc(sorted_x, 0.75)
    iqr = q3 - q1
    lower_fence = q1 - 1.5 * iqr
    upper_fence = q3 + 1.5 * iqr
    outliers = [float(v) for v in sorted_x if v < lower_fence or v > upper_fence]

    # Sample skewness (=SKEW) & excess kurtosis (=KURT)
    skew_val = clean_float(stats.skew(arr, bias=False)) if n >= 3 else None
    kurt_val = clean_float(stats.kurtosis(arr, fisher=True, bias=False)) if n >= 4 else None

    # Handle constant-data zero-variance edge cases where scipy returns NaN
    if n >= 3 and skew_val is None:
        skew_val = 0.0
    if n >= 4 and kurt_val is None:
        kurt_val = None

    skew_label = "N/A (needs n ≥ 3)"
    if skew_val is not None:
        if skew_val > 0.05:
            skew_label = "Right-skewed (positively skewed)"
        elif skew_val < -0.05:
            skew_label = "Left-skewed (negatively skewed)"
        else:
            skew_label = "Symmetric (skewness ≈ 0)"

    kurt_label = "N/A (needs n ≥ 4)"
    if kurt_val is not None:
        if kurt_val > 0.05:
            kurt_label = "Leptokurtic (> 0, peaked / heavy tails)"
        elif kurt_val < -0.05:
            kurt_label = "Platykurtic (< 0, flat / light tails)"
        else:
            kurt_label = "Mesokurtic (≈ 0, normal-like peak)"

    # Confidence Level margin (= Excel Descriptive Statistics "Confidence Level(XX%)")
    ci_margin = None
    ci_lower = None
    ci_upper = None
    if n >= 2 and se_val is not None and 0 < confidence_level < 1:
        t_crit = float(stats.t.ppf(1.0 - (1.0 - confidence_level) / 2.0, df=n - 1))
        ci_margin = t_crit * se_val
        ci_lower = mean_val - ci_margin
        ci_upper = mean_val + ci_margin

    # Requested percentiles
    req_percentiles = []
    for raw_k in percentiles or []:
        k_dec = raw_k / 100.0 if raw_k > 1.0 else raw_k
        k_pct = k_dec * 100.0
        req_percentiles.append(
            {
                "k_percent": k_pct,
                "k_decimal": k_dec,
                "value": percentile_inc(sorted_x, k_dec),
            }
        )

    # Requested percentile ranks
    req_ranks = [percentrank_inc(sorted_x, t) for t in (percentrank_targets or [])]

    hist = build_histogram(sorted_x, bin_width=bin_width, num_bins=num_bins)

    return {
        "name": name,
        "count": n,
        "sum": sum_val,
        "mean": mean_val,
        "standard_error": se_val,
        "median": median_val,
        "modes": modes_info,
        "sample_std": std_sample,
        "sample_variance": var_sample,
        "pop_std": std_pop,
        "pop_variance": var_pop,
        "kurtosis": kurt_val,
        "kurtosis_label": kurt_label,
        "skewness": skew_val,
        "skewness_label": skew_label,
        "range": range_val,
        "min": x_min,
        "max": x_max,
        "q1": q1,
        "q2": q2,
        "q3": q3,
        "iqr": iqr,
        "lower_fence": lower_fence,
        "upper_fence": upper_fence,
        "outliers": outliers,
        "confidence_level": confidence_level,
        "confidence_margin": ci_margin,
        "ci_lower": ci_lower,
        "ci_upper": ci_upper,
        "percentiles": req_percentiles,
        "percent_ranks": req_ranks,
        "histogram": hist,
        "sorted_values": sorted_x,
    }


def analyze_descriptive(
    datasets: list[dict[str, Any]],
    percentiles: list[float] | None = None,
    percentrank_targets: list[float] | None = None,
    confidence_level: float = 0.95,
    bin_width: float | None = None,
    num_bins: int | None = None,
) -> dict[str, Any]:
    """Analyze one or multiple datasets and optionally summarize variability comparison."""
    results = [
        analyze_single_dataset(
            name=ds.get("name") or f"Sample {idx + 1}",
            values=ds["values"],
            percentiles=percentiles,
            percentrank_targets=percentrank_targets,
            confidence_level=confidence_level,
            bin_width=bin_width,
            num_bins=num_bins,
        )
        for idx, ds in enumerate(datasets)
    ]

    comparison = None
    if len(results) >= 2:
        with_sd = [r for r in results if r["sample_std"] is not None]
        if with_sd:
            lowest_sd = min(with_sd, key=lambda r: r["sample_std"])
            highest_sd = max(with_sd, key=lambda r: r["sample_std"])
            comparison = {
                "least_variable": lowest_sd["name"],
                "most_variable": highest_sd["name"],
                "summary": (
                    f"{lowest_sd['name']} shows the least sample variability "
                    f"(SD = {lowest_sd['sample_std']:.4g}, Variance = {lowest_sd['sample_variance']:.4g}), "
                    f"while {highest_sd['name']} shows the most "
                    f"(SD = {highest_sd['sample_std']:.4g}, Variance = {highest_sd['sample_variance']:.4g})."
                ),
            }

    return {"datasets": results, "comparison": comparison}
