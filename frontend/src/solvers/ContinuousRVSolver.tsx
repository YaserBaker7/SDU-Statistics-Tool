import React, { useState } from 'react';
import { apiPost } from '../api/client';
import { DensityCurveChart } from '../components/Charts';
import { MetricTile, SectionCard, ValidationAlert } from '../components/ResultCard';
import { PrecisionMode, parseNum } from '../utils/format';

type DistKey = 'normal' | 'std_normal' | 'uniform' | 'exponential' | 'lognormal' | 'student_t' | 'custom';

export function ContinuousRVSolver({ precision }: { precision: PrecisionMode }) {
  const [dist, setDist] = useState<DistKey>('normal');
  const [normalScaleMode, setNormalScaleMode] = useState<'sigma' | 'variance'>('sigma');
  const [params, setParams] = useState<Record<string, string>>({
    mu: '50',
    sigma: '5',
    variance: '25',
    a: '-0.1',
    b: '0.1',
    lambda: '0.2',
    mu_y: '1.956',
    sigma_y: '0.83255',
    df: '10',
  });
  const [xQuery, setXQuery] = useState('57');
  const [intA, setIntA] = useState('48');
  const [intB, setIntB] = useState('57');
  const [quantP, setQuantP] = useState('0.90');

  // Custom PDF state (NOT in Excel!)
  const [expr, setExpr] = useState('3*x^2/8');
  const [lowBound, setLowBound] = useState('0');
  const [upBound, setUpBound] = useState('2');
  const [unboundedTop, setUnboundedTop] = useState(false);

  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const solve = async () => {
    setErr(null);
    try {
      if (dist === 'custom') {
        const out = await apiPost('/api/continuous/custom-pdf', {
          expr,
          lower: parseNum(lowBound) ?? 0,
          upper: unboundedTop ? null : parseNum(upBound),
          x_query: xQuery.trim() ? parseNum(xQuery) : null,
          interval_a: intA.trim() ? parseNum(intA) : null,
          interval_b: intB.trim() ? parseNum(intB) : null,
          quantile_p: quantP.trim() ? parseNum(quantP) : null,
        });
        setRes({ kind: 'custom', data: out });
      } else {
        const pNum: Record<string, number> = {};
        if (dist === 'normal') {
          pNum.mu = parseNum(params.mu) ?? 0;
          if (normalScaleMode === 'variance') pNum.variance = parseNum(params.variance) ?? 1;
          else pNum.sigma = parseNum(params.sigma) ?? 1;
        } else if (dist === 'uniform') {
          pNum.a = parseNum(params.a) ?? 0;
          pNum.b = parseNum(params.b) ?? 1;
        } else if (dist === 'exponential') {
          pNum.lambda = parseNum(params.lambda) ?? 1;
        } else if (dist === 'lognormal') {
          pNum.mu_y = parseNum(params.mu_y) ?? 0;
          pNum.sigma_y = parseNum(params.sigma_y) ?? 1;
        } else if (dist === 'student_t') {
          pNum.df = parseNum(params.df) ?? 10;
        }
        const out = await apiPost('/api/continuous/parametric', {
          distribution: dist,
          params: pNum,
          x_query: xQuery.trim() ? parseNum(xQuery) : null,
          interval_a: intA.trim() ? parseNum(intA) : null,
          interval_b: intB.trim() ? parseNum(intB) : null,
          quantile_p: quantP.trim() ? parseNum(quantP) : null,
        });
        setRes({ kind: 'parametric', data: out });
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <SectionCard
          title="Continuous Distribution & Custom PDF"
          subtitle="Includes Uniform, Exponential Inverse & Custom PDF integration (not native in Excel)"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-4 text-xs">
            {[
              { k: 'normal', l: 'Normal N(μ, σ)' },
              { k: 'std_normal', l: 'Std Normal Z' },
              { k: 'uniform', l: 'Uniform U(a,b)' },
              { k: 'exponential', l: 'Exponential(λ)' },
              { k: 'lognormal', l: 'Log-normal' },
              { k: 'student_t', l: 'Student-t(ν)' },
              { k: 'custom', l: 'Custom PDF f(x)' },
            ].map((d) => (
              <button
                key={d.k}
                type="button"
                onClick={() => { setDist(d.k as DistKey); setRes(null); setErr(null); }}
                className={`rounded-lg border px-2 py-1.5 font-semibold ${
                  dist === d.k ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {d.l}
              </button>
            ))}
          </div>

          {dist === 'normal' && (
            <div className="space-y-2.5 text-xs">
              <label className="block">
                <span className="font-medium text-slate-700">Mean μ</span>
                <input value={params.mu} onChange={(e) => setParams({ ...params, mu: e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setNormalScaleMode('sigma')}
                  className={`rounded border px-2 py-1 ${normalScaleMode === 'sigma' ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold' : 'border-slate-200'}`}
                >
                  Use SD (σ)
                </button>
                <button
                  type="button"
                  onClick={() => setNormalScaleMode('variance')}
                  className={`rounded border px-2 py-1 ${normalScaleMode === 'variance' ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold' : 'border-slate-200'}`}
                >
                  Use Variance (σ²)
                </button>
              </div>
              {normalScaleMode === 'sigma' ? (
                <label className="block">
                  <span className="font-medium text-slate-700">Standard Deviation σ</span>
                  <input value={params.sigma} onChange={(e) => setParams({ ...params, sigma: e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                </label>
              ) : (
                <label className="block">
                  <span className="font-medium text-slate-700">Variance σ²</span>
                  <input value={params.variance} onChange={(e) => setParams({ ...params, variance: e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                </label>
              )}
            </div>
          )}

          {dist === 'uniform' && (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label>
                <span className="font-medium text-slate-700">Lower a</span>
                <input value={params.a} onChange={(e) => setParams({ ...params, a: e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
              </label>
              <label>
                <span className="font-medium text-slate-700">Upper b</span>
                <input value={params.b} onChange={(e) => setParams({ ...params, b: e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
              </label>
            </div>
          )}

          {dist === 'exponential' && (
            <label className="block text-xs">
              <span className="font-medium text-slate-700">Rate λ (PDF = λ·e^(−λx))</span>
              <input value={params.lambda} onChange={(e) => setParams({ ...params, lambda: e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </label>
          )}

          {dist === 'lognormal' && (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label>
                <span className="font-medium text-slate-700">μ_Y (log-mean)</span>
                <input value={params.mu_y} onChange={(e) => setParams({ ...params, mu_y: e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
              </label>
              <label>
                <span className="font-medium text-slate-700">σ_Y (log-SD)</span>
                <input value={params.sigma_y} onChange={(e) => setParams({ ...params, sigma_y: e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
              </label>
            </div>
          )}

          {dist === 'student_t' && (
            <label className="block text-xs">
              <span className="font-medium text-slate-700">Degrees of freedom ν</span>
              <input value={params.df} onChange={(e) => setParams({ ...params, df: e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </label>
          )}

          {dist === 'custom' && (
            <div className="space-y-2.5 text-xs">
              <label className="block">
                <span className="font-medium text-slate-700">PDF Expression f(x) (supports x, ^, exp, ln, sqrt)</span>
                <input value={expr} onChange={(e) => setExpr(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="font-medium text-slate-700">Lower bound</span>
                  <input value={lowBound} onChange={(e) => setLowBound(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
                </label>
                <label>
                  <span className="font-medium text-slate-700">Upper bound</span>
                  <input disabled={unboundedTop} value={unboundedTop ? '∞' : upBound} onChange={(e) => setUpBound(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 disabled:bg-slate-100" />
                </label>
              </div>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={unboundedTop} onChange={(e) => setUnboundedTop(e.target.checked)} />
                Upper bound is +∞ (e.g. 0.2*exp(-0.2*x))
              </label>
            </div>
          )}

          <div className="mt-4 border-t border-slate-200 pt-3 grid grid-cols-2 gap-2.5 text-xs">
            <label>
              <span className="font-medium text-slate-700">Query x (CDF / SF)</span>
              <input value={xQuery} onChange={(e) => setXQuery(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
            </label>
            <label>
              <span className="font-medium text-slate-700">Inverse Quantile p</span>
              <input value={quantP} onChange={(e) => setQuantP(e.target.value)} placeholder="0.90" className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
            </label>
            <label>
              <span className="font-medium text-slate-700">Interval a</span>
              <input value={intA} onChange={(e) => setIntA(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
            </label>
            <label>
              <span className="font-medium text-slate-700">Interval b</span>
              <input value={intB} onChange={(e) => setIntB(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
            </label>
          </div>

          {err && <div className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{err}</div>}
          <button
            type="button"
            onClick={solve}
            className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Calculate Probabilities &amp; Plot PDF
          </button>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {res && (
          <>
            {res.kind === 'custom' && <ValidationAlert errors={res.data.validation_errors} />}
            <SectionCard
              title={res.kind === 'custom' ? `Custom PDF (∫f(x)dx = ${res.data.total_area.toFixed(4)})` : `${dist.toUpperCase()} Distribution`}
            >
              <div className="grid grid-cols-3 gap-2.5">
                <MetricTile label="E[X] (Mean)" value={res.data.mean} precision={precision} highlight />
                <MetricTile label="Var(X)" value={res.data.variance} precision={precision} />
                <MetricTile label="SD (σ_X)" value={res.data.std} precision={precision} />
              </div>

              {res.data.point_query && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <MetricTile label={`P(X ≤ ${res.data.point_query.x})`} value={res.data.point_query.p_le} precision={precision} highlight />
                  <MetricTile label={`P(X ≥ ${res.data.point_query.x})`} value={res.data.point_query.p_ge} precision={precision} />
                  <MetricTile label={`PDF f(${res.data.point_query.x})`} value={res.data.point_query.pdf} precision={precision} />
                  {res.data.point_query.two_tail !== null && res.data.point_query.two_tail !== undefined && (
                    <MetricTile label="2-Tail P(|X| ≥ |x|)" value={res.data.point_query.two_tail} precision={precision} />
                  )}
                </div>
              )}

              {res.data.interval_query && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <MetricTile
                    label={`P(${res.data.interval_query.a} ≤ X ≤ ${res.data.interval_query.b})`}
                    value={res.data.interval_query.p_between}
                    precision={precision}
                    highlight
                  />
                </div>
              )}

              {res.data.quantile_query && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {res.kind === 'custom' ? (
                    <MetricTile label={`x_p where F(x)=${res.data.quantile_query.p}`} value={res.data.quantile_query.x_p} precision={precision} highlight />
                  ) : (
                    <>
                      <MetricTile label={`x_p (P(X ≤ x) = ${res.data.quantile_query.p})`} value={res.data.quantile_query.x_left} precision={precision} highlight />
                      <MetricTile label={`x_p (P(X ≥ x) = ${res.data.quantile_query.p})`} value={res.data.quantile_query.x_right} precision={precision} />
                      {res.data.quantile_query.two_tail_crit !== null && (
                        <MetricTile label={`2-Tail Crit (α = ${res.data.quantile_query.p})`} value={res.data.quantile_query.two_tail_crit} precision={precision} />
                      )}
                    </>
                  )}
                </div>
              )}

              <div className="mt-4">
                <DensityCurveChart
                  points={res.data.curve}
                  yKey="pdf"
                  shadeFrom={res.data.interval_query?.a ?? null}
                  shadeTo={res.data.interval_query?.b ?? null}
                  markerX={res.data.point_query?.x ?? null}
                />
              </div>
            </SectionCard>
          </>
        )}
      </div>
    </div>
  );
}
