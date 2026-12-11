"""Offline Course Concepts, Definitions, Formulas & Exam Rules Reference (Lectures 1–12)."""

from __future__ import annotations

REFERENCE_ITEMS = [
    {
        "id": "l1-variables",
        "lecture": "L1: Descriptive Statistics",
        "title": "Variable Types (Qualitative vs Quantitative)",
        "summary": "Qualitative = labels (Nominal: no natural order like Gender, Blood type; Ordinal: natural order like Education level, Low/Med/High). Quantitative = numbers (Discrete: countable integers like number of students; Continuous: measurable on a scale like Height, Weight, Time).",
        "keywords": ["nominal", "ordinal", "discrete", "continuous", "qualitative", "quantitative"],
    },
    {
        "id": "l1-stats-branches",
        "lecture": "L1: Descriptive Statistics",
        "title": "Descriptive vs Inferential Statistics & Bessel's Correction",
        "summary": "Descriptive statistics summarizes observed samples (numbers & charts) without generalizing beyond them. Inferential statistics uses samples to draw conclusions about populations. Sample variance divides by n−1 (Bessel's correction) because dividing by n underestimates population variability.",
        "keywords": ["descriptive", "inferential", "bessel", "n-1", "population", "sample"],
    },
    {
        "id": "l1-shape",
        "lecture": "L1: Descriptive Statistics",
        "title": "Skewness, Kurtosis & Outliers",
        "summary": "Right/Positive skew (>0): long right tail, Mean > Median > Mode. Left/Negative skew (<0): long left tail, Mean < Median < Mode. Kurtosis (Excel KURT = excess kurtosis): >0 Leptokurtic (peaked, heavy tails); ≈0 Mesokurtic (normal); <0 Platykurtic (flat, light tails). Outliers fall below Q1 − 1.5×IQR or above Q3 + 1.5×IQR. Subtracting/adding a constant shifts Mean/Median/Mode by that constant, leaving SD and Variance unchanged.",
        "keywords": ["skewness", "kurtosis", "leptokurtic", "platykurtic", "mesokurtic", "outlier", "iqr", "constant"],
    },
    {
        "id": "l2-uncertainty",
        "lecture": "L2: Uncertainties & Probability",
        "title": "Aleatory vs Epistemic Uncertainty",
        "summary": "Aleatory (intrinsic) uncertainty arises from inherent randomness (dice rolls, natural genetic variation, future wind gusts) and cannot be reduced by more data/better models. Epistemic uncertainty arises from lack of knowledge and CAN be reduced: Modelling uncertainty (deliberate simplification, lack of knowledge, out-of-scope application) & Statistical uncertainty (sampling uncertainty from finite n, measurement bias/errors, probabilistic model choice).",
        "keywords": ["aleatory", "epistemic", "sampling", "modelling", "measurement", "intrinsic"],
    },
    {
        "id": "l2-interpretations",
        "lecture": "L2: Uncertainties & Probability",
        "title": "Classical, Frequentist & Bayesian Probability",
        "summary": "Classical: equally likely outcomes (m/n, e.g. fair die/cards). Frequentist: long-run relative frequency limit as n → ∞ (objective, requires repeatable trials; cannot directly assign probability to a unique future event). Bayesian: degree of belief in [0, 1] combining prior knowledge with new evidence via Bayes' theorem.",
        "keywords": ["classical", "frequentist", "bayesian", "prior", "posterior"],
    },
    {
        "id": "l3-axioms",
        "lecture": "L3: Probability Theory",
        "title": "Kolmogorov Axioms, Set Operations & Conditional Rules",
        "summary": "Axioms: P(A) ≥ 0; P(Ω) = 1; P(⋃Ai) = ∑P(Ai) for disjoint events. Implication A ⊆ B ⇒ P(A) ≤ P(B) (Monotonicity). De Morgan: (A∪B)' = A'∩B', (A∩B)' = A'∪B'. Independent: P(A|B)=P(A) and P(A∩B)=P(A)P(B). Mutually exclusive events with P>0 are ALWAYS statistically dependent! Total prob: P(B)=∑P(B|Ci)P(Ci). Bayes: P(Ci|B)=P(B|Ci)P(Ci)/P(B).",
        "keywords": ["kolmogorov", "de morgan", "monotonicity", "independent", "mutually exclusive", "bayes", "total probability"],
    },
    {
        "id": "l4-discrete",
        "lecture": "L4: Discrete Random Variables",
        "title": "PMF, CDF, Expected Value & Binomial",
        "summary": "Valid PMF requires f(x) ≥ 0 and ∑f(x) = 1. CDF F(x) = P(X ≤ x) is a non-decreasing step function jumping by f(x_i) at each outcome. P(X=x) = F(x)−F(x−); P(X≥x) = 1−F(x−); P(a≤X≤b) = F(b)−F(a−). Binomial X~Bin(n,p): n independent Bernoulli(p) trials, E[X]=np, Var(X)=np(1−p).",
        "keywords": ["pmf", "cdf", "binomial", "bernoulli", "expected value", "step function"],
    },
    {
        "id": "l5-continuous",
        "lecture": "L5: Continuous RVs & CLT",
        "title": "PDF/CDF, Linear Combinations & Central Limit Theorem",
        "summary": "For continuous RVs, P(X=x)=0 always, and PDF f(x) CAN exceed 1 as long as f(x)≥0 and ∫f(x)dx = 1. Linearity: E[∑a_i X_i + b] = ∑a_i E[X_i] + b (ALWAYS holds, no independence needed). Variance: Var(∑a_i X_i + b) = ∑a_i² Var(X_i) (requires INDEPENDENCE; constants vanish). CLT: For i.i.d. sample mean X̄_n, E[X̄_n]=μ, Var(X̄_n)=σ²/n, and standardized Z=(X̄_n−μ)/(σ/√n) → N(0,1) as n grows (the individual X_i do NOT become normal!). Student's t replaces σ with s_n (df = n−1) and has heavier tails.",
        "keywords": ["pdf", "cdf", "uniform", "exponential", "lognormal", "linear combination", "clt", "central limit", "student"],
    },
    {
        "id": "l6-one-sample",
        "lecture": "L6: One-Sample Hypothesis Testing",
        "title": "One-Sample t-Test, Confidence Intervals & Errors",
        "summary": "Tests H0: μ = μ0 vs H1: μ ≠ μ0 via t = (x̄−μ0)/(s/√n), df = n−1 (assumes random sample & normal population). Reject H0 if p ≤ α (or |t| ≥ t_crit, or μ0 is OUTSIDE the (1−α) CI). CI = x̄ ± t_{α/2, n−1}·(s/√n) is a range of plausible values for true population mean μ. Higher CL → wider CI (less precision). Type I error = rejecting true H0 (risk α); Type II error = failing to reject false H0 (risk β).",
        "keywords": ["one-sample", "confidence interval", "type i", "type ii", "margin of error", "plausible"],
    },
    {
        "id": "l7-two-sample",
        "lecture": "L7: Two-Sample Hypothesis Testing",
        "title": "Independent Welch vs Paired t-Test & Practical Significance",
        "summary": "Independent samples (two unrelated groups): Welch's t-test (Excel rounds Welch-Satterthwaite df to nearest integer). Dependent/paired samples (same subjects before/after, twins, left vs right eye): Paired t-test (df = n−1) on D_i = X_1i − X_2i. Statistical significance (small p) does NOT imply practical importance (e.g. 0.87% difference with large n), nor does a significant paired mean difference mean every individual improved.",
        "keywords": ["welch", "paired", "independent", "dependent", "practical importance", "statistical significance"],
    },
    {
        "id": "l8-anova",
        "lecture": "L8: Three or More Samples (ANOVA)",
        "title": "One-Way ANOVA, FWER & Bonferroni Post-Hoc",
        "summary": "Why not many t-tests? m = k(k−1)/2 pairwise tests inflate Family-Wise Error Rate: FWER = 1 − (1−α)^m. One-Way ANOVA tests H0: μ1 = μ2 = ... = μk vs H1: at least one mean differs (right-tailed F-test, df1=k−1, df2=N−k). Rejecting H0 only tells us AT LEAST ONE mean differs, NOT which ones or that all differ! If ANOVA is significant (p ≤ α), run m pairwise Welch t-tests comparing two-tail p-values against α_adj = α/m. If ANOVA is NOT significant, STOP.",
        "keywords": ["anova", "fwer", "bonferroni", "post-hoc", "f-test", "between", "within"],
    },
    {
        "id": "l9-simple-reg",
        "lecture": "L9: Regression Analysis Part 1",
        "title": "Correlation r, Simple OLS, R² & Extrapolation",
        "summary": "Pearson r ∈ [−1, 1] measures linear strength & direction (|r| ≈ 0.5–0.7 moderate, ≥0.7–0.9 strong). Statistical significance of r (p-value) depends on BOTH |r| and sample size n. Correlation ≠ causation (watch for confounders). OLS minimizes ∑D² where D = Y − Ŷ. R² = SS_Reg/SS_Total (= r² in simple regression) is the proportion of Y variance explained by X. Avoid extrapolation outside [min(X), max(X)] and do not predict with non-significant models (p > α). Swapping X and Y keeps r identical but changes the regression equation.",
        "keywords": ["correlation", "pearson", "r2", "coefficient of determination", "causation", "extrapolation", "residual"],
    },
    {
        "id": "l10-multi-reg",
        "lecture": "L10: Regression Analysis Part 2",
        "title": "Multiple Regression, Adjusted R², Dummies & Selection",
        "summary": "Each slope b_j is the change in predicted Y per +1 unit in X_j HOLDING ALL OTHER IVs CONSTANT. Adjusted R² penalizes adding predictors (can decrease, unlike R²). Categorical IV with k categories needs k−1 dummy (0/1) variables; omitted category = reference baseline; each dummy coef compares that category to reference, and comparing two non-reference categories is b_A − b_B. Selection balances p-values (Forward Selection / Backward Elimination), Adjusted R², and scientific relevance.",
        "keywords": ["adjusted r2", "dummy", "reference category", "forward", "backward", "holding constant", "overfitting"],
    },
    {
        "id": "l11-l12-props",
        "lecture": "L11–12: Proportions (1 & 2 Samples)",
        "title": "Z-Tests & CIs for One and Two Proportions",
        "summary": "1-Proportion H0: p = p0 requires np0 ≥ 5 AND n(1−p0) ≥ 5 (using p0 in SE = √(p0(1−p0)/n)). 1-Proportion CI uses p̂ ± z_{α/2}√(p̂(1−p̂)/n) and checks n·p̂ ≥ 5 and n(1−p̂) ≥ 5; if x=0, normal CI collapses to (0,0) which is invalid—a reasonable CI is (0, positive). 2-Proportion H0: p1 = p2 requires independent samples AND n_i p̂_i ≥ 5 and n_i(1−p̂_i) ≥ 5 in BOTH groups individually, using pooled proportion p̂_pool = (x1+x2)/(n1+n2).",
        "keywords": ["proportion", "pooled", "normal approximation", "np0", "z-test", "collapsed"],
    },
]
