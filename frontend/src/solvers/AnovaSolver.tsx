import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiPost, parseTextNumbers } from '../api/client';
import { DataImporter } from '../components/DataImporter';
import { DensityCurveChart } from '../components/Charts';
import { DecisionBanner, MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

export function AnovaSolver({ precision }: { precision: PrecisionMode }) {
  const [groups, setGroups] = useState([
    { name: 'Group 1', raw: '' },
    { name: 'Group 2', raw: '' },
    { name: 'Group 3', raw: '' },
  ]);
  const [alpha, setAlpha] = useState('0.05');
  const [fwerK, setFwerK] = useState('5');
  const [fwerRes, setFwerRes] = useState<any>(null);
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadExample = () => {
    setGroups([
      { name: 'Fertilizer 1', raw: '10, 12, 9, 15, 13' },
      { name: 'Fertilizer 2', raw: '6, 8, 3, 0, 2' },
      { name: 'Fertilizer 3', raw: '5, 9, 12, 8, 4' },
    ]);
    setAlpha('0.05');
  };

  const solve = async () => {
    setErr(null);
    try {
      const parsed = [];
      for (const g of groups) {
        const vals = await parseTextNumbers(g.raw);
        if (vals.length < 2) throw new Error(`Group "${g.name}" needs at least 2 values.`);
        parsed.push({ name: g.name, values: vals });
      }
      const out = await apiPost('/api/anova', {
        groups: parsed,
        alpha: parseNum(alpha) ?? 0.05,
      });
      setRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const calcFwer = async () => {
    try {
      const out = await apiPost('/api/anova/fwer', { k: Number(fwerK), alpha: parseNum(alpha) ?? 0.05 });
      setFwerRes(out);
    } catch {
      // ignore
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <SectionCard
          title="One-Way ANOVA & Bonferroni Post-Hoc (L8)"
          subtitle="Runs ANOVA + all m = k(k−1)/2 pairwise Welch t-tests automatically"
          right={
            <button type="button" onClick={loadExample} className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              Load L8 Example
            </button>
          }
        >
          <div className="space-y-3">
            <DataImporter
              assignments={[{ key: 'groups', label: 'Group Columns', multiple: true }]}
              onAssignMultiple={(_, cols) => {
                if (cols.length >= 2) {
                  setGroups(cols.map((c) => ({ name: c.name, raw: c.values.join(', ') })));
                }
              }}
            />

            {groups.map((g, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <input
                    value={g.name}
                    onChange={(e) => {
                      const next = [...groups];
                      next[idx].name = e.target.value;
                      setGroups(next);
                    }}
                    className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold"
                  />
                  {groups.length > 2 && (
                    <button type="button" onClick={() => setGroups(groups.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={g.raw}
                  onChange={(e) => {
                    const next = [...groups];
                    next[idx].raw = e.target.value;
                    setGroups(next);
                  }}
                  placeholder="Group values..."
                  className="w-full rounded border border-slate-300 bg-white p-2 font-mono"
                />
              </div>
            ))}

            <button
              type="button"
              onClick={() => setGroups([...groups, { name: `Group ${groups.length + 1}`, raw: '' }])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" /> Add Group
            </button>

            <label className="block text-xs">
              <span className="font-medium text-slate-700">Significance Level α</span>
              <select value={alpha} onChange={(e) => setAlpha(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5">
                <option value="0.10">0.10</option>
                <option value="0.05">0.05</option>
                <option value="0.01">0.01</option>
              </select>
            </label>

            {err && <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{err}</div>}
            <button type="button" onClick={solve} className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
              Run One-Way ANOVA &amp; Post-Hoc
            </button>
          </div>
        </SectionCard>

        <SectionCard title="Quick FWER & Bonferroni α Calculator">
          <div className="flex items-end gap-2 text-xs">
            <label className="flex-1">
              <span className="font-medium text-slate-700">Groups k</span>
              <input type="number" value={fwerK} onChange={(e) => setFwerK(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </label>
            <button type="button" onClick={calcFwer} className="rounded-lg bg-slate-800 px-3 py-1.5 font-semibold text-white">
              Compute
            </button>
          </div>
          {fwerRes && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              <MetricTile label="Pairs m = k(k−1)/2" value={fwerRes.m} precision={precision} raw />
              <MetricTile label="FWER = 1−(1−α)^m" value={`${formatHalfUp(fwerRes.fwer_percent, 1)}%`} precision={precision} />
              <MetricTile label="α_adj = α / m" value={fwerRes.alpha_adjusted} precision={precision} highlight />
            </div>
          )}
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {res && (
          <>
            <DecisionBanner
              decision={res.decision}
              pValue={res.anova_table.between.p_value}
              alpha={res.alpha}
              precision={precision}
              rejectText="Reject H₀: At least one population mean differs from another. Proceed to Bonferroni post-hoc comparisons below."
              failText="Do not reject H₀: Insufficient evidence that any population mean differs. STOP — post-hoc comparisons should NOT be used to claim differences."
              extra={`Error risk: ${res.error_risk}`}
            />

            <SectionCard title="ANOVA: Single Factor (Excel Parity)">
              <div className="overflow-x-auto mb-4">
                <table className="w-full text-xs mb-4">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5">Groups</th>
                      <th className="py-1.5">Count</th>
                      <th className="py-1.5">Sum</th>
                      <th className="py-1.5">Average</th>
                      <th className="py-1.5">Variance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {res.summary.map((s: any) => (
                      <tr key={s.group}>
                        <td className="py-1.5 font-semibold">{s.group}</td>
                        <td className="py-1.5">{s.count}</td>
                        <td className="py-1.5">{formatHalfUp(s.sum, precision)}</td>
                        <td className="py-1.5 font-semibold text-indigo-700">{formatHalfUp(s.average, precision)}</td>
                        <td className="py-1.5">{formatHalfUp(s.variance, precision)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5">Source</th>
                      <th className="py-1.5">SS</th>
                      <th className="py-1.5">df</th>
                      <th className="py-1.5">MS</th>
                      <th className="py-1.5">F</th>
                      <th className="py-1.5">P-value</th>
                      <th className="py-1.5">F crit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    <tr>
                      <td className="py-1.5 font-semibold">Between Groups</td>
                      <td>{formatHalfUp(res.anova_table.between.ss, precision)}</td>
                      <td>{res.anova_table.between.df}</td>
                      <td>{formatHalfUp(res.anova_table.between.ms, precision)}</td>
                      <td className="font-bold">{formatHalfUp(res.anova_table.between.f, precision)}</td>
                      <td className="font-bold text-indigo-700">{formatHalfUp(res.anova_table.between.p_value, precision)}</td>
                      <td>{formatHalfUp(res.anova_table.between.f_crit, precision)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-semibold">Within Groups</td>
                      <td>{formatHalfUp(res.anova_table.within.ss, precision)}</td>
                      <td>{res.anova_table.within.df}</td>
                      <td>{formatHalfUp(res.anova_table.within.ms, precision)}</td>
                      <td></td><td></td><td></td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-semibold">Total</td>
                      <td>{formatHalfUp(res.anova_table.total.ss, precision)}</td>
                      <td>{res.anova_table.total.df}</td>
                      <td></td><td></td><td></td><td></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <DensityCurveChart
                points={res.f_curve.points}
                yKey="y"
                markerX={res.f_curve.f_stat}
                critLines={[{ x: res.f_curve.f_crit, label: `F crit (${res.f_curve.f_crit.toFixed(2)})` }]}
              />
            </SectionCard>

            <SectionCard
              title={`Post-Hoc Pairwise Welch t-Tests (Bonferroni α_adj = ${formatHalfUp(res.fwer.alpha_adjusted, 4)})`}
              subtitle={
                res.anova_significant
                  ? `ANOVA was significant — reject pairs where two-tail p ≤ ${formatHalfUp(res.fwer.alpha_adjusted, 4)}`
                  : 'ANOVA was NOT significant — shown for reference only (do not claim pairwise significance!)'
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5">Comparison</th>
                      <th className="py-1.5">df</th>
                      <th className="py-1.5">t Stat</th>
                      <th className="py-1.5">P(T≤t) 2-tail</th>
                      <th className="py-1.5">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {res.pairwise.map((p: any, idx: number) => (
                      <tr key={idx} className={p.significant_bonferroni && res.anova_significant ? 'bg-rose-50/50' : ''}>
                        <td className="py-2 font-medium">{p.group1} vs. {p.group2}</td>
                        <td>{p.df}</td>
                        <td>{formatHalfUp(p.t_stat, precision)}</td>
                        <td className="font-semibold">{formatHalfUp(p.p_two_tail, precision)}</td>
                        <td className={p.significant_bonferroni ? 'font-bold text-rose-700' : 'text-slate-500'}>
                          {p.significant_bonferroni ? `Significant (${p.direction})` : 'Not significant'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          </>
        )}
      </div>
    </div>
  );
}
