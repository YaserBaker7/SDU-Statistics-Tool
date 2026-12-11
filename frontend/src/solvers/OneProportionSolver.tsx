import React, { useState } from 'react';
import { apiPost } from '../api/client';
import { TestCurveChart } from '../components/Charts';
import { AssumptionBanner, DecisionBanner, MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

export function OneProportionSolver({ precision }: { precision: PrecisionMode }) {
  const [tab, setTab] = useState<'main' | 'reverse'>('main');
  const [inputMode, setInputMode] = useState<'counts' | 'phat' | 'labels'>('counts');
  const [x, setX] = useState('11');
  const [n, setN] = useState('100');
  const [pHatIn, setPHatIn] = useState('0.11');
  const [rawLabels, setRawLabels] = useState('G, R, G, G, R, G, G, G, R, G, R, G, G, R, G, G, G, G, R, G');
  const [successLbl, setSuccessLbl] = useState('R');

  const [p0, setP0] = useState('0.07');
  const [alpha, setAlpha] = useState('0.05');
  const [clPercent, setClPercent] = useState('95');
  const [tail, setTail] = useState<'two' | 'right' | 'left'>('two');

  // Reverse state
  const [revMode, setRevMode] = useState<'missing_cl' | 'missing_n' | 'z_lookup'>('missing_cl');
  const [revPHat, setRevPHat] = useState('0.62');
  const [revN, setRevN] = useState('400');
  const [revBound, setRevBound] = useState('0.668');
  const [revP0, setRevP0] = useState('0.05');
  const [revPVal, setRevPVal] = useState('0.0404');
  const [revZ, setRevZ] = useState('-2');
  const [revAlpha, setRevAlpha] = useState('0.01');

  const [res, setRes] = useState<any>(null);
  const [revRes, setRevRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const solveMain = async () => {
    setErr(null);
    try {
      const body: Record<string, unknown> = {
        p0: p0.trim() ? parseNum(p0) : null,
        alpha: parseNum(alpha) ?? 0.05,
        confidence_level: Number(clPercent) / 100,
        tail,
      };
      if (inputMode === 'counts') {
        body.n = Number(n);
        body.x = Number(x);
      } else if (inputMode === 'phat') {
        body.n = Number(n);
        body.p_hat_input = parseNum(pHatIn);
      } else {
        body.raw_labels = rawLabels.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
        body.success_label = successLbl;
      }
      const out = await apiPost('/api/proportions/one', body);
      setRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const solveRev = async () => {
    setErr(null);
    try {
      const out = await apiPost('/api/proportions/one/reverse', {
        mode: revMode,
        p_hat: parseNum(revPHat),
        n: Number(revN),
        ci_bound: parseNum(revBound),
        p0: parseNum(revP0),
        p_value: parseNum(revPVal),
        z_obs: parseNum(revZ),
        alpha: parseNum(revAlpha),
      });
      setRevRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
        <button type="button" onClick={() => { setTab('main'); setErr(null); }} className={`rounded-lg px-3 py-1.5 ${tab === 'main' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}>
          One-Proportion Z-Test &amp; CI (L11)
        </button>
        <button type="button" onClick={() => { setTab('reverse'); setErr(null); }} className={`rounded-lg px-3 py-1.5 ${tab === 'reverse' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}>
          Reverse Solvers (Missing CL / Missing n / Z Lookup)
        </button>
      </div>

      {err && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{err}</div>}

      {tab === 'main' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionCard title="One-Proportion Inputs" subtitle="Not in Excel Data Analysis ToolPak — fully automated here">
              <div className="flex flex-wrap gap-1.5 mb-3 text-xs">
                {[
                  { k: 'counts', l: 'Counts (x, n)' },
                  { k: 'phat', l: 'Proportion (p̂, n)' },
                  { k: 'labels', l: 'Raw Labels (e.g. R/G)' },
                ].map((m) => (
                  <button key={m.k} type="button" onClick={() => setInputMode(m.k as typeof inputMode)} className={`rounded border px-2.5 py-1 font-medium ${inputMode === m.k ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200'}`}>
                    {m.l}
                  </button>
                ))}
              </div>

              {inputMode === 'counts' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label><span>Successes (x)</span><input type="number" value={x} onChange={(e) => setX(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                  <label><span>Sample Size (n)</span><input type="number" value={n} onChange={(e) => setN(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                </div>
              )}
              {inputMode === 'phat' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label><span>Sample Proportion p̂</span><input value={pHatIn} onChange={(e) => setPHatIn(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                  <label><span>Sample Size (n)</span><input type="number" value={n} onChange={(e) => setN(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                </div>
              )}
              {inputMode === 'labels' && (
                <div className="space-y-2 text-xs">
                  <label className="block"><span>Raw Labels (comma/space separated)</span><textarea rows={2} value={rawLabels} onChange={(e) => setRawLabels(e.target.value)} className="mt-1 w-full rounded border border-slate-300 p-2 font-mono" /></label>
                  <label className="block"><span>Success Label</span><input value={successLbl} onChange={(e) => setSuccessLbl(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <label><span>Null p₀ (optional)</span><input value={p0} onChange={(e) => setP0(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                <label><span>Alpha α</span><input value={alpha} onChange={(e) => setAlpha(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                <label><span>CI Level (%)</span><input value={clPercent} onChange={(e) => setClPercent(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                <label><span>Tail</span>
                  <select value={tail} onChange={(e) => setTail(e.target.value as typeof tail)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5">
                    <option value="two">Two-tailed</option>
                    <option value="right">Right (&gt; p₀)</option>
                    <option value="left">Left (&lt; p₀)</option>
                  </select>
                </label>
              </div>
              <button type="button" onClick={solveMain} className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                Calculate One-Proportion Z-Test &amp; CI
              </button>
            </SectionCard>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {res && (
              <>
                {res.test && (
                  <>
                    <AssumptionBanner
                      ok={res.test.assumptions_met}
                      title={res.test.assumptions_met ? 'Z-Test Normality Conditions Satisfied (≥ 5)' : 'WARNING: Z-Test Conditions NOT Satisfied!'}
                      details={[
                        `n · p₀ = ${formatHalfUp(res.test.np0, 2)} (${res.test.np0 >= 5 ? 'OK ≥ 5' : 'FAIL < 5'})`,
                        `n · (1 − p₀) = ${formatHalfUp(res.test.n_one_minus_p0, 2)} (${res.test.n_one_minus_p0 >= 5 ? 'OK ≥ 5' : 'FAIL < 5'})`,
                      ]}
                    />
                    {res.test.assumptions_met && (
                      <DecisionBanner
                        decision={res.test.decision}
                        pValue={res.test.p_active}
                        alpha={res.test.alpha}
                        precision={precision}
                        rejectText={`Reject H₀: Sufficient evidence at α = ${res.test.alpha} that the population proportion differs from ${res.test.p0}.`}
                        failText={`Do not reject H₀: Insufficient evidence at α = ${res.test.alpha} that the population proportion differs from ${res.test.p0}.`}
                      />
                    )}
                  </>
                )}

                <SectionCard title="Sample Proportion, Z-Test & Confidence Interval">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                    <MetricTile label="p̂ (Proportion)" value={res.p_hat} precision={precision} highlight sublabel={`${formatHalfUp(res.p_hat_percent, 1)}% (${res.x}/${res.n})`} />
                    {res.test && (
                      <>
                        <MetricTile label="Z_obs" value={res.test.z_obs} precision={precision} highlight />
                        <MetricTile label="P-value" value={res.test.p_active} precision={precision} highlight />
                        <MetricTile label="z_crit (α/2)" value={res.test.z_crit_two} precision={precision} />
                      </>
                    )}
                  </div>

                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 text-xs space-y-1">
                    <div className="font-bold text-indigo-900">
                      {res.confidence_interval.confidence_percent.toFixed(0)}% Confidence Interval: [
                      {formatHalfUp(res.confidence_interval.lower, precision)}, {formatHalfUp(res.confidence_interval.upper, precision)}]
                      <span className="ml-2 font-normal">
                        ([{formatHalfUp(res.confidence_interval.lower_percent, 1)}%, {formatHalfUp(res.confidence_interval.upper_percent, 1)}%])
                      </span>
                    </div>
                    <div className="text-indigo-800">
                      n·p̂ = {formatHalfUp(res.confidence_interval.np_hat, 1)}, n·(1−p̂) = {formatHalfUp(res.confidence_interval.n_one_minus_p_hat, 1)}
                    </div>
                    {res.confidence_interval.warning && (
                      <div className="font-semibold text-amber-800">{res.confidence_interval.warning}</div>
                    )}
                  </div>

                  {res.curve && <div className="mt-4"><TestCurveChart curve={res.curve} /></div>}
                </SectionCard>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionCard title="Reverse & Lookup Solvers">
              <div className="flex flex-wrap gap-1.5 mb-3 text-xs">
                {[
                  { k: 'missing_cl', l: 'Find Missing CI Level' },
                  { k: 'missing_n', l: 'Find Missing Sample Size n' },
                  { k: 'z_lookup', l: 'Z ↔ P-value / Crit' },
                ].map((m) => (
                  <button key={m.k} type="button" onClick={() => { setRevMode(m.k as typeof revMode); setRevRes(null); }} className={`rounded border px-2.5 py-1 font-semibold ${revMode === m.k ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200'}`}>
                    {m.l}
                  </button>
                ))}
              </div>
              {revMode === 'missing_cl' && (
                <div className="space-y-2.5 text-xs">
                  <label className="block"><span>p̂</span><input value={revPHat} onChange={(e) => setRevPHat(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                  <label className="block"><span>n</span><input type="number" value={revN} onChange={(e) => setRevN(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                  <label className="block"><span>Lower or Upper CI Bound</span><input value={revBound} onChange={(e) => setRevBound(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                </div>
              )}
              {revMode === 'missing_n' && (
                <div className="space-y-2.5 text-xs">
                  <label className="block"><span>Null p₀</span><input value={revP0} onChange={(e) => setRevP0(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                  <label className="block"><span>Observed p̂</span><input value={revPHat} onChange={(e) => setRevPHat(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                  <label className="block"><span>Two-sided p-value</span><input value={revPVal} onChange={(e) => setRevPVal(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                </div>
              )}
              {revMode === 'z_lookup' && (
                <div className="space-y-2.5 text-xs">
                  <label className="block"><span>Observed Z_obs</span><input value={revZ} onChange={(e) => setRevZ(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                  <label className="block"><span>Significance α</span><input value={revAlpha} onChange={(e) => setRevAlpha(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                </div>
              )}
              <button type="button" onClick={solveRev} className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white">
                Solve
              </button>
            </SectionCard>
          </div>
          <div className="lg:col-span-7">
            {revRes && (
              <SectionCard title="Reverse Solver Output">
                {revRes.mode === 'missing_cl' && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <MetricTile label="Confidence Level" value={`${formatHalfUp(revRes.confidence_percent, 1)}%`} precision={precision} highlight />
                    <MetricTile label="z_{α/2}" value={revRes.z_alpha_half} precision={precision} />
                    <MetricTile label="α" value={revRes.alpha} precision={precision} />
                  </div>
                )}
                {revRes.mode === 'missing_n' && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <MetricTile label="Sample Size n (rounded up)" value={revRes.n_ceil} precision={precision} raw highlight />
                    <MetricTile label="Exact n" value={revRes.n_exact} precision={precision} />
                    <MetricTile label="|Z|" value={revRes.abs_z} precision={precision} />
                  </div>
                )}
                {revRes.mode === 'z_lookup' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <MetricTile label="2-Tail p-value" value={revRes.p_two_tail} precision={precision} highlight />
                    <MetricTile label="P(Z ≤ Z_obs)" value={revRes.p_le} precision={precision} />
                    <MetricTile label="z_{α/2} (2-tail)" value={revRes.z_crit_two} precision={precision} highlight />
                    <MetricTile label="z_α (1-tail)" value={revRes.z_crit_one} precision={precision} />
                  </div>
                )}
              </SectionCard>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
