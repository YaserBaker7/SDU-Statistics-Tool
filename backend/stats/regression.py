"""Lectures 9 & 10: Simple & Multiple Linear Regression, Dummy Coding, Contrasts & Variable Selection."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
from scipy import stats


def _fit_ols_matrix(
    X_no_intercept: np.ndarray,
    y: np.ndarray,
    col_names: list[str],
    col_meta: list[dict[str, Any]],
    alpha: float = 0.05,
) -> dict[str, Any]:
    """Core OLS solver returning exact Excel Data Analysis -> Regression SUMMARY OUTPUT."""
    n = len(y)
    p = X_no_intercept.shape[1] if X_no_intercept.ndim == 2 else 0
    if n <= p + 1:
        raise ValueError(f"Need more observations (n={n}) than parameters (p+1={p + 1}).")

    if p > 0:
        X = np.column_stack([np.ones(n, dtype=float), X_no_intercept])
    else:
        X = np.ones((n, 1), dtype=float)

    rank = int(np.linalg.matrix_rank(X))
    if rank < X.shape[1]:
        raise ValueError(
            "Design matrix is rank-deficient (perfect multicollinearity or constant predictor). "
            "Remove duplicate/constant predictors or redundant dummy categories."
        )

    xtx = X.T @ X
    xtx_inv = np.linalg.inv(xtx)
    beta = xtx_inv @ (X.T @ y)

    y_hat = X @ beta
    residuals = y - y_hat
    y_mean = float(np.mean(y))

    ss_total = float(np.sum((y - y_mean) ** 2))
    ss_res = float(np.sum(residuals**2))
    ss_reg = max(0.0, ss_total - ss_res)

    df_reg = p
    df_res = n - p - 1
    df_total = n - 1

    ms_reg = (ss_reg / df_reg) if df_reg > 0 else 0.0
    ms_res = ss_res / df_res
    std_error = math.sqrt(max(0.0, ms_res))

    r_square = (ss_reg / ss_total) if ss_total > 0 else 0.0
    multiple_r = math.sqrt(max(0.0, min(1.0, r_square)))
    adj_r_square = 1.0 - (1.0 - r_square) * (df_total / df_res) if ss_total > 0 else 0.0

    f_stat = (ms_reg / ms_res) if (df_reg > 0 and ms_res > 0) else None
    sig_f = float(stats.f.sf(f_stat, df_reg, df_res)) if f_stat is not None else None

    t_crit = float(stats.t.ppf(1.0 - alpha / 2.0, df=df_res))

    all_names = ["Intercept"] + col_names
    all_meta = [{"source_col": "Intercept", "is_dummy": False, "level": None, "reference": None}] + col_meta

    cov_beta = ms_res * xtx_inv
    coefficients = []
    for idx, name in enumerate(all_names):
        coef = float(beta[idx])
        se = math.sqrt(max(0.0, float(cov_beta[idx, idx])))
        t_stat = (coef / se) if se > 0 else 0.0
        p_val = float(2.0 * stats.t.sf(abs(t_stat), df=df_res)) if se > 0 else 1.0
        lo = coef - t_crit * se
        hi = coef + t_crit * se
        meta = all_meta[idx]
        coefficients.append(
            {
                "term": name,
                "source_col": meta["source_col"],
                "is_dummy": meta["is_dummy"],
                "level": meta["level"],
                "reference": meta["reference"],
                "coef": coef,
                "se": se,
                "t_stat": t_stat,
                "p_value": p_val,
                "lower_ci": lo,
                "upper_ci": hi,
                "significant": p_val <= alpha,
            }
        )

    return {
        "n": n,
        "p": p,
        "alpha": alpha,
        "multiple_r": multiple_r,
        "r_square": r_square,
        "adj_r_square": adj_r_square,
        "std_error": std_error,
        "anova": {
            "regression": {"df": df_reg, "ss": ss_reg, "ms": ms_reg, "f": f_stat, "significance_f": sig_f},
            "residual": {"df": df_res, "ss": ss_res, "ms": ms_res},
            "total": {"df": df_total, "ss": ss_total},
        },
        "coefficients": coefficients,
        "cov_beta": cov_beta,
        "xtx_inv": xtx_inv,
        "y_hat": y_hat,
        "residuals": residuals,
        "df_res": df_res,
        "t_crit": t_crit,
    }


def analyze_simple_regression(
    x_values: list[float],
    y_values: list[float],
    x_name: str = "X",
    y_name: str = "Y",
    alpha: float = 0.05,
    predict_x: list[float] | None = None,
) -> dict[str, Any]:
    """Lecture 9: Simple Linear Regression & Pearson Correlation."""
    if len(x_values) != len(y_values):
        raise ValueError(f"X and Y must have the same length ({len(x_values)} vs {len(y_values)}).")
    n = len(x_values)
    if n < 3:
        raise ValueError("At least 3 (X, Y) pairs are required for simple regression.")
    if not (0.0 < alpha < 1.0):
        raise ValueError("Alpha must be between 0 and 1.")

    x = np.asarray(x_values, dtype=float)
    y = np.asarray(y_values, dtype=float)
    if float(np.std(x, ddof=1)) == 0.0:
        raise ValueError(f"Predictor '{x_name}' has zero variance (all values identical).")

    ols = _fit_ols_matrix(
        x.reshape(-1, 1),
        y,
        [x_name],
        [{"source_col": x_name, "is_dummy": False, "level": None, "reference": None}],
        alpha=alpha,
    )

    intercept_row = ols["coefficients"][0]
    slope_row = ols["coefficients"][1]
    a = intercept_row["coef"]
    b = slope_row["coef"]
    r_signed = float(np.corrcoef(x, y)[0, 1])

    abs_r = abs(r_signed)
    if abs_r >= 0.7:
        strength = "Strong"
    elif abs_r >= 0.5:
        strength = "Moderate"
    elif abs_r >= 0.2:
        strength = "Weak"
    else:
        strength = "Very weak / No linear relationship"
    direction = "positive" if r_signed > 0 else ("negative" if r_signed < 0 else "none")

    model_sig = slope_row["p_value"] <= alpha
    x_min, x_max = float(np.min(x)), float(np.max(x))
    x_mean = float(np.mean(x))
    s_xx = float(np.sum((x - x_mean) ** 2))
    se_reg = ols["std_error"]
    t_crit = ols["t_crit"]

    predictions = []
    for x0 in predict_x or []:
        x0f = float(x0)
        y_hat = a + b * x0f
        is_extrap = x0f < x_min or x0f > x_max
        lev = (1.0 / n) + ((x0f - x_mean) ** 2) / s_xx
        ci_half = t_crit * se_reg * math.sqrt(lev)
        pi_half = t_crit * se_reg * math.sqrt(1.0 + lev)
        predictions.append(
            {
                "x0": x0f,
                "y_hat": y_hat,
                "is_extrapolation": is_extrap,
                "model_is_significant": model_sig,
                "ci_mean_lower": y_hat - ci_half,
                "ci_mean_upper": y_hat + ci_half,
                "pi_ind_lower": y_hat - pi_half,
                "pi_ind_upper": y_hat + pi_half,
            }
        )

    points = [
        {
            "x": float(x[i]),
            "y": float(y[i]),
            "y_hat": float(ols["y_hat"][i]),
            "residual": float(ols["residuals"][i]),
        }
        for i in range(n)
    ]

    return {
        "x_name": x_name,
        "y_name": y_name,
        "n": n,
        "alpha": alpha,
        "r_signed": r_signed,
        "multiple_r": ols["multiple_r"],
        "r_square": ols["r_square"],
        "adj_r_square": ols["adj_r_square"],
        "std_error": se_reg,
        "strength_label": f"{strength} {direction} linear relationship" if r_signed != 0 else "No linear relationship",
        "model_is_significant": model_sig,
        "decision": "reject" if model_sig else "fail_to_reject",
        "x_min": x_min,
        "x_max": x_max,
        "intercept": a,
        "slope": b,
        "equation": f"Ŷ = {a:.4f} {'+' if b >= 0 else '-'} {abs(b):.4f} · {x_name}",
        "anova": ols["anova"],
        "coefficients": ols["coefficients"],
        "points": points,
        "predictions": predictions,
    }


def _build_design_from_rows(
    rows: list[dict[str, Any]],
    y_col: str,
    predictors: list[dict[str, Any]],
) -> tuple[np.ndarray, np.ndarray, list[str], list[dict[str, Any]], dict[str, Any]]:
    """Build numeric + k-1 dummy design matrix from raw row dictionaries."""
    if not rows:
        raise ValueError("Dataset has no rows.")
    if not predictors:
        raise ValueError("Select at least one independent variable (X).")

    # Filter rows with non-missing values across y and all selected predictors
    used_cols = [y_col] + [p["col"] for p in predictors]
    valid_rows = []
    for r in rows:
        ok = True
        for col in used_cols:
            v = r.get(col)
            if v is None or (isinstance(v, str) and v.strip() == ""):
                ok = False
                break
        if ok:
            valid_rows.append(r)

    if len(valid_rows) < 3:
        raise ValueError(f"Only {len(valid_rows)} complete rows remain after dropping missing values.")

    try:
        y = np.asarray([float(r[y_col]) for r in valid_rows], dtype=float)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"Dependent variable '{y_col}' must be numeric.") from exc

    design_cols: list[np.ndarray] = []
    col_names: list[str] = []
    col_meta: list[dict[str, Any]] = []
    predictor_specs: dict[str, Any] = {}

    for pred in predictors:
        col = pred["col"]
        ptype = pred.get("type", "numeric")
        if ptype == "numeric":
            try:
                arr = np.asarray([float(r[col]) for r in valid_rows], dtype=float)
            except (TypeError, ValueError) as exc:
                raise ValueError(f"Predictor '{col}' contains non-numeric values; mark it as Categorical instead.") from exc
            design_cols.append(arr)
            col_names.append(col)
            col_meta.append({"source_col": col, "is_dummy": False, "level": None, "reference": None})
            predictor_specs[col] = {
                "type": "numeric",
                "min": float(np.min(arr)),
                "max": float(np.max(arr)),
                "mean": float(np.mean(arr)),
            }
        elif ptype == "categorical":
            raw_cats = [str(r[col]).strip() for r in valid_rows]
            levels = sorted(set(raw_cats))
            if len(levels) < 2:
                raise ValueError(f"Categorical predictor '{col}' has fewer than 2 distinct categories.")
            ref = str(pred.get("reference") or levels[0]).strip()
            if ref not in levels:
                ref = levels[0]
            non_ref = [lv for lv in levels if lv != ref]
            dummy_names = []
            for lv in non_ref:
                arr = np.asarray([1.0 if val == lv else 0.0 for val in raw_cats], dtype=float)
                d_name = f"{col}: {lv}"
                design_cols.append(arr)
                col_names.append(d_name)
                col_meta.append({"source_col": col, "is_dummy": True, "level": lv, "reference": ref})
                dummy_names.append(d_name)
            predictor_specs[col] = {
                "type": "categorical",
                "levels": levels,
                "reference": ref,
                "non_ref": non_ref,
                "dummy_terms": dummy_names,
            }
        else:
            raise ValueError(f"Unknown predictor type '{ptype}' for '{col}'.")

    X_mat = np.column_stack(design_cols)
    return X_mat, y, col_names, col_meta, predictor_specs


def analyze_multiple_regression(
    rows: list[dict[str, Any]],
    y_col: str,
    predictors: list[dict[str, Any]],
    alpha: float = 0.05,
    predict_input: dict[str, Any] | None = None,
    contrast: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Lecture 10: Multiple Linear Regression with auto k-1 dummies, predictions & category contrasts."""
    X_mat, y, col_names, col_meta, predictor_specs = _build_design_from_rows(rows, y_col, predictors)
    ols = _fit_ols_matrix(X_mat, y, col_names, col_meta, alpha=alpha)

    coefs = ols["coefficients"]
    eq_parts = [f"{coefs[0]['coef']:.4f}"]
    for c in coefs[1:]:
        sign = "+" if c["coef"] >= 0 else "-"
        eq_parts.append(f"{sign} {abs(c['coef']):.4f}·({c['term']})")
    equation = f"Ŷ ({y_col}) = " + " ".join(eq_parts)

    # Natural-language interpretations
    interpretations = []
    for c in coefs[1:]:
        sig_txt = "statistically significant" if c["significant"] else "NOT statistically significant"
        if c["is_dummy"]:
            interpretations.append(
                f"{c['term']} (ref: {c['reference']}): predicted {y_col} is {c['coef']:+.4f} compared to "
                f"'{c['reference']}', holding all other variables constant (p = {c['p_value']:.4f}, {sig_txt})."
            )
        else:
            interpretations.append(
                f"{c['term']}: a 1-unit increase changes predicted {y_col} by {c['coef']:+.4f}, "
                f"holding all other variables constant (p = {c['p_value']:.4f}, {sig_txt})."
            )

    # Prediction if requested
    prediction = None
    if predict_input is not None:
        x_vec = [1.0]
        extrap_warnings = []
        for c in coefs[1:]:
            src = c["source_col"]
            spec = predictor_specs[src]
            if spec["type"] == "numeric":
                val = float(predict_input[src])
                x_vec.append(val)
                if val < spec["min"] or val > spec["max"]:
                    extrap_warnings.append(
                        f"{src} = {val} is outside observed range [{spec['min']}, {spec['max']}] (extrapolation!)."
                    )
            else:
                chosen = str(predict_input.get(src, spec["reference"])).strip()
                x_vec.append(1.0 if chosen == c["level"] else 0.0)
        x_arr = np.asarray(x_vec, dtype=float)
        beta_arr = np.asarray([c["coef"] for c in coefs], dtype=float)
        y_hat = float(x_arr @ beta_arr)
        var_mean = float(x_arr @ ols["cov_beta"] @ x_arr)
        ci_half = ols["t_crit"] * math.sqrt(max(0.0, var_mean))
        pi_half = ols["t_crit"] * math.sqrt(max(0.0, ols["anova"]["residual"]["ms"] + var_mean))
        prediction = {
            "y_hat": y_hat,
            "is_extrapolation": len(extrap_warnings) > 0,
            "extrapolation_warnings": extrap_warnings,
            "ci_mean_lower": y_hat - ci_half,
            "ci_mean_upper": y_hat + ci_half,
            "pi_ind_lower": y_hat - pi_half,
            "pi_ind_upper": y_hat + pi_half,
        }

    # Non-reference category contrast b_A - b_B (Slide 32)
    contrast_result = None
    if contrast is not None:
        col = contrast["col"]
        lvl_a = str(contrast["level_a"]).strip()
        lvl_b = str(contrast["level_b"]).strip()
        if col in predictor_specs and predictor_specs[col]["type"] == "categorical":
            c_vec = np.zeros(len(coefs), dtype=float)
            for idx, c in enumerate(coefs):
                if c["source_col"] == col and c["is_dummy"]:
                    if c["level"] == lvl_a:
                        c_vec[idx] += 1.0
                    if c["level"] == lvl_b:
                        c_vec[idx] -= 1.0
            beta_arr = np.asarray([c["coef"] for c in coefs], dtype=float)
            diff = float(c_vec @ beta_arr)
            se_diff = math.sqrt(max(0.0, float(c_vec @ ols["cov_beta"] @ c_vec)))
            t_stat = (diff / se_diff) if se_diff > 0 else 0.0
            p_val = float(2.0 * stats.t.sf(abs(t_stat), df=ols["df_res"])) if se_diff > 0 else 1.0
            contrast_result = {
                "col": col,
                "level_a": lvl_a,
                "level_b": lvl_b,
                "diff": diff,
                "se": se_diff,
                "t_stat": t_stat,
                "p_value": p_val,
                "significant": p_val <= alpha,
            }

    return {
        "y_col": y_col,
        "n": ols["n"],
        "p": ols["p"],
        "alpha": alpha,
        "multiple_r": ols["multiple_r"],
        "r_square": ols["r_square"],
        "adj_r_square": ols["adj_r_square"],
        "std_error": ols["std_error"],
        "equation": equation,
        "anova": ols["anova"],
        "coefficients": coefs,
        "predictor_specs": predictor_specs,
        "interpretations": interpretations,
        "prediction": prediction,
        "contrast": contrast_result,
    }


def select_variables(
    rows: list[dict[str, Any]],
    y_col: str,
    predictors: list[dict[str, Any]],
    method: str = "backward",
    alpha: float = 0.05,
) -> dict[str, Any]:
    """
    Lecture 10 Slides 42-44: Backward Elimination or Forward Selection
    over the expanded design columns at significance threshold alpha.
    """
    X_mat, y, col_names, col_meta, predictor_specs = _build_design_from_rows(rows, y_col, predictors)
    m = len(col_names)
    steps: list[dict[str, Any]] = []

    if method == "backward":
        active = list(range(m))
        step_num = 1
        while active:
            sub_X = X_mat[:, active]
            sub_names = [col_names[i] for i in active]
            sub_meta = [col_meta[i] for i in active]
            fit = _fit_ols_matrix(sub_X, y, sub_names, sub_meta, alpha=alpha)
            pred_coefs = fit["coefficients"][1:]
            worst_pos = max(range(len(pred_coefs)), key=lambda i: pred_coefs[i]["p_value"])
            worst = pred_coefs[worst_pos]
            if worst["p_value"] >= alpha:
                steps.append(
                    {
                        "step": step_num,
                        "action": f"Remove '{worst['term']}' (p = {worst['p_value']:.4f} ≥ {alpha})",
                        "r_square": fit["r_square"],
                        "adj_r_square": fit["adj_r_square"],
                        "variables": sub_names,
                    }
                )
                active.pop(worst_pos)
                step_num += 1
            else:
                steps.append(
                    {
                        "step": step_num,
                        "action": f"Stop — all remaining variables have p < {alpha}",
                        "r_square": fit["r_square"],
                        "adj_r_square": fit["adj_r_square"],
                        "variables": sub_names,
                    }
                )
                break
        if not active:
            final_fit = _fit_ols_matrix(np.empty((len(y), 0)), y, [], [], alpha=alpha)
        else:
            final_fit = _fit_ols_matrix(
                X_mat[:, active],
                y,
                [col_names[i] for i in active],
                [col_meta[i] for i in active],
                alpha=alpha,
            )

    elif method == "forward":
        active = []
        remaining = list(range(m))
        step_num = 1
        while remaining:
            candidates = []
            for idx in remaining:
                trial = active + [idx]
                fit = _fit_ols_matrix(
                    X_mat[:, trial],
                    y,
                    [col_names[i] for i in trial],
                    [col_meta[i] for i in trial],
                    alpha=alpha,
                )
                added_coef = fit["coefficients"][-1]
                candidates.append((added_coef["p_value"], idx, fit))
            best_p, best_idx, best_fit = min(candidates, key=lambda t: t[0])
            if best_p < alpha:
                active.append(best_idx)
                remaining.remove(best_idx)
                steps.append(
                    {
                        "step": step_num,
                        "action": f"Add '{col_names[best_idx]}' (p = {best_p:.4f} < {alpha})",
                        "r_square": best_fit["r_square"],
                        "adj_r_square": best_fit["adj_r_square"],
                        "variables": [col_names[i] for i in active],
                    }
                )
                step_num += 1
            else:
                steps.append(
                    {
                        "step": step_num,
                        "action": f"Stop — best candidate '{col_names[best_idx]}' has p = {best_p:.4f} ≥ {alpha}",
                        "r_square": best_fit["r_square"],
                        "adj_r_square": best_fit["adj_r_square"],
                        "variables": [col_names[i] for i in active],
                    }
                )
                break
        if not active:
            final_fit = _fit_ols_matrix(np.empty((len(y), 0)), y, [], [], alpha=alpha)
        else:
            final_fit = _fit_ols_matrix(
                X_mat[:, active],
                y,
                [col_names[i] for i in active],
                [col_meta[i] for i in active],
                alpha=alpha,
            )
    else:
        raise ValueError("method must be 'backward' or 'forward'.")

    return {
        "method": method,
        "alpha": alpha,
        "selected_terms": [c["term"] for c in final_fit["coefficients"][1:]],
        "steps": steps,
        "final_model": {
            "n": final_fit["n"],
            "p": final_fit["p"],
            "multiple_r": final_fit["multiple_r"],
            "r_square": final_fit["r_square"],
            "adj_r_square": final_fit["adj_r_square"],
            "std_error": final_fit["std_error"],
            "anova": final_fit["anova"],
            "coefficients": final_fit["coefficients"],
        },
    }
