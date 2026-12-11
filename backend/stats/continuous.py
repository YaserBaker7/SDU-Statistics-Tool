"""Lecture 5: Continuous Distributions (including non-Excel Uniform/Exp Inv/Custom PDF), Linear Combos & CLT."""

from __future__ import annotations

import ast
import math
from typing import Any

import numpy as np
from scipy import integrate, optimize, stats


def analyze_parametric(
    distribution: str,
    params: dict[str, float],
    x_query: float | None = None,
    interval_a: float | None = None,
    interval_b: float | None = None,
    quantile_p: float | None = None,
) -> dict[str, Any]:
    """
    Exact continuous parametric distribution evaluator:
    normal, std_normal, uniform, exponential, lognormal, student_t.
    """
    dist_key = distribution.lower()
    mean_val: float | None = None
    var_val: float | None = None
    std_val: float | None = None
    is_symmetric = False

    if dist_key == "std_normal":
        rv = stats.norm(loc=0.0, scale=1.0)
        mean_val, var_val, std_val = 0.0, 1.0, 1.0
        is_symmetric = True
        plot_lo, plot_hi = -4.2, 4.2
        valid_note = "(-∞, ∞)"
    elif dist_key == "normal":
        mu = float(params["mu"])
        if "variance" in params and params["variance"] is not None and "sigma" not in params:
            sigma = math.sqrt(float(params["variance"]))
        else:
            sigma = float(params["sigma"])
        if sigma <= 0:
            raise ValueError("Standard deviation σ must be > 0.")
        rv = stats.norm(loc=mu, scale=sigma)
        mean_val, var_val, std_val = mu, sigma**2, sigma
        is_symmetric = True
        plot_lo, plot_hi = mu - 4.0 * sigma, mu + 4.0 * sigma
        valid_note = "(-∞, ∞)"
    elif dist_key == "uniform":
        a = float(params["a"])
        b = float(params["b"])
        if b <= a:
            raise ValueError("Uniform upper bound b must be > lower bound a.")
        rv = stats.uniform(loc=a, scale=b - a)
        mean_val = (a + b) / 2.0
        var_val = ((b - a) ** 2) / 12.0
        std_val = math.sqrt(var_val)
        is_symmetric = True
        pad = 0.2 * (b - a)
        plot_lo, plot_hi = a - pad, b + pad
        valid_note = f"[{a}, {b}]"
    elif dist_key == "exponential":
        lam = float(params["lambda"])
        if lam <= 0:
            raise ValueError("Exponential rate λ must be > 0.")
        rv = stats.expon(scale=1.0 / lam)
        mean_val = 1.0 / lam
        var_val = 1.0 / (lam**2)
        std_val = 1.0 / lam
        plot_lo, plot_hi = 0.0, 6.0 / lam
        valid_note = "[0, ∞)"
    elif dist_key == "lognormal":
        mu_y = float(params["mu_y"])
        sigma_y = float(params["sigma_y"])
        if sigma_y <= 0:
            raise ValueError("Log-normal scale parameter σ_Y must be > 0.")
        rv = stats.lognorm(s=sigma_y, scale=math.exp(mu_y))
        mean_val = math.exp(mu_y + 0.5 * sigma_y**2)
        var_val = (math.exp(sigma_y**2) - 1.0) * math.exp(2.0 * mu_y + sigma_y**2)
        std_val = math.sqrt(var_val)
        plot_lo = 0.0
        plot_hi = float(rv.ppf(0.99))
        valid_note = "(0, ∞)"
    elif dist_key == "student_t":
        df = float(params["df"])
        if df <= 0:
            raise ValueError("Degrees of freedom ν must be > 0.")
        rv = stats.t(df=df)
        mean_val = 0.0 if df > 1.0 else None
        var_val = (df / (df - 2.0)) if df > 2.0 else None
        std_val = math.sqrt(var_val) if var_val is not None else None
        is_symmetric = True
        span = min(7.0, max(4.2, float(rv.ppf(0.997))))
        plot_lo, plot_hi = -span, span
        valid_note = "(-∞, ∞)"
    else:
        raise ValueError(f"Unknown distribution '{distribution}'.")

    point_query = None
    if x_query is not None:
        pdf_val = float(rv.pdf(x_query))
        cdf_val = float(rv.cdf(x_query))
        sf_val = float(rv.sf(x_query))
        two_tail = float(2.0 * rv.sf(abs(x_query))) if is_symmetric and dist_key in ("std_normal", "student_t") else None
        point_query = {
            "x": x_query,
            "pdf": pdf_val,
            "p_le": cdf_val,
            "p_ge": sf_val,
            "p_eq": 0.0,
            "two_tail": two_tail,
        }

    interval_query = None
    if interval_a is not None and interval_b is not None:
        if interval_a > interval_b:
            raise ValueError("Interval lower bound must be <= upper bound.")
        p_between = float(rv.cdf(interval_b) - rv.cdf(interval_a))
        interval_query = {
            "a": interval_a,
            "b": interval_b,
            "p_between": max(0.0, p_between),
            "p_outside": max(0.0, 1.0 - p_between),
        }

    quantile_query = None
    if quantile_p is not None:
        if not (0.0 < quantile_p < 1.0):
            raise ValueError("Quantile probability p must be strictly between 0 and 1.")
        x_left = float(rv.ppf(quantile_p))
        x_right = float(rv.ppf(1.0 - quantile_p))
        two_tail_crit = float(rv.ppf(1.0 - quantile_p / 2.0)) if is_symmetric and dist_key in ("std_normal", "student_t") else None
        quantile_query = {
            "p": quantile_p,
            "x_left": x_left,
            "x_right": x_right,
            "two_tail_crit": two_tail_crit,
        }

    # Expand plot bounds if user queries outside default window
    if x_query is not None and dist_key not in ("uniform",):
        plot_lo = min(plot_lo, x_query - (std_val or 1.0)) if dist_key not in ("exponential", "lognormal") else plot_lo
        plot_hi = max(plot_hi, x_query + (std_val or 1.0))
    if interval_a is not None and interval_b is not None and dist_key not in ("uniform",):
        plot_lo = min(plot_lo, interval_a - (std_val or 1.0)) if dist_key not in ("exponential", "lognormal") else plot_lo
        plot_hi = max(plot_hi, interval_b + (std_val or 1.0))

    xs = np.linspace(plot_lo, plot_hi, 140)
    curve = []
    for xv in xs:
        xf = float(xv)
        # Avoid lognorm pdf at exactly 0 returning 0 nicely
        yv = float(rv.pdf(xf))
        cv = float(rv.cdf(xf))
        curve.append({"x": xf, "pdf": yv if math.isfinite(yv) else 0.0, "cdf": cv})

    return {
        "distribution": dist_key,
        "valid_range": valid_note,
        "mean": mean_val,
        "variance": var_val,
        "std": std_val,
        "point_query": point_query,
        "interval_query": interval_query,
        "quantile_query": quantile_query,
        "curve": curve,
    }


# --- Safe Custom PDF Evaluator (NOT in Excel!) ---

_SAFE_FUNCS = {
    "exp": math.exp,
    "log": math.log,
    "ln": math.log,
    "sqrt": math.sqrt,
    "sin": math.sin,
    "cos": math.cos,
    "abs": abs,
}
_SAFE_CONSTS = {"pi": math.pi, "e": math.e}


def _eval_ast(node: ast.AST, x_val: float) -> float:
    if isinstance(node, ast.Expression):
        return _eval_ast(node.body, x_val)
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return float(node.value)
    if isinstance(node, ast.Name):
        if node.id == "x":
            return float(x_val)
        if node.id in _SAFE_CONSTS:
            return _SAFE_CONSTS[node.id]
        raise ValueError(f"Unknown variable '{node.id}'. Use 'x', 'pi', or 'e'.")
    if isinstance(node, ast.UnaryOp):
        val = _eval_ast(node.operand, x_val)
        if isinstance(node.op, ast.USub):
            return -val
        if isinstance(node.op, ast.UAdd):
            return +val
        raise ValueError("Unsupported unary operator.")
    if isinstance(node, ast.BinOp):
        left = _eval_ast(node.left, x_val)
        right = _eval_ast(node.right, x_val)
        if isinstance(node.op, ast.Add):
            return left + right
        if isinstance(node.op, ast.Sub):
            return left - right
        if isinstance(node.op, ast.Mult):
            return left * right
        if isinstance(node.op, ast.Div):
            return left / right
        if isinstance(node.op, ast.Pow):
            return left**right
        raise ValueError("Unsupported binary operator.")
    if isinstance(node, ast.Call):
        if not isinstance(node.func, ast.Name) or node.func.id not in _SAFE_FUNCS:
            raise ValueError("Only exp, ln, log, sqrt, sin, cos, abs are allowed.")
        if len(node.args) != 1 or node.keywords:
            raise ValueError(f"Function '{node.func.id}' takes exactly 1 argument.")
        arg = _eval_ast(node.args[0], x_val)
        return float(_SAFE_FUNCS[node.func.id](arg))
    raise ValueError("Unsupported expression syntax in custom PDF.")


def _compile_pdf(expr: str):
    clean_expr = expr.strip().replace("^", "**")
    if not clean_expr:
        raise ValueError("PDF expression cannot be empty.")
    try:
        tree = ast.parse(clean_expr, mode="eval")
    except SyntaxError as exc:
        raise ValueError(f"Invalid PDF syntax: {exc.msg}") from exc
    # Smoke test AST at a midpoint
    def f(x_val: float) -> float:
        return _eval_ast(tree, x_val)
    return f


def analyze_custom_pdf(
    expr: str,
    lower: float,
    upper: float | None = None,
    x_query: float | None = None,
    interval_a: float | None = None,
    interval_b: float | None = None,
    quantile_p: float | None = None,
) -> dict[str, Any]:
    """
    Evaluate custom f_X(x) over [lower, upper] (upper=None -> +infinity).
    Validates PDF normalization & non-negativity, integrates E[X], Var(X), CDF, intervals, and inverse quantile!
    """
    raw_f = _compile_pdf(expr)
    hi_bound = math.inf if upper is None else float(upper)
    if hi_bound <= lower:
        raise ValueError("Upper bound must be strictly greater than lower bound.")

    def pdf(x_val: float) -> float:
        if x_val < lower or x_val > hi_bound:
            return 0.0
        return raw_f(x_val)

    # Check non-negativity on sample grid
    probe_hi = (lower + 25.0) if math.isinf(hi_bound) else hi_bound
    probe_xs = np.linspace(lower, probe_hi, 200)
    min_density = min(pdf(float(t)) for t in probe_xs)
    total_area, area_err = integrate.quad(pdf, lower, hi_bound, limit=100)

    errors: list[str] = []
    if min_density < -1e-7:
        errors.append(f"f_X(x) becomes negative (min ≈ {min_density:.6g}), violating Axiom I.")
    if abs(total_area - 1.0) > 1e-3:
        errors.append(f"Total integral over [{lower}, {'∞' if math.isinf(hi_bound) else hi_bound}] is {total_area:.6g}, not 1 (violates Axiom II).")
    is_valid = len(errors) == 0

    def cdf(t: float) -> float:
        if t <= lower:
            return 0.0
        if t >= hi_bound:
            return 1.0
        val, _ = integrate.quad(pdf, lower, t, limit=100)
        return min(1.0, max(0.0, val))

    mean_val = None
    var_val = None
    std_val = None
    if is_valid:
        mean_val, _ = integrate.quad(lambda t: t * pdf(t), lower, hi_bound, limit=100)
        var_val, _ = integrate.quad(lambda t: ((t - mean_val) ** 2) * pdf(t), lower, hi_bound, limit=100)
        std_val = math.sqrt(max(0.0, var_val))

    point_query = None
    if x_query is not None:
        c_val = cdf(x_query)
        point_query = {
            "x": x_query,
            "pdf": pdf(x_query),
            "p_le": c_val,
            "p_ge": 1.0 - c_val,
            "p_eq": 0.0,
        }

    interval_query = None
    if interval_a is not None and interval_b is not None:
        if interval_a > interval_b:
            raise ValueError("Interval lower bound must be <= upper bound.")
        lo_i = max(lower, interval_a)
        hi_i = min(hi_bound, interval_b)
        p_bet = 0.0 if lo_i >= hi_i else integrate.quad(pdf, lo_i, hi_i, limit=100)[0]
        interval_query = {
            "a": interval_a,
            "b": interval_b,
            "p_between": max(0.0, min(1.0, p_bet)),
        }

    quantile_query = None
    if is_valid and quantile_p is not None:
        if not (0.0 < quantile_p < 1.0):
            raise ValueError("Quantile probability p must be strictly between 0 and 1.")
        bracket_hi = hi_bound
        if math.isinf(bracket_hi):
            bracket_hi = lower + max(10.0, (std_val or 5.0) * 4.0)
            while cdf(bracket_hi) < quantile_p:
                bracket_hi *= 2.0
                if bracket_hi > lower + 1e7:
                    raise ValueError("Could not bracket quantile on unbounded domain.")
        xp = optimize.brentq(lambda t: cdf(t) - quantile_p, lower, bracket_hi)
        quantile_query = {"p": quantile_p, "x_p": float(xp)}

    # Plot curve
    plot_hi = hi_bound
    if math.isinf(plot_hi):
        plot_hi = (mean_val + 4.5 * std_val) if (mean_val is not None and std_val) else (lower + 20.0)
    span = plot_hi - lower
    p_lo = lower - 0.1 * span
    p_hi = plot_hi + (0.1 * span if not math.isinf(hi_bound) else 0.0)
    xs = np.linspace(p_lo, p_hi, 120)
    curve = [{"x": float(t), "pdf": float(pdf(float(t))), "cdf": float(cdf(float(t)))} for t in xs]

    return {
        "is_valid": is_valid,
        "validation_errors": errors,
        "total_area": float(total_area),
        "area_error_est": float(area_err),
        "mean": mean_val,
        "variance": var_val,
        "std": std_val,
        "point_query": point_query,
        "interval_query": interval_query,
        "quantile_query": quantile_query,
        "curve": curve,
    }


def analyze_linear_combination(
    terms: list[dict[str, Any]],
    constant_b: float = 0.0,
    assume_normal: bool = False,
    query_x: float | None = None,
    interval_a: float | None = None,
    interval_b: float | None = None,
    quantile_p: float | None = None,
) -> dict[str, Any]:
    """Compute E[Y] = sum(a_i * E[X_i]) + b and Var(Y) = sum(a_i^2 * Var(X_i)) for independent X_i."""
    if not terms:
        raise ValueError("Provide at least one variable term.")
    e_y = float(constant_b)
    var_y = 0.0
    term_summaries = []
    for idx, t in enumerate(terms):
        a_i = float(t["coeff"])
        mu_i = float(t["mean"])
        disp = float(t["dispersion"])
        is_std = bool(t.get("is_std", False))
        v_i = disp**2 if is_std else disp
        if v_i < 0:
            raise ValueError(f"Variance for term {idx + 1} cannot be negative.")
        e_y += a_i * mu_i
        var_y += (a_i**2) * v_i
        term_summaries.append(
            {
                "label": t.get("label") or f"X{idx + 1}",
                "coeff": a_i,
                "mean": mu_i,
                "variance": v_i,
                "std": math.sqrt(v_i),
                "mean_contribution": a_i * mu_i,
                "var_contribution": (a_i**2) * v_i,
            }
        )
    std_y = math.sqrt(var_y)
    normal_res = None
    if assume_normal and std_y > 0:
        normal_res = analyze_parametric(
            distribution="normal",
            params={"mu": e_y, "sigma": std_y},
            x_query=query_x,
            interval_a=interval_a,
            interval_b=interval_b,
            quantile_p=quantile_p,
        )
    return {
        "mean": e_y,
        "variance": var_y,
        "std": std_y,
        "constant_b": constant_b,
        "terms": term_summaries,
        "normal_approximation": normal_res,
    }


def analyze_clt(
    mu: float,
    dispersion: float,
    is_variance: bool,
    n: int,
    xbar_query: float | None = None,
    interval_a: float | None = None,
    interval_b: float | None = None,
    quantile_p: float | None = None,
) -> dict[str, Any]:
    """Central Limit Theorem for sample mean X_bar_n."""
    if n < 1:
        raise ValueError("Sample size n must be >= 1.")
    sigma = math.sqrt(dispersion) if is_variance else dispersion
    if sigma <= 0:
        raise ValueError("Population standard deviation/variance must be > 0.")
    var_xbar = (sigma**2) / n
    se = sigma / math.sqrt(n)
    res = analyze_parametric(
        distribution="normal",
        params={"mu": mu, "sigma": se},
        x_query=xbar_query,
        interval_a=interval_a,
        interval_b=interval_b,
        quantile_p=quantile_p,
    )
    z_obs = ((xbar_query - mu) / se) if xbar_query is not None else None
    return {
        "mu_xbar": mu,
        "var_xbar": var_xbar,
        "se": se,
        "n": n,
        "sigma": sigma,
        "z_obs": z_obs,
        "distribution_result": res,
    }
