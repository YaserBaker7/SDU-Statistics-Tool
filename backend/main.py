"""FastAPI application entrypoint serving /api/* and the offline built React frontend."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .excel_io import parse_excel_file, parse_numeric_list
from .models import (
    AnovaRequest,
    BayesRequest,
    BinomialRequest,
    CLTRequest,
    CustomDiscreteRequest,
    CustomPDFRequest,
    DescriptiveRequest,
    FwerRequest,
    LinearComboRequest,
    MultipleRegressionRequest,
    OneProportionRequest,
    OneProportionReverseRequest,
    OneSampleRequest,
    PairedTwoSampleRequest,
    ParametricContinuousRequest,
    SetCheckRequest,
    SimpleRegressionRequest,
    TextParseRequest,
    ThreeUnionRequest,
    TwoEventsRequest,
    TwoProportionsRequest,
    VariableSelectionRequest,
    WelchTwoSampleRequest,
)
from .reference_data import REFERENCE_ITEMS
from .stats.anova import analyze_one_way_anova, compute_fwer
from .stats.continuous import (
    analyze_clt,
    analyze_custom_pdf,
    analyze_linear_combination,
    analyze_parametric,
)
from .stats.descriptive import analyze_descriptive
from .stats.discrete import analyze_binomial, analyze_custom_discrete
from .stats.hypothesis_one import analyze_one_sample
from .stats.hypothesis_two import paired_two_sample_ttest, welch_two_sample_ttest
from .stats.probability import (
    check_set_expressions,
    solve_bayes_direct,
    solve_bayes_partitions,
    solve_diagnostic_test,
    solve_three_union,
    solve_two_events,
)
from .stats.proportions import (
    analyze_one_proportion,
    analyze_two_proportions,
    solve_one_proportion_reverse,
)
from .stats.regression import (
    analyze_multiple_regression,
    analyze_simple_regression,
    select_variables,
)

app = FastAPI(title="SDU Statistics & Data Analysis Exam Tool", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _run(fn, *args, **kwargs) -> Any:
    try:
        return fn(*args, **kwargs)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Calculation error: {exc}") from exc


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "mode": "offline-local"}


@app.get("/api/reference")
def get_reference() -> dict[str, Any]:
    return {"items": REFERENCE_ITEMS}


@app.post("/api/excel/parse")
async def api_excel_parse(
    file: UploadFile = File(...),
    has_header: str | None = Form(default=None),
) -> dict[str, Any]:
    content = await file.read()
    hdr: bool | None = None
    if has_header is not None:
        if has_header.lower() == "true":
            hdr = True
        elif has_header.lower() == "false":
            hdr = False
    return _run(parse_excel_file, content, file.filename or "upload.xlsx", hdr)


@app.post("/api/text/parse")
def api_text_parse(req: TextParseRequest) -> dict[str, Any]:
    values = _run(parse_numeric_list, req.raw, req.allow_fraction)
    return {"values": values, "count": len(values)}


@app.post("/api/descriptive")
def api_descriptive(req: DescriptiveRequest) -> dict[str, Any]:
    return _run(
        analyze_descriptive,
        [d.model_dump() for d in req.datasets],
        req.percentiles,
        req.percentrank_targets,
        req.confidence_level,
        req.bin_width,
        req.num_bins,
    )


@app.post("/api/probability/two-events")
def api_two_events(req: TwoEventsRequest) -> dict[str, Any]:
    return _run(solve_two_events, **req.model_dump())


@app.post("/api/probability/three-union")
def api_three_union(req: ThreeUnionRequest) -> dict[str, Any]:
    return _run(solve_three_union, **req.model_dump())


@app.post("/api/probability/set-check")
def api_set_check(req: SetCheckRequest) -> dict[str, Any]:
    return _run(check_set_expressions, req.target_expr, req.candidates)


@app.post("/api/probability/bayes")
def api_bayes(req: BayesRequest) -> dict[str, Any]:
    if req.mode == "partitions":
        return _run(solve_bayes_partitions, [p.model_dump() for p in req.partitions])
    if req.mode == "diagnostic":
        if req.prevalence is None or req.sensitivity is None or req.specificity is None:
            raise HTTPException(status_code=400, detail="Provide prevalence, sensitivity, and specificity.")
        return _run(solve_diagnostic_test, req.prevalence, req.sensitivity, req.specificity)
    if req.mode == "direct":
        if req.p_a is None or req.p_b_given_a is None or req.p_b is None:
            raise HTTPException(status_code=400, detail="Provide P(A), P(B|A), and P(B).")
        return _run(solve_bayes_direct, req.p_a, req.p_b_given_a, req.p_b)
    raise HTTPException(status_code=400, detail=f"Unknown mode '{req.mode}'.")


@app.post("/api/discrete/custom")
def api_discrete_custom(req: CustomDiscreteRequest) -> dict[str, Any]:
    return _run(
        analyze_custom_discrete,
        req.mode,
        [r.model_dump() for r in req.rows],
        req.query_x,
        req.interval_a,
        req.interval_b,
        None if req.transform_type == "none" else req.transform_type,
        req.transform_a,
        req.transform_b,
    )


@app.post("/api/discrete/binomial")
def api_discrete_binomial(req: BinomialRequest) -> dict[str, Any]:
    return _run(
        analyze_binomial,
        req.n,
        req.p,
        req.k,
        req.interval_a,
        req.interval_b,
        req.quantile_prob,
    )


@app.post("/api/continuous/parametric")
def api_continuous_parametric(req: ParametricContinuousRequest) -> dict[str, Any]:
    return _run(
        analyze_parametric,
        req.distribution,
        req.params,
        req.x_query,
        req.interval_a,
        req.interval_b,
        req.quantile_p,
    )


@app.post("/api/continuous/custom-pdf")
def api_continuous_custom(req: CustomPDFRequest) -> dict[str, Any]:
    return _run(
        analyze_custom_pdf,
        req.expr,
        req.lower,
        req.upper,
        req.x_query,
        req.interval_a,
        req.interval_b,
        req.quantile_p,
    )


@app.post("/api/continuous/linear-combo")
def api_continuous_linear_combo(req: LinearComboRequest) -> dict[str, Any]:
    return _run(
        analyze_linear_combination,
        [t.model_dump() for t in req.terms],
        req.constant_b,
        req.assume_normal,
        req.query_x,
        req.interval_a,
        req.interval_b,
        req.quantile_p,
    )


@app.post("/api/continuous/clt")
def api_continuous_clt(req: CLTRequest) -> dict[str, Any]:
    return _run(
        analyze_clt,
        req.mu,
        req.dispersion,
        req.is_variance,
        req.n,
        req.xbar_query,
        req.interval_a,
        req.interval_b,
        req.quantile_p,
    )


@app.post("/api/hypothesis/one-sample")
def api_one_sample(req: OneSampleRequest) -> dict[str, Any]:
    return _run(analyze_one_sample, **req.model_dump())


@app.post("/api/hypothesis/two-sample/welch")
def api_two_sample_welch(req: WelchTwoSampleRequest) -> dict[str, Any]:
    return _run(welch_two_sample_ttest, **req.model_dump())


@app.post("/api/hypothesis/two-sample/paired")
def api_two_sample_paired(req: PairedTwoSampleRequest) -> dict[str, Any]:
    return _run(paired_two_sample_ttest, **req.model_dump())


@app.post("/api/anova")
def api_anova(req: AnovaRequest) -> dict[str, Any]:
    return _run(analyze_one_way_anova, [g.model_dump() for g in req.groups], req.alpha)


@app.post("/api/anova/fwer")
def api_anova_fwer(req: FwerRequest) -> dict[str, Any]:
    return _run(compute_fwer, req.k, req.alpha)


@app.post("/api/regression/simple")
def api_regression_simple(req: SimpleRegressionRequest) -> dict[str, Any]:
    return _run(
        analyze_simple_regression,
        req.x_values,
        req.y_values,
        req.x_name,
        req.y_name,
        req.alpha,
        req.predict_x,
    )


@app.post("/api/regression/multiple")
def api_regression_multiple(req: MultipleRegressionRequest) -> dict[str, Any]:
    return _run(
        analyze_multiple_regression,
        req.rows,
        req.y_col,
        [p.model_dump() for p in req.predictors],
        req.alpha,
        req.predict_input,
        req.contrast.model_dump() if req.contrast else None,
    )


@app.post("/api/regression/select")
def api_regression_select(req: VariableSelectionRequest) -> dict[str, Any]:
    return _run(
        select_variables,
        req.rows,
        req.y_col,
        [p.model_dump() for p in req.predictors],
        req.method,
        req.alpha,
    )


@app.post("/api/proportions/one")
def api_one_proportion(req: OneProportionRequest) -> dict[str, Any]:
    return _run(analyze_one_proportion, **req.model_dump())


@app.post("/api/proportions/one/reverse")
def api_one_proportion_reverse(req: OneProportionReverseRequest) -> dict[str, Any]:
    return _run(solve_one_proportion_reverse, **req.model_dump())


@app.post("/api/proportions/two")
def api_two_proportions(req: TwoProportionsRequest) -> dict[str, Any]:
    return _run(analyze_two_proportions, **req.model_dump())


# Serve production React bundle if built
_BASE_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent))
DIST_DIR = _BASE_DIR / "frontend" / "dist"
if DIST_DIR.is_dir():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(
            str(DIST_DIR / "index.html"),
            headers={"Cache-Control": "no-store, no-cache, must-revalidate"},
        )
