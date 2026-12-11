import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiPost } from '../api/client';
import { MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

export function BayesSolver({ precision }: { precision: PrecisionMode }) {
  const [mode, setMode] = useState<'partitions' | 'diagnostic' | 'direct'>('partitions');
  const [partitions, setPartitions] = useState([
    { label: 'Day Shift (A1)', prior: '0.50', likelihood: '0.05' },
    { label: 'Evening Shift (A2)', prior: '0.30', likelihood: '0.10' },
    { label: 'Night Shift (A3)', prior: '0.20', likelihood: '0.20' },
  ]);
  const [diag, setDiag] = useState({ prevalence: '0.01', sensitivity: '0.98', specificity: '0.95' });
  const [direct, setDirect] = useState({ p_a: '0.20', p_b_given_a: '0.50', p_b: '0.25' });
  const [result, setResult] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const solve = async () => {
    setErr(null);
    try {
      if (mode === 'partitions') {
        const res = await apiPost('/api/probability/bayes', {
          mode: 'partitions',
          partitions: partitions.map((p) => ({
            label: p.label,
            prior: parseNum(p.prior) ?? 0,
            likelihood: parseNum(p.likelihood) ?? 0,
          })),
        });
        setResult({ mode, data: res });
      } else if (mode === 'diagnostic') {
        const res = await apiPost('/api/probability/bayes', {
          mode: 'diagnostic',
          prevalence: parseNum(diag.prevalence),
          sensitivity: parseNum(diag.sensitivity),
          specificity: parseNum(diag.specificity),
        });
        setResult({ mode, data: res });
      } else {
        const res = await apiPost('/api/probability/bayes', {
          mode: 'direct',
          p_a: parseNum(direct.p_a),
          p_b_given_a: parseNum(direct.p_b_given_a),
          p_b: parseNum(direct.p_b),
        });
        setResult({ mode, data: res });
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <SectionCard title="Bayes' Theorem & Total Probability">
          <div className="flex flex-wrap gap-1.5 mb-4">
            {[
              { k: 'partitions', l: 'Multi-Scenario Partition' },
              { k: 'diagnostic', l: 'Medical / Sensor Test' },
              { k: 'direct', l: 'Direct Formula' },
            ].map((m) => (
              <button
                key={m.k}
                type="button"
                onClick={() => {
                  setMode(m.k as typeof mode);
                  setResult(null);
                  setErr(null);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                  mode === m.k ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {m.l}
              </button>
            ))}
          </div>

          {mode === 'partitions' && (
            <div className="space-y-2.5">
              {partitions.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
                  <input
                    className="col-span-5 rounded border border-slate-300 px-2 py-1.5"
                    value={row.label}
                    onChange={(e) => {
                      const next = [...partitions];
                      next[idx].label = e.target.value;
                      setPartitions(next);
                    }}
                    placeholder="Scenario C_i"
                  />
                  <input
                    className="col-span-3 rounded border border-slate-300 px-2 py-1.5"
                    value={row.prior}
                    onChange={(e) => {
                      const next = [...partitions];
                      next[idx].prior = e.target.value;
                      setPartitions(next);
                    }}
                    placeholder="P(C_i)"
                  />
                  <input
                    className="col-span-3 rounded border border-slate-300 px-2 py-1.5"
                    value={row.likelihood}
                    onChange={(e) => {
                      const next = [...partitions];
                      next[idx].likelihood = e.target.value;
                      setPartitions(next);
                    }}
                    placeholder="P(B|C_i)"
                  />
                  <button
                    type="button"
                    onClick={() => partitions.length > 2 && setPartitions(partitions.filter((_, i) => i !== idx))}
                    className="col-span-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setPartitions([...partitions, { label: `Scenario ${partitions.length + 1}`, prior: '0', likelihood: '0' }])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add Scenario
              </button>
            </div>
          )}

          {mode === 'diagnostic' && (
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-medium text-slate-700">Prior / Prevalence P(Condition)</span>
                <input
                  type="text"
                  value={diag.prevalence}
                  onChange={(e) => setDiag({ ...diag, prevalence: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="block">
                <span className="font-medium text-slate-700">Sensitivity P(+ | Condition)</span>
                <input
                  type="text"
                  value={diag.sensitivity}
                  onChange={(e) => setDiag({ ...diag, sensitivity: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="block">
                <span className="font-medium text-slate-700">Specificity P(− | No Condition)</span>
                <input
                  type="text"
                  value={diag.specificity}
                  onChange={(e) => setDiag({ ...diag, specificity: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </label>
            </div>
          )}

          {mode === 'direct' && (
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-medium text-slate-700">Prior P(A)</span>
                <input
                  type="text"
                  value={direct.p_a}
                  onChange={(e) => setDirect({ ...direct, p_a: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="block">
                <span className="font-medium text-slate-700">Likelihood P(B | A)</span>
                <input
                  type="text"
                  value={direct.p_b_given_a}
                  onChange={(e) => setDirect({ ...direct, p_b_given_a: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="block">
                <span className="font-medium text-slate-700">Total Evidence P(B)</span>
                <input
                  type="text"
                  value={direct.p_b}
                  onChange={(e) => setDirect({ ...direct, p_b: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </label>
            </div>
          )}

          {err && <div className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{err}</div>}
          <button
            type="button"
            onClick={solve}
            className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Calculate Total Probability &amp; Posteriors
          </button>
        </SectionCard>
      </div>

      <div className="lg:col-span-7">
        {result && result.mode === 'partitions' && (
          <SectionCard
            title="Total Probability & Bayes Posterior Table"
            subtitle={`Most likely given evidence B: ${result.data.most_likely_given_evidence}`}
          >
            <div className="grid grid-cols-2 gap-3 mb-4">
              <MetricTile label="Total Evidence P(B)" value={result.data.p_evidence} precision={precision} highlight />
              <MetricTile label="Complement P(B')" value={result.data.p_not_evidence} precision={precision} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-2 pr-3">Scenario Cᵢ</th>
                    <th className="py-2 pr-3">Prior P(Cᵢ)</th>
                    <th className="py-2 pr-3">P(B | Cᵢ)</th>
                    <th className="py-2 pr-3">Joint P(B ∩ Cᵢ)</th>
                    <th className="py-2">Posterior P(Cᵢ | B)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {result.data.rows.map((r: any, i: number) => (
                    <tr key={i}>
                      <td className="py-2 pr-3 font-medium text-slate-900">{r.label}</td>
                      <td className="py-2 pr-3">{formatHalfUp(r.prior, precision)}</td>
                      <td className="py-2 pr-3">{formatHalfUp(r.likelihood_given_b, precision)}</td>
                      <td className="py-2 pr-3">{formatHalfUp(r.joint_b, precision)}</td>
                      <td className="py-2 font-bold text-indigo-700">{formatHalfUp(r.posterior_given_b, precision)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        )}

        {result && result.mode === 'diagnostic' && (
          <SectionCard title="Diagnostic Test Posteriors">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <MetricTile label="P(Positive Test)" value={result.data.p_positive} precision={precision} />
              <MetricTile label="P(Condition | +) [PPV]" value={result.data.ppv} precision={precision} highlight />
              <MetricTile label="P(No Condition | −) [NPV]" value={result.data.npv} precision={precision} />
              <MetricTile label="P(Condition | −)" value={result.data.p_cond_given_neg} precision={precision} />
              <MetricTile label="P(No Condition | +)" value={result.data.p_no_cond_given_pos} precision={precision} />
            </div>
          </SectionCard>
        )}

        {result && result.mode === 'direct' && (
          <SectionCard title="Direct Bayes Update">
            <div className="grid grid-cols-3 gap-3">
              <MetricTile label="P(A | B)" value={result.data.p_a_given_b} precision={precision} highlight />
              <MetricTile label="P(A' | B)" value={result.data.p_not_a_given_b} precision={precision} />
              <MetricTile label="P(A ∩ B)" value={result.data.p_a_and_b} precision={precision} />
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
