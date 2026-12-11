"""Exhaustive verification suite asserting Excel-parity across ALL 12 course lectures."""

from __future__ import annotations

import math
import pytest

from backend.formatting import excel_round_int, round_half_up
from backend.stats.anova import analyze_one_way_anova, compute_fwer
from backend.stats.continuous import (
    analyze_clt,
    analyze_custom_pdf,
    analyze_linear_combination,
    analyze_parametric,
)
from backend.stats.descriptive import analyze_descriptive
from backend.stats.discrete import analyze_binomial, analyze_custom_discrete
from backend.stats.hypothesis_one import analyze_one_sample
from backend.stats.hypothesis_two import paired_two_sample_ttest, welch_two_sample_ttest
from backend.stats.probability import (
    check_set_expressions,
    solve_bayes_partitions,
    solve_diagnostic_test,
    solve_three_union,
    solve_two_events,
)
from backend.stats.proportions import (
    analyze_one_proportion,
    analyze_two_proportions,
    solve_one_proportion_reverse,
)
from backend.stats.regression import (
    analyze_multiple_regression,
    analyze_simple_regression,
    select_variables,
)


def test_exact_half_up_rounding():
    assert round_half_up(3.14159, 2) == "3.14"
    assert round_half_up(8.276, 2) == "8.28"
    assert round_half_up(12.994, 2) == "12.99"
    assert round_half_up(5.995, 2) == "6.00"
    assert round_half_up(-0.0001, 3) == "0.000"
    assert excel_round_int(17.7936) == 18
    assert excel_round_int(47.3604) == 47
    assert excel_round_int(97.9998) == 98
    assert excel_round_int(7.3892) == 7


def test_lecture1_slides_and_exercises():
    # Slide 13, 18, 24, 33: Diabetes Age (n=20)
    ages = [66, 50, 64, 63, 59, 68, 71, 67, 67, 56, 30, 72, 49, 61, 70, 72, 68, 70, 73, 67]
    res = analyze_descriptive(
        [{"name": "Age", "values": ages}],
        percentiles=[80, 75, 50, 25, 10],
        percentrank_targets=[65, 70.2],
    )["datasets"][0]
    assert round_half_up(res["mean"], 2) == "63.15"
    assert round_half_up(res["standard_error"], 2) == "2.33"
    assert res["median"] == 67.0
    assert res["modes"]["modes"] == [67.0]
    assert round_half_up(res["sample_variance"], 2) == "108.13"
    assert round_half_up(res["sample_std"], 2) == "10.40"
    assert round_half_up(res["pop_variance"], 1) == "102.7"
    assert round_half_up(res["pop_std"], 1) == "10.1"
    assert round_half_up(res["skewness"], 2) == "-1.98"
    assert round_half_up(res["kurtosis"], 2) == "4.57"
    assert res["range"] == 43.0
    assert res["min"] == 30.0
    assert res["max"] == 73.0
    assert res["sum"] == 1263.0
    assert [round_half_up(p["value"], 1) for p in res["percentiles"]] == [
        "70.2",
        "70.0",
        "67.0",
        "60.5",
        "49.9",
    ]
    assert round_half_up(res["percent_ranks"][0]["percent_rank"], 1) == "39.5"
    assert round_half_up(res["percent_ranks"][1]["percent_rank"], 1) == "80.0"

    # Ex 1: Class A (bimodal) & Class B
    cls_a = [156, 175, 189, 165, 160, 154, 158, 170, 171, 169, 180, 175, 172, 169, 162]
    cls_b = [185, 175, 169, 182, 179, 163, 191, 182, 180, 174, 161, 180, 176, 174, 182, 173]
    ex1 = analyze_descriptive([{"name": "A", "values": cls_a}, {"name": "B", "values": cls_b}])["datasets"]
    assert round_half_up(ex1[0]["mean"], 1) == "168.3"
    assert round_half_up(ex1[0]["median"], 1) == "169.0"
    assert ex1[0]["modes"]["modes"] == [169.0, 175.0]
    assert round_half_up(ex1[1]["mean"], 1) == "176.6"
    assert round_half_up(ex1[1]["median"], 1) == "177.5"
    assert ex1[1]["modes"]["modes"] == [182.0]

    # Ex 2, 3, 4
    ex2 = analyze_descriptive([{"name": "Ex2", "values": [20, 26, 40, 36, 23, 42, 35, 24, 30]}])["datasets"][0]
    assert round_half_up(ex2["mean"], 2) == "30.67"
    ex3a = analyze_descriptive([{"name": "3a", "values": [713, 300, 618, 595, 311, 401, 292]}])["datasets"][0]
    ex3b = analyze_descriptive([{"name": "3b", "values": [684, 764, 656, 702, 856, 1133, 1132, 1303]}])["datasets"][0]
    assert ex3a["median"] == 401.0
    assert ex3b["median"] == 810.0

    ex4a = analyze_descriptive([{"name": "4a", "values": [8, 9, 9, 14, 8, 8, 10, 7, 6, 9, 7, 8, 10, 14, 11, 8, 14, 11]}])["datasets"][0]
    ex4b = analyze_descriptive([{"name": "4b", "values": [110, 731, 1031, 84, 20, 118, 1162, 1977, 103, 752]}])["datasets"][0]
    assert ex4a["modes"]["modes"] == [8.0]
    assert ex4b["modes"]["has_mode"] is False

    # Ex 7: Brand A vs Brand B
    ex7 = analyze_descriptive([
        {"name": "Brand A", "values": [10, 60, 50, 30, 40, 20]},
        {"name": "Brand B", "values": [35, 45, 30, 35, 40, 25]},
    ])
    assert ex7["datasets"][0]["sample_variance"] == 350.0
    assert round_half_up(ex7["datasets"][0]["sample_std"], 1) == "18.7"
    assert ex7["datasets"][1]["sample_variance"] == 50.0
    assert round_half_up(ex7["datasets"][1]["sample_std"], 1) == "7.1"
    assert ex7["comparison"]["least_variable"] == "Brand B"

    # Ex 13, 14, 15
    ex13 = analyze_descriptive([{"name": "Ex13", "values": [18, 15, 12, 6, 8, 2, 3, 5, 20, 10]}], percentrank_targets=[12])["datasets"][0]
    assert round_half_up(ex13["percent_ranks"][0]["percent_rank"], 0) == "67"
    ex14 = analyze_descriptive([{"name": "Ex14", "values": [15, 13, 6, 5, 12, 50, 22, 18]}])["datasets"][0]
    assert ex14["q1"] == 10.5
    assert ex14["q2"] == 14.0
    assert ex14["q3"] == 19.0
    ex15 = analyze_descriptive([{"name": "Ex15", "values": [78, 91, 91, 94, 74, 23, 63, 22, 78, 89]}])["datasets"][0]
    assert round_half_up(ex15["skewness"], 2) == "-1.28"


def test_lectures_2_and_3_probability_and_bayes():
    # Set equivalence L2 Ex 5 & L3 Set 3 Ex 1-3
    s1 = check_set_expressions("((A ∩ B) ∪ A')'", ["A ∩ B'", "A ∪ B"])
    assert s1["comparisons"][0]["equivalent"] is True
    assert s1["comparisons"][1]["equivalent"] is False

    s2 = check_set_expressions("B ∩ (A' ∪ (A ∩ C))", ["B ∩ (A' ∪ C)", "(B ∩ A') ∪ (B ∩ C)"])
    assert s2["comparisons"][0]["equivalent"] is True
    assert s2["comparisons"][1]["equivalent"] is True

    # Two-event rules L3 Slide 20-23, Set 1 Ex 8, Ex 12, Set 2 Ex 2
    r1 = solve_two_events(p_a=0.3, p_b=0.4, p_a_and_b=0.1)
    assert math.isclose(r1["p_a_or_b"], 0.6, abs_tol=1e-9)
    assert math.isclose(r1["p_a_and_not_b"], 0.2, abs_tol=1e-9)
    assert math.isclose(r1["p_not_a_or_not_b"], 0.9, abs_tol=1e-9)

    r_ex8 = solve_two_events(p_a=2 / 3, p_b=1 / 6, p_a_and_b=1 / 9)
    assert math.isclose(r_ex8["p_not_a_and_not_b"], 5 / 18, abs_tol=1e-9)

    r_set2 = solve_two_events(p_a=0.35, p_b=0.25, p_a_and_b=0.15)
    assert math.isclose(r_set2["p_not_a_and_not_b"], 0.55, abs_tol=1e-9)

    r_3 = solve_three_union(0.5, 0.4, 0.3, 0.2, 0.1, 0.1, 0.05)
    assert math.isclose(r_3["p_union"], 0.85, abs_tol=1e-9)

    # Bayes flood risk L3 Slide 47 & 52 (exact sum: 0.4*0.2 + 0.35*0.4 + 0.25*0.7 = 0.395)
    bayes_flood = solve_bayes_partitions([
        {"label": "Low", "prior": 0.4, "likelihood": 0.2},
        {"label": "Medium", "prior": 0.35, "likelihood": 0.4},
        {"label": "High", "prior": 0.25, "likelihood": 0.7},
    ])
    assert math.isclose(bayes_flood["p_evidence"], 0.395, abs_tol=1e-9)
    assert round_half_up(bayes_flood["rows"][0]["posterior_given_b"], 3) == "0.203"
    assert round_half_up(bayes_flood["rows"][1]["posterior_given_b"], 3) == "0.354"
    assert round_half_up(bayes_flood["rows"][2]["posterior_given_b"], 3) == "0.443"

    # COVID Anna & Bo + L3 Set 1 Ex 20
    anna = solve_diagnostic_test(0.20, 0.90, 0.90)
    assert round_half_up(anna["ppv"], 2) == "0.69"
    bo = solve_diagnostic_test(0.80, 0.90, 0.90)
    assert round_half_up(bo["ppv"], 2) == "0.97"
    ex20 = solve_diagnostic_test(0.01, 0.98, 0.95)
    assert round_half_up(ex20["ppv"], 4) == "0.1653"

    # L3 Set 2 Ex 10: Night shift
    shifts = solve_bayes_partitions([
        {"label": "Day", "prior": 0.50, "likelihood": 0.05},
        {"label": "Evening", "prior": 0.30, "likelihood": 0.10},
        {"label": "Night", "prior": 0.20, "likelihood": 0.20},
    ])
    assert math.isclose(shifts["p_evidence"], 0.095, abs_tol=1e-9)
    assert shifts["most_likely_given_evidence"] == "Night"


def test_lecture4_discrete_and_binomial():
    # Slide 21 Rainy days
    rain = analyze_custom_discrete(
        mode="pmf",
        rows=[{"x": 0, "p": 0.2}, {"x": 1, "p": 0.3}, {"x": 2, "p": 0.25}, {"x": 3, "p": 0.15}, {"x": 4, "p": 0.07}, {"x": 5, "p": 0.03}],
        query_x=2,
        interval_a=2,
        interval_b=4,
    )
    assert rain["is_valid"] is True
    assert round_half_up(rain["mean"], 2) == "1.68"
    assert round_half_up(rain["variance"], 2) == "1.70"
    assert math.isclose(rain["point_query"]["p_eq"], 0.25, abs_tol=1e-9)
    assert math.isclose(rain["interval_query"]["p_a_le_x_le_b"], 0.47, abs_tol=1e-9)

    # Set 2 Ex 2 CDF to PMF
    proj = analyze_custom_discrete(
        mode="cdf",
        rows=[{"x": 0, "p": 1 / 3}, {"x": 0.5, "p": 0.5}, {"x": 0.75, "p": 1.0}],
    )
    assert math.isclose(proj["mean"], 11 / 24, abs_tol=1e-9)
    assert math.isclose(proj["variance"], 65 / 576, abs_tol=1e-9)
    assert round_half_up(proj["std"], 3) == "0.336"

    # Set 3 Ex 1 invalid negative PMF
    bad = analyze_custom_discrete(
        mode="pmf",
        rows=[{"x": 0, "p": 9 / 22}, {"x": 1, "p": 8 / 22}, {"x": 2, "p": -1 / 22}, {"x": 3, "p": 6 / 22}],
    )
    assert bad["is_valid"] is False

    # Set 4 Ex 3 Y = X^2 transformation
    trans = analyze_custom_discrete(
        mode="pmf",
        rows=[{"x": -1, "p": 0.25}, {"x": 0, "p": 0.125}, {"x": 1, "p": 0.125}, {"x": 2, "p": 0.5}],
        transform_type="square",
    )
    y_tbl = {r["x"]: r["pmf"] for r in trans["transformed"]["table"]}
    assert math.isclose(y_tbl[0.0], 1 / 8, abs_tol=1e-9)
    assert math.isclose(y_tbl[1.0], 3 / 8, abs_tol=1e-9)
    assert math.isclose(y_tbl[4.0], 1 / 2, abs_tol=1e-9)

    # Binomial: Greenhouse (n=100, p=0.03) & Set 3 Ex 9-10
    gh = analyze_binomial(n=100, p=0.03, k=5, interval_a=5, interval_b=10)
    assert round_half_up(gh["point_query"]["p_eq"], 3) == "0.101"
    assert round_half_up(gh["point_query"]["p_gt"], 3) == "0.081"
    assert round_half_up(gh["interval_query"]["p_a_le_x_le_b"], 3) == "0.182"
    assert gh["mean"] == 3.0

    ex9 = analyze_binomial(n=25, p=0.08, k=2)
    assert round_half_up(ex9["point_query"]["p_le"], 2) == "0.68"
    ex10 = analyze_binomial(n=20, p=0.15, k=3)
    assert round_half_up(ex10["point_query"]["p_le"], 2) == "0.65"


def test_lecture5_continuous_and_clt():
    # Custom PDF: Ex 4 (3*x^2/8 on [0, 2]) and Ex 3 invalid
    bad_pdf = analyze_custom_pdf("2", 0.0, 1.0)
    assert bad_pdf["is_valid"] is False

    ex4 = analyze_custom_pdf("3*x^2/8", 0.0, 2.0, x_query=1.0, quantile_p=0.25)
    assert ex4["is_valid"] is True
    assert round_half_up(ex4["point_query"]["p_le"], 3) == "0.125"
    assert round_half_up(ex4["quantile_query"]["x_p"], 2) == "1.26"
    assert round_half_up(ex4["mean"], 2) == "1.50"
    assert round_half_up(ex4["std"], 3) == "0.387"

    # Slide 10 exponential custom PDF [0, inf)
    wind = analyze_custom_pdf("0.2*exp(-0.2*x)", 0.0, None, x_query=6.0, interval_a=3.0, interval_b=8.0)
    assert wind["is_valid"] is True
    assert round_half_up(wind["interval_query"]["p_between"], 3) == "0.347"
    assert round_half_up(wind["point_query"]["p_le"], 3) == "0.699"

    # Ex 5 Uniform(-0.1, 0.1)
    unif = analyze_parametric("uniform", {"a": -0.1, "b": 0.1}, x_query=0.01, interval_a=-0.01, interval_b=0.02, quantile_p=0.98)
    assert round_half_up(unif["point_query"]["p_le"], 2) == "0.55"
    assert round_half_up(unif["interval_query"]["p_between"], 2) == "0.15"
    assert round_half_up(unif["quantile_query"]["x_left"], 3) == "0.096"
    assert round_half_up(unif["std"], 4) == "0.0577"

    # Ex 6 Normal(50, var=25): exact unrounded diff is 0.919243 - 0.344578 = 0.574665 -> 0.5747
    norm = analyze_parametric("normal", {"mu": 50, "variance": 25}, x_query=57, interval_a=48, interval_b=57, quantile_p=0.90)
    assert round_half_up(norm["point_query"]["p_le"], 4) == "0.9192"
    assert round_half_up(norm["interval_query"]["p_between"], 4) == "0.5747"
    assert round_half_up(norm["quantile_query"]["x_left"], 2) == "56.41"

    # Ex 8: 90th percentile across 4 distributions (E=10, Var=100)
    u8 = analyze_parametric("uniform", {"a": 10 - math.sqrt(300), "b": 10 + math.sqrt(300)}, quantile_p=0.90)
    n8 = analyze_parametric("normal", {"mu": 10, "sigma": 10}, quantile_p=0.90)
    e8 = analyze_parametric("exponential", {"lambda": 0.1}, quantile_p=0.90)
    l8 = analyze_parametric("lognormal", {"mu_y": math.log(10) - 0.5 * math.log(2), "sigma_y": math.sqrt(math.log(2))}, quantile_p=0.90)
    assert round_half_up(u8["quantile_query"]["x_left"], 2) == "23.86"
    assert round_half_up(n8["quantile_query"]["x_left"], 2) == "22.82"
    assert round_half_up(e8["quantile_query"]["x_left"], 2) == "23.03"
    assert round_half_up(l8["quantile_query"]["x_left"], 2) == "20.55"

    # Ex 7 Linear combination + CLT
    bill = analyze_linear_combination(
        [
            {"label": "X1", "coeff": 2, "mean": 40, "dispersion": 16, "is_std": False},
            {"label": "X2", "coeff": 0.5, "mean": 30, "dispersion": 25, "is_std": False},
        ],
        constant_b=100,
    )
    assert bill["mean"] == 195.0
    assert bill["variance"] == 70.25
    assert round_half_up(bill["std"], 2) == "8.38"

    clt = analyze_clt(mu=50, dispersion=10, is_variance=False, n=25, xbar_query=54)
    assert clt["se"] == 2.0
    assert clt["z_obs"] == 2.0


def test_lecture6_one_sample():
    # Oranges case study
    oranges = [1989, 2015, 1962, 2013, 1983, 1989, 1992, 2011, 1958, 2023, 1980, 1977, 1994, 2017, 2001]
    res_o = analyze_one_sample(values=oranges, mu0=2000, alpha=0.05)
    assert res_o["df"] == 14
    assert round_half_up(res_o["test"]["stat_obs"], 3) == "-1.252"
    assert round_half_up(res_o["test"]["p_two_tail"], 4) == "0.2311"
    assert round_half_up(res_o["test"]["crit_two_tail"], 4) == "2.1448"
    assert round_half_up(res_o["ci_active"]["lower"], 2) == "1982.64"
    assert round_half_up(res_o["ci_active"]["upper"], 2) == "2004.56"
    assert res_o["test"]["decision"] == "fail_to_reject"

    # Ex 1 & 2 Email checks
    emails = [5460, 5900, 6090, 6310, 7160, 8440, 9930]
    res_e = analyze_one_sample(values=emails, mu0=5475, alpha=0.05, confidence_level=0.99)
    assert res_e["df"] == 6
    assert round_half_up(res_e["test"]["stat_obs"], 6) == "2.573712"
    assert round_half_up(res_e["test"]["p_two_tail"], 6) == "0.042124"
    assert round_half_up(res_e["ci_active"]["lower"], 1) == "4785.0"
    assert round_half_up(res_e["ci_active"]["upper"], 1) == "9297.9"
    assert res_e["test"]["multi_alpha"][1]["decision"] == "reject"  # alpha=0.05
    assert res_e["test"]["multi_alpha"][2]["decision"] == "fail_to_reject"  # alpha=0.01

    # Ex 3 Salaries
    sal = [22800, 23000, 23200, 23300, 23400, 23500, 23600, 23700, 23900, 24100]
    res_s = analyze_one_sample(values=sal, mu0=24000, alpha=0.05)
    assert res_s["df"] == 9
    assert round_half_up(res_s["test"]["stat_obs"], 5) == "-4.37096"
    assert round_half_up(res_s["test"]["p_two_tail"], 6) == "0.001795"
    assert res_s["test"]["decision"] == "reject"

    # Ex 5 Bicycles (n=50)
    bikes = [
        5.2, 5.9, 5.2, 5.4, 6.3, 5.5, 6.9, 5.2, 5.8, 6.3,
        7.0, 5.9, 6.0, 4.5, 5.1, 6.2, 6.1, 5.6, 6.4, 5.2,
        4.4, 4.5, 6.8, 5.8, 5.1, 5.7, 7.4, 4.3, 6.5, 5.2,
        5.2, 4.2, 5.7, 6.4, 5.5, 5.8, 6.5, 5.0, 4.9, 5.6,
        4.4, 5.4, 6.3, 5.1, 7.3, 5.9, 5.0, 4.0, 5.5, 5.3,
    ]
    res_b = analyze_one_sample(values=bikes)
    assert math.isclose(res_b["mean"], 5.608, abs_tol=1e-12)
    assert round_half_up(res_b["std"], 8) == "0.80046925"
    assert round_half_up(res_b["ci_table"][0]["lower"], 2) == "5.42"
    assert round_half_up(res_b["ci_table"][0]["upper"], 2) == "5.80"
    assert round_half_up(res_b["ci_table"][1]["lower"], 2) == "5.38"
    assert round_half_up(res_b["ci_table"][1]["upper"], 2) == "5.84"
    assert round_half_up(res_b["ci_table"][2]["lower"], 2) == "5.30"
    assert round_half_up(res_b["ci_table"][2]["upper"], 2) == "5.91"


def test_lecture7_two_sample_excel_parity():
    # Slide 21 Cars
    cars = welch_two_sample_ttest(
        [3, 4, 3, 2, 2, 3, 4, 6, 5, 4],
        [3, 3, 2, 2, 1, 2, 3, 5, 4, 3],
        "Closed",
        "Open",
    )
    assert cars["df"] == 18
    assert round_half_up(cars["t_stat"], 3) == "1.488"
    assert round_half_up(cars["p_two_tail"], 3) == "0.154"
    assert round_half_up(cars["t_crit_two_tail"], 3) == "2.101"

    # Ex 1 Humidity (Excel rounded df=47 verified to 9 decimals)
    city_a = [68.5, 68.9, 69.4, 69.8, 70.3, 70.7, 71.1, 71.6, 72.0, 72.5, 72.9, 73.3, 73.8, 74.2, 74.7, 75.1, 75.5, 76.0, 76.4, 76.9, 77.3, 72.9, 72.9, 72.9, 72.9]
    city_b = [70.7, 74.7, 66.3, 70.2, 69.7, 73.7, 71.2, 71.2, 71.2, 75.2, 71.7, 68.7, 72.7, 74.2, 66.8, 75.6, 76.1, 67.2, 69.2, 71.2, 68.2, 67.7, 72.2, 71.2, 73.2]
    hum = welch_two_sample_ttest(city_a, city_b, "City A", "City B", alpha=0.05)
    assert hum["df"] == 47
    assert round_half_up(hum["t_stat"], 9) == "2.264386655"
    assert round_half_up(hum["p_one_tail"], 9) == "0.014102266"
    assert round_half_up(hum["t_crit_one_tail"], 9) == "1.677926722"
    assert round_half_up(hum["p_two_tail"], 9) == "0.028204532"
    assert round_half_up(hum["t_crit_two_tail"], 9) == "2.011740514"

    # Ex 6 Yogurt (Excel rounded df=98 verified to 9 decimals)
    brand1 = [1136, 1151, 1161, 1171, 1143, 1140, 1152, 1162, 1172, 1148, 1142, 1153, 1163, 1173, 1153, 1144, 1154, 1164, 1174, 1158, 1145, 1155, 1165, 1175, 1162, 1146, 1156, 1166, 1176, 1167, 1147, 1157, 1167, 1178, 1172, 1148, 1158, 1168, 1180, 1177, 1149, 1159, 1169, 1184, 1182, 1150, 1160, 1170, 1138, 1160]
    brand2 = [1143, 1134, 1144, 1154, 1164, 1148, 1135, 1145, 1155, 1165, 1153, 1136, 1146, 1156, 1166, 1158, 1137, 1147, 1157, 1168, 1162, 1138, 1148, 1158, 1170, 1167, 1139, 1149, 1159, 1174, 1172, 1140, 1150, 1160, 1128, 1126, 1141, 1151, 1161, 1133, 1130, 1142, 1152, 1162, 1138, 1132, 1143, 1153, 1163, 1150]
    yog = welch_two_sample_ttest(brand1, brand2, "Brand 1", "Brand 2")
    assert yog["df"] == 98
    assert round_half_up(yog["t_stat"], 9) == "4.014073038"
    assert round_half_up(yog["p_two_tail"], 9) == "0.000116866"
    assert round_half_up(yog["t_crit_two_tail"], 9) == "1.984467455"
    assert round_half_up(yog["pct_diff_vs_2"], 2) == "0.87"

    # Ex 3 Long jump paired t-test (negative t Stat, upper-tail p_one_tail!)
    before_lj = [3.7, 3.3, 3.2, 4.0, 4.2, 4.2, 4.7, 3.7, 5.0, 4.5, 4.0, 3.0, 2.7, 3.2, 3.2, 4.7, 4.0, 4.2, 4.2, 3.8]
    after_lj = [4.0, 3.7, 3.2, 3.7, 4.7, 4.3, 4.7, 4.0, 5.0, 4.8, 4.2, 3.3, 2.8, 3.0, 3.0, 4.7, 4.3, 4.5, 4.5, 4.0]
    lj = paired_two_sample_ttest(before_lj, after_lj, "Before", "After")
    assert lj["df"] == 19
    assert round_half_up(lj["pearson_correlation"], 9) == "0.946864377"
    assert round_half_up(lj["t_stat"], 9) == "-2.997000562"
    assert round_half_up(lj["p_one_tail"], 9) == "0.003705386"
    assert round_half_up(lj["p_two_tail"], 9) == "0.007410772"
    assert round_half_up(lj["t_crit_two_tail"], 9) == "2.093024054"


def test_lecture8_anova_and_bonferroni():
    fwer5 = compute_fwer(5, 0.05)
    assert fwer5["m"] == 10
    assert fwer5["alpha_adjusted"] == 0.005
    assert round_half_up(fwer5["fwer"], 3) == "0.401"

    # Ex 1 Fertilizer (critical check: Fert 1 vs Fert 3 uses df=7 -> p=0.0512 > 0.0167)
    fert = analyze_one_way_anova([
        {"name": "Fertilizer 1", "values": [10, 12, 9, 15, 13]},
        {"name": "Fertilizer 2", "values": [6, 8, 3, 0, 2]},
        {"name": "Fertilizer 3", "values": [5, 9, 12, 8, 4]},
    ])
    btw = fert["anova_table"]["between"]
    assert round_half_up(btw["f"], 2) == "9.17"
    assert round_half_up(btw["p_value"], 4) == "0.0038"
    assert fert["anova_significant"] is True
    p13 = fert["pairwise"][1]
    assert p13["df"] == 7
    assert round_half_up(p13["p_two_tail"], 4) == "0.0512"
    assert p13["significant_bonferroni"] is False
    assert fert["pairwise"][0]["significant_bonferroni"] is True

    # Ex 3 Danish regions (5 groups, 10 pairwise tests)
    regions = analyze_one_way_anova([
        {"name": "Hovedstaden", "values": [68, 75, 95, 85, 84, 88, 85, 75]},
        {"name": "Sjælland", "values": [78, 79, 65, 67, 60, 79, 57, 74]},
        {"name": "Syddanmark", "values": [89, 87, 75, 65, 84, 92, 84, 72]},
        {"name": "Midtjylland", "values": [58, 70, 67, 66, 68, 68, 60, 71]},
        {"name": "Nordjylland", "values": [57, 65, 78, 88, 67, 77, 72, 69]},
    ])
    assert round_half_up(regions["anova_table"]["between"]["f"], 3) == "5.643"
    assert round_half_up(regions["anova_table"]["between"]["p_value"], 6) == "0.001297"
    sig_pairs = [(p["group1"], p["group2"]) for p in regions["pairwise"] if p["significant_bonferroni"]]
    assert sig_pairs == [("Hovedstaden", "Midtjylland"), ("Syddanmark", "Midtjylland")]


def test_lecture9_and_10_regression():
    # L9 Ex 1 Alcohol
    alc = analyze_simple_regression([1, 2, 3, 4, 5], [0.18, 0.32, 0.58, 0.65, 0.91], "Alcohol", "BAC", predict_x=[4.2])
    assert round_half_up(alc["r_signed"], 3) == "0.989"
    assert round_half_up(alc["r_square"], 3) == "0.977"
    assert round_half_up(alc["intercept"], 3) == "-0.009"
    assert round_half_up(alc["slope"], 3) == "0.179"
    assert round_half_up(alc["predictions"][0]["y_hat"], 3) == "0.743"
    assert alc["predictions"][0]["is_extrapolation"] is False

    # L9 Ex 4 Absences (signed r negative, Multiple R positive)
    hrs = [0, 1, 1, 2, 3, 3, 4, 5, 5, 6, 7, 8, 8, 9, 10, 11, 12, 13, 14, 16]
    scores = [92, 95, 85, 88, 82, 90, 73, 79, 66, 72, 66, 67, 57, 60, 52, 55, 41, 44, 36, 30]
    abs_reg = analyze_simple_regression(hrs, scores, "Hours", "Score")
    assert round_half_up(abs_reg["r_signed"], 3) == "-0.975"
    assert round_half_up(abs_reg["multiple_r"], 3) == "0.975"
    assert round_half_up(abs_reg["r_square"], 3) == "0.951"

    # L9 Ex 5 Gamers extrapolation
    gamers = analyze_simple_regression(
        [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023],
        [2.03, 2.17, 2.33, 2.49, 2.64, 2.81, 2.96, 3.09, 3.22],
        "Year",
        "Players",
        predict_x=[2040],
    )
    assert round_half_up(gamers["r_signed"], 9) == "0.999424882"
    assert round_half_up(gamers["predictions"][0]["y_hat"], 1) == "5.8"
    assert gamers["predictions"][0]["is_extrapolation"] is True

    # L10 Ex 1 Smoking + Biking -> Heart disease
    rows_l10 = [
        {"HeartDisease": 2.3, "Smoking": 12, "Biking": 22},
        {"HeartDisease": 3.9, "Smoking": 18, "Biking": 8},
        {"HeartDisease": 5.7, "Smoking": 22, "Biking": 18},
        {"HeartDisease": 4.7, "Smoking": 25, "Biking": 12},
        {"HeartDisease": 7.8, "Smoking": 29, "Biking": 25},
        {"HeartDisease": 8.8, "Smoking": 32, "Biking": 7},
        {"HeartDisease": 6.5, "Smoking": 35, "Biking": 20},
        {"HeartDisease": 8.7, "Smoking": 38, "Biking": 14},
        {"HeartDisease": 11.3, "Smoking": 41, "Biking": 6},
        {"HeartDisease": 12.0, "Smoking": 44, "Biking": 19},
        {"HeartDisease": 8.9, "Smoking": 47, "Biking": 10},
        {"HeartDisease": 10.4, "Smoking": 50, "Biking": 24},
        {"HeartDisease": 11.7, "Smoking": 53, "Biking": 9},
        {"HeartDisease": 10.6, "Smoking": 56, "Biking": 16},
        {"HeartDisease": 14.0, "Smoking": 60, "Biking": 5},
    ]
    mr = analyze_multiple_regression(
        rows_l10,
        y_col="HeartDisease",
        predictors=[{"col": "Smoking", "type": "numeric"}, {"col": "Biking", "type": "numeric"}],
    )
    assert round_half_up(mr["multiple_r"], 3) == "0.924"
    assert round_half_up(mr["r_square"], 3) == "0.853"
    assert round_half_up(mr["adj_r_square"], 3) == "0.828"
    assert round_half_up(mr["std_error"], 3) == "1.379"
    assert round_half_up(mr["coefficients"][0]["coef"], 3) == "1.260"
    assert round_half_up(mr["coefficients"][1]["coef"], 3) == "0.208"
    assert round_half_up(mr["coefficients"][2]["coef"], 3) == "-0.038"

    # Backward & Forward variable selection on L10 Ex 1 (drops Biking, keeps Smoking)
    bw = select_variables(rows_l10, "HeartDisease", [{"col": "Smoking", "type": "numeric"}, {"col": "Biking", "type": "numeric"}], method="backward")
    fw = select_variables(rows_l10, "HeartDisease", [{"col": "Smoking", "type": "numeric"}, {"col": "Biking", "type": "numeric"}], method="forward")
    assert bw["selected_terms"] == ["Smoking"]
    assert fw["selected_terms"] == ["Smoking"]

    # Categorical dummy coding + non-reference contrast
    cat_rows = [
        {"Y": 10.2, "X": 1, "Group": "Low"},
        {"Y": 12.1, "X": 2, "Group": "Low"},
        {"Y": 14.0, "X": 3, "Group": "Low"},
        {"Y": 20.1, "X": 1, "Group": "Med"},
        {"Y": 22.3, "X": 2, "Group": "Med"},
        {"Y": 24.0, "X": 3, "Group": "Med"},
        {"Y": 30.0, "X": 1, "Group": "High"},
        {"Y": 32.1, "X": 2, "Group": "High"},
        {"Y": 34.2, "X": 3, "Group": "High"},
    ]
    cat_mr = analyze_multiple_regression(
        cat_rows,
        y_col="Y",
        predictors=[{"col": "X", "type": "numeric"}, {"col": "Group", "type": "categorical", "reference": "Low"}],
        predict_input={"X": 5, "Group": "High"},
        contrast={"col": "Group", "level_a": "High", "level_b": "Med"},
    )
    assert math.isclose(cat_mr["contrast"]["diff"], 10.0, abs_tol=0.2)
    assert cat_mr["prediction"]["is_extrapolation"] is True


def test_lectures_11_and_12_proportions():
    # L11 GTA VI
    gta = analyze_one_proportion(n=100, x=11, p0=0.07, alpha=0.05)
    assert round_half_up(gta["test"]["z_obs"], 3) == "1.568"
    assert round_half_up(gta["test"]["p_two_tail"], 3) == "0.117"
    assert round_half_up(gta["confidence_interval"]["lower_percent"], 1) == "4.9"
    assert round_half_up(gta["confidence_interval"]["upper_percent"], 1) == "17.1"

    # L11 Set 1 Ex 7 Rotten apples raw labels
    apples = ["G", "R", "G", "G", "R", "G", "G", "G", "R", "G", "R", "G", "G", "R", "G", "G", "G", "G", "R", "G"]
    app_res = analyze_one_proportion(raw_labels=apples, success_label="R", confidence_level=0.99)
    assert app_res["x"] == 6 and app_res["n"] == 20
    assert round_half_up(app_res["confidence_interval"]["lower"], 4) == "0.0361"
    assert round_half_up(app_res["confidence_interval"]["upper"], 4) == "0.5639"

    # L11 Set 1 Ex 8 Medical strips (assumption FAIL)
    strips = analyze_one_proportion(n=25, x=3, p0=0.02, alpha=0.05)
    assert strips["test"]["assumptions_met"] is False

    # L11 Set 1 Ex 10 & Set 2 Ex 4 Reverse solvers
    rev_cl = solve_one_proportion_reverse("missing_cl", p_hat=0.62, n=400, ci_bound=0.668)
    assert round_half_up(rev_cl["confidence_percent"], 0) == "95"
    rev_n = solve_one_proportion_reverse("missing_n", p0=0.05, p_hat=0.084, p_value=0.0404)
    assert rev_n["n_ceil"] == 173

    # L12 Two Proportions: Set 1 Ex 5 & Ex 6
    ex5_2p = analyze_two_proportions(n1=75, x1=55, n2=70, x2=39, alpha=0.05)
    assert ex5_2p["assumptions_met"] is True
    assert round_half_up(ex5_2p["z_obs"], 2) == "2.22"
    assert round_half_up(ex5_2p["p_two_tail"], 3) == "0.026"
    assert ex5_2p["decision"] == "reject"

    ex6_2p = analyze_two_proportions(n1=150, x1=4, n2=100, x2=8, alpha=0.05)
    assert ex6_2p["assumptions_met"] is False
