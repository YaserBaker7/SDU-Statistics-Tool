import React, { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { NAV_ITEMS, SolverId } from './Layout';

const DESCRIPTIONS: Partial<Record<SolverId, string>> = {
  descriptive: 'Mean, Median, Mode(s), SD/Var (Sample & Pop), PERCENTILE.INC, PERCENTRANK.INC, Outliers, Skewness, Kurtosis, Histogram',
  probability: '2-Event solver (Union, Intersection, Conditionals, Independence) + 3-Event Union + Set Expression Equivalence Checker',
  bayes: 'Law of Total Probability & Bayes updating across multi-scenario partitions, diagnostic tests, or direct formulas',
  discrete: 'Custom PMF/CDF validator & calculator (with Y = aX+b / X² transforms) + Binomial & Bernoulli (BINOM.DIST / INV)',
  continuous: 'Normal, Std Normal, Uniform, Exponential (+ Inv CDF), Log-Normal, Student-t + Custom PDF Integrator & Quantile Solver',
  clt: 'Linear combination E[Y], Var(Y), SD(Y) + Central Limit Theorem sample mean distribution & probabilities',
  'one-sample': 'Native One-Sample t-Test & z-Test (raw or summary stats) + simultaneous 90% / 95% / 99% Confidence Intervals',
  'two-sample': 'Independent Welch t-Test (exact Excel rounded integer df!) & Paired t-Test with difference summary',
  anova: 'One-Way ANOVA + FWER calculator + automatic Bonferroni pairwise Welch t-tests (exact Excel parity)',
  'simple-reg': 'Simple OLS, signed Pearson r & Multiple R, R², ANOVA, Scatter/Residual plot, Prediction with Extrapolation & CI/PI',
  'multi-reg': 'Multi-column Excel upload, auto k−1 dummies, non-reference contrasts, Forward & Backward selection, Predictions',
  'one-prop': 'One-proportion Z-test, CI, raw label counter, assumption checks, plus reverse solvers for missing CL or sample size n',
  'two-prop': 'Two-proportion pooled Z-test with 4-way normality check (np̂ ≥ 5, n(1−p̂) ≥ 5) and CI for p₁ − p₂',
};

export function HomePicker({ onSelect }: { onSelect: (id: SolverId) => void }) {
  const [goal, setGoal] = useState<'mean' | 'prop' | 'rel' | 'prob' | null>(null);
  const [samples, setSamples] = useState<'one' | 'two_indep' | 'two_paired' | 'three_plus' | null>(null);

  const recommend = (): { id: SolverId; title: string; reason: string } | null => {
    if (goal === 'prob') return { id: 'bayes', title: 'Probability / Bayes / Distributions', reason: 'Use Probability & Sets (L2–3), Bayes (L3), Discrete (L4), or Continuous (L5).' };
    if (goal === 'rel') return { id: 'simple-reg', title: 'Simple or Multiple Regression (L9–10)', reason: 'Use Simple Regression for 1 predictor X → Y, or Multiple Regression for ≥2 predictors or categorical dummies.' };
    if (goal === 'prop') {
      if (samples === 'one') return { id: 'one-prop', title: 'One Proportion (L11)', reason: 'Z-test against p₀, CI for p, or reverse solve for n / confidence level.' };
      return { id: 'two-prop', title: 'Two Proportions (L12)', reason: 'Pooled Z-test comparing p₁ vs p₂ across two independent samples.' };
    }
    if (goal === 'mean') {
      if (samples === 'one') return { id: 'one-sample', title: 'One-Sample t-Test & CI (L6)', reason: 'Compare 1 sample mean against μ₀ or compute 90/95/99% confidence intervals.' };
      if (samples === 'two_indep') return { id: 'two-sample', title: 'Two-Sample Welch t-Test (L7)', reason: 'Compare 2 unrelated groups (Welch unequal-variance t-test with Excel rounded df).' };
      if (samples === 'two_paired') return { id: 'two-sample', title: 'Paired Two-Sample t-Test (L7)', reason: 'Compare 2 measurements on the same subjects/pairs (before vs after).' };
      if (samples === 'three_plus') return { id: 'anova', title: 'One-Way ANOVA + Bonferroni Post-Hoc (L8)', reason: 'Compare ≥3 independent group means, then run Bonferroni pairwise Welch t-tests if significant.' };
    }
    return null;
  };

  const rec = recommend();

  return (
    <div className="space-y-6">
      {/* Quick Decision Helper */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 to-white p-5 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-bold text-indigo-900">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          Quick Exam Wizard: Which Solver Do I Need?
        </div>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div>
            <div className="text-xs font-semibold text-slate-600 mb-2">1. What is the question about?</div>
            <div className="flex flex-wrap gap-2">
              {[
                { k: 'mean', l: 'Comparing Means / CI' },
                { k: 'prop', l: 'Proportions / % / Counts' },
                { k: 'rel', l: 'Correlation / Regression' },
                { k: 'prob', l: 'Probabilities / Distributions' },
              ].map((opt) => (
                <button
                  key={opt.k}
                  type="button"
                  onClick={() => {
                    setGoal(opt.k as typeof goal);
                    setSamples(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    goal === opt.k
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  {opt.l}
                </button>
              ))}
            </div>
          </div>

          {(goal === 'mean' || goal === 'prop') && (
            <div>
              <div className="text-xs font-semibold text-slate-600 mb-2">2. How many samples / groups?</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSamples('one')}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    samples === 'one' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  1 Sample vs Target
                </button>
                <button
                  type="button"
                  onClick={() => setSamples('two_indep')}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    samples === 'two_indep' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  2 Independent Groups
                </button>
                {goal === 'mean' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSamples('two_paired')}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                        samples === 'two_paired' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      2 Paired / Before-After
                    </button>
                    <button
                      type="button"
                      onClick={() => setSamples('three_plus')}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                        samples === 'three_plus' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      3+ Groups (ANOVA)
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {rec && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-white p-3.5">
            <div>
              <div className="text-sm font-bold text-indigo-700">{rec.title}</div>
              <div className="text-xs text-slate-600 mt-0.5">{rec.reason}</div>
            </div>
            <button
              type="button"
              onClick={() => onSelect(rec.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Open Tool <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* All Solvers Grid */}
      <div>
        <h2 className="mb-3 text-sm font-bold text-slate-800">All Exam Tools (Lectures 1–12)</h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {NAV_ITEMS.filter((n) => n.id !== 'home').map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-400 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {item.lecture}
                    </span>
                  </div>
                  <div className="mt-3 text-sm font-bold text-slate-900">{item.label}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {DESCRIPTIONS[item.id]}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  Open <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
