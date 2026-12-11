"""Pydantic request schemas for all SDU Statistics & Data Analysis endpoints."""

from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field


class TextParseRequest(BaseModel):
    raw: str
    allow_fraction: bool = True


class NamedDataset(BaseModel):
    name: str = "Sample"
    values: list[float]


class DescriptiveRequest(BaseModel):
    datasets: list[NamedDataset]
    percentiles: list[float] = Field(default_factory=list)
    percentrank_targets: list[float] = Field(default_factory=list)
    confidence_level: float = 0.95
    bin_width: float | None = None
    num_bins: int | None = None


class TwoEventsRequest(BaseModel):
    p_a: float | None = None
    p_b: float | None = None
    p_a_and_b: float | None = None
    p_a_or_b: float | None = None
    p_a_given_b: float | None = None
    p_b_given_a: float | None = None
    p_a_and_not_b: float | None = None
    p_not_a_and_b: float | None = None
    independent: bool = False
    mutually_exclusive: bool = False


class ThreeUnionRequest(BaseModel):
    p_a: float
    p_b: float
    p_c: float
    p_ab: float
    p_ac: float
    p_bc: float
    p_abc: float


class SetCheckRequest(BaseModel):
    target_expr: str
    candidates: list[str] = Field(default_factory=list)


class BayesPartitionItem(BaseModel):
    label: str
    prior: float
    likelihood: float


class BayesRequest(BaseModel):
    mode: Literal["partitions", "diagnostic", "direct"] = "partitions"
    partitions: list[BayesPartitionItem] = Field(default_factory=list)
    prevalence: float | None = None
    sensitivity: float | None = None
    specificity: float | None = None
    p_a: float | None = None
    p_b_given_a: float | None = None
    p_b: float | None = None


class DiscreteRow(BaseModel):
    x: float
    p: float


class CustomDiscreteRequest(BaseModel):
    mode: Literal["pmf", "cdf"] = "pmf"
    rows: list[DiscreteRow]
    query_x: float | None = None
    interval_a: float | None = None
    interval_b: float | None = None
    transform_type: Literal["none", "linear", "square"] = "none"
    transform_a: float = 1.0
    transform_b: float = 0.0


class BinomialRequest(BaseModel):
    n: int
    p: float
    k: int | None = None
    interval_a: int | None = None
    interval_b: int | None = None
    quantile_prob: float | None = None


class ParametricContinuousRequest(BaseModel):
    distribution: Literal["normal", "std_normal", "uniform", "exponential", "lognormal", "student_t"]
    params: dict[str, float] = Field(default_factory=dict)
    x_query: float | None = None
    interval_a: float | None = None
    interval_b: float | None = None
    quantile_p: float | None = None


class CustomPDFRequest(BaseModel):
    expr: str
    lower: float
    upper: float | None = None
    x_query: float | None = None
    interval_a: float | None = None
    interval_b: float | None = None
    quantile_p: float | None = None


class LinearComboTerm(BaseModel):
    label: str = "X"
    coeff: float = 1.0
    mean: float
    dispersion: float
    is_std: bool = False


class LinearComboRequest(BaseModel):
    terms: list[LinearComboTerm]
    constant_b: float = 0.0
    assume_normal: bool = False
    query_x: float | None = None
    interval_a: float | None = None
    interval_b: float | None = None
    quantile_p: float | None = None


class CLTRequest(BaseModel):
    mu: float
    dispersion: float
    is_variance: bool = False
    n: int
    xbar_query: float | None = None
    interval_a: float | None = None
    interval_b: float | None = None
    quantile_p: float | None = None


class OneSampleRequest(BaseModel):
    values: list[float] | None = None
    summary_mean: float | None = None
    summary_std: float | None = None
    summary_var: float | None = None
    summary_n: int | None = None
    mu0: float | None = None
    alpha: float = 0.05
    tail: Literal["two", "right", "left"] = "two"
    test_type: Literal["t", "z"] = "t"
    confidence_level: float | None = None


class WelchTwoSampleRequest(BaseModel):
    values1: list[float] | None = None
    values2: list[float] | None = None
    name1: str = "Group 1"
    name2: str = "Group 2"
    mean1: float | None = None
    var1: float | None = None
    std1: float | None = None
    n1: int | None = None
    mean2: float | None = None
    var2: float | None = None
    std2: float | None = None
    n2: int | None = None
    d0: float = 0.0
    alpha: float = 0.05
    tail: Literal["two", "right", "left"] = "two"


class PairedTwoSampleRequest(BaseModel):
    values1: list[float] | None = None
    values2: list[float] | None = None
    name1: str = "Before / Sample 1"
    name2: str = "After / Sample 2"
    summary_mean_d: float | None = None
    summary_sd_d: float | None = None
    summary_n: int | None = None
    d0: float = 0.0
    alpha: float = 0.05
    tail: Literal["two", "right", "left"] = "two"


class AnovaRequest(BaseModel):
    groups: list[NamedDataset]
    alpha: float = 0.05


class FwerRequest(BaseModel):
    k: int
    alpha: float = 0.05


class SimpleRegressionRequest(BaseModel):
    x_name: str = "X"
    y_name: str = "Y"
    x_values: list[float]
    y_values: list[float]
    alpha: float = 0.05
    predict_x: list[float] = Field(default_factory=list)


class PredictorSpec(BaseModel):
    col: str
    type: Literal["numeric", "categorical"] = "numeric"
    reference: str | None = None


class ContrastSpec(BaseModel):
    col: str
    level_a: str
    level_b: str


class MultipleRegressionRequest(BaseModel):
    rows: list[dict[str, Any]]
    y_col: str
    predictors: list[PredictorSpec]
    alpha: float = 0.05
    predict_input: dict[str, Any] | None = None
    contrast: ContrastSpec | None = None


class VariableSelectionRequest(BaseModel):
    rows: list[dict[str, Any]]
    y_col: str
    predictors: list[PredictorSpec]
    method: Literal["backward", "forward"] = "backward"
    alpha: float = 0.05


class OneProportionRequest(BaseModel):
    n: int | None = None
    x: int | None = None
    p_hat_input: float | None = None
    raw_labels: list[str] | None = None
    success_label: str | None = None
    p0: float | None = None
    alpha: float = 0.05
    confidence_level: float | None = None
    tail: Literal["two", "right", "left"] = "two"


class OneProportionReverseRequest(BaseModel):
    mode: Literal["missing_cl", "missing_n", "z_lookup"]
    p_hat: float | None = None
    n: int | None = None
    ci_bound: float | None = None
    p0: float | None = None
    p_value: float | None = None
    z_obs: float | None = None
    alpha: float | None = None


class TwoProportionsRequest(BaseModel):
    n1: int
    n2: int
    x1: int | None = None
    x2: int | None = None
    p1_input: float | None = None
    p2_input: float | None = None
    alpha: float = 0.05
    tail: Literal["two", "right", "left"] = "two"
