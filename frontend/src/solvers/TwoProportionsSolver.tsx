import React, { useState } from 'react';
import { apiPost } from '../api/client';
import { TestCurveChart } from '../components/Charts';
import { AssumptionBanner, DecisionBanner, MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

export function TwoProportionsSolver({ precision }: { precision: PrecisionMode }) {
  const [inputMode, setInputMode] = useState<'counts' | 'props'>('counts');
  const [x1, setX1] = useState('55');
  const [n1, setN1] = useState('75');
  const [x2, setX2] = useState('39');
  const [n2, setN2] = useState('70');
  const [p1, setP1] = useState('0.733');
  const [p2, setP2] = useState('0.557');
  const [alpha, setAlpha] = useState('0.05');
  const [tail, setTail] = useState<'two' | 'right' | 'left'>('two');
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const solve = async () => {
    setErr(null);
    try {
      const body: Record<string, unknown> = {
        n1: Number(n1),
        n2: Number(n2),
        alpha: parseNum(alpha) ?? 0.05,
        tail,
      };
      if (inputMode === 'counts') {
        body.x1 = Number(x1);
        body.x2 = Number(x2);
      } else {
        body.p1_input = parseNum(p1);
        body.p2_input = parseNum(p2);
      }
      const out = await apiPost('/api/proportions/two', body);
      setRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <SectionCard title="Two Proportions Pooled Z-Test (L12)" subtitle="Checks n₁p̂₁, n₁(1−p̂₁), n₂p̂₂, n₂(1−p̂₂) ≥ 5 automatically">
          <div className="flex gap-2 mb-3 text-xs">
            <button type="button" onClick={() => setInputMode('counts')} className={`rounded border px-2.5 py-1 font-medium ${inputMode === 'counts' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200'}`}>
              Success Counts (x, n)
            </button>
            <button type="button" onClick={() => setInputMode('props')} className={`rounded border px-2.5 py-1 font-medium ${inputMode === 'props' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200'}`}>
              Proportions (p̂, n)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            {inputMode === 'counts' ? (
              <>
                <label><span>Group 1 Successes (x₁)</span><input type="number" value={x1} onChange={(e) => setX1(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                <label><span>Group 1 Total (n₁)</span><input type="number" value={n1} onChange={(e) => setN1(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                <label><span>Group 2 Successes (x₂)</span><input type="number" value={x2} onChange={(e) => setX2(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                <label><span>Group 2 Total (n₂)</span><input type="number" value={n2} onChange={(e) => setN2(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
              </>
            ) : (
              <>
                <label><span>Group 1 Prop (p̂₁)</span><input value={p1} onChange={(e) => setP1(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                <label><span>Group 1 Total (n₁)</span><input type="number" value={n1} onChange={(e) => setN1(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                <label><span>Group 2 Prop (p̂₂)</span><input value={p2} onChange={(e) => setP2(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
                <label><span>Group 2 Total (n₂)</span><input type="number" value={n2} onChange={(e) => setN2(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
              </>
            )}
            <label><span>Alpha α</span><input value={alpha} onChange={(e) => setAlpha(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" /></label>
            <label><span>Tail</span>
              <select value={tail} onChange={(e) => setTail(e.target.value as typeof tail)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5">
                <option value="two">Two-tailed (p₁ ≠ p₂)</option>
                <option value="right">Right (p₁ &gt; p₂)</option>
                <option value="left">Left (p₁ &lt; p₂)</option>
              </select>
            </label>
          </div>
          {err && <div className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{err}</div>}
          <button type="button" onClick={solve} className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            Run Two-Proportion Z-Test
          </button>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {res && (
          <>
            <AssumptionBanner
              ok={res.assumptions_met}
              title={res.assumptions_met ? 'All 4 Normal Approximation Conditions Satisfied (≥ 5)' : 'WARNING: Conditions NOT Satisfied — Two-Proportion Z-Test Invalid!'}
              details={res.assumption_checks.map((c: any) => `${c.label}: ${formatHalfUp(c.value, 2)} (${c.ok ? 'OK' : 'FAIL < 5'})`)}
            />

            {res.assumptions_met && (
              <DecisionBanner
                decision={res.decision}
                pValue={res.p_active}
                alpha={res.alpha}
                precision={precision}
                rejectText={`Reject H₀: Sufficient evidence at α = ${res.alpha} that the two population proportions differ.`}
                failText={`Do not reject H₀: Insufficient evidence at α = ${res.alpha} that the two population proportions differ.`}
              />
            )}

            <SectionCard title="Pooled Z-Test Results">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                <MetricTile label="p̂₁" value={res.p1} precision={precision} />
                <MetricTile label="p̂₂" value={res.p2} precision={precision} />
                <MetricTile label="p̂_pool" value={res.p_pool} precision={precision} highlight />
                <MetricTile label="Z_obs" value={res.z_obs} precision={precision} highlight />
                <MetricTile label="P-value (2-tail)" value={res.p_two_tail} precision={precision} highlight />
                <MetricTile label="z_crit (α/2)" value={res.z_crit_two} precision={precision} />
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs mb-4 tabular-nums">
                95% CI for (p₁ − p₂): [{formatHalfUp(res.ci_diff.lower, precision)}, {formatHalfUp(res.ci_diff.upper, precision)}]
              </div>
              <TestCurveChart curve={res.curve} />
            </SectionCard>
          </>
        )}
      </div>
    </div>
  );
}
