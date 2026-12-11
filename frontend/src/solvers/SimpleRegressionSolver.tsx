import React, { useState } from 'react';
import { apiPost, parseTextNumbers } from '../api/client';
import { DataImporter } from '../components/DataImporter';
import { ScatterRegressionChart } from '../components/Charts';
import { AssumptionBanner, DecisionBanner, MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

export function SimpleRegressionSolver({ precision }: { precision: PrecisionMode }) {
  const [xName, setXName] = useState('X (Independent)');
  const [yName, setYName] = useState('Y (Dependent)');
  const [rawX, setRawX] = useState('');
  const [rawY, setRawY] = useState('');
  const [alpha, setAlpha] = useState('0.05');
  const [predictRaw, setPredictRaw] = useState('');
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadExample = () => {
    setXName('Alcohol (glasses)');
    setYName('BAC (‰)');
    setRawX('1, 2, 3, 4, 5');
    setRawY('0.18, 0.32, 0.58, 0.65, 0.91');
    setPredictRaw('4.2, 8');
    setAlpha('0.05');
  };

  const solve = async () => {
    setErr(null);
    try {
      const xv = await parseTextNumbers(rawX);
      const yv = await parseTextNumbers(rawY);
      const preds = predictRaw.trim() ? await parseTextNumbers(predictRaw) : [];
      const out = await apiPost('/api/regression/simple', {
        x_name: xName,
        y_name: yName,
        x_values: xv,
        y_values: yv,
        alpha: parseNum(alpha) ?? 0.05,
        predict_x: preds,
      });
      setRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <SectionCard
          title="Simple Linear Regression & Correlation (L9)"
          subtitle="Fixes Excel's missing sign on Multiple R + adds Extrapolation & CI/PI"
          right={
            <button type="button" onClick={loadExample} className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              Load L9 Example
            </button>
          }
        >
          <div className="space-y-3 text-xs">
            <DataImporter
              assignments={[
                { key: 'x', label: 'Predictor (X)' },
                { key: 'y', label: 'Response (Y)' },
              ]}
              onAssignSingle={(key, colName, vals) => {
                if (key === 'x') { setXName(colName); setRawX(vals.join(', ')); }
                else { setYName(colName); setRawY(vals.join(', ')); }
              }}
            />

            <div>
              <input value={xName} onChange={(e) => setXName(e.target.value)} className="mb-1 rounded border border-slate-300 px-2 py-1 font-semibold" />
              <textarea rows={2} value={rawX} onChange={(e) => setRawX(e.target.value)} placeholder="X values..." className="w-full rounded border border-slate-300 p-2 font-mono" />
            </div>
            <div>
              <input value={yName} onChange={(e) => setYName(e.target.value)} className="mb-1 rounded border border-slate-300 px-2 py-1 font-semibold" />
              <textarea rows={2} value={rawY} onChange={(e) => setRawY(e.target.value)} placeholder="Y values..." className="w-full rounded border border-slate-300 p-2 font-mono" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="font-medium text-slate-700">Predict Y at X = (optional)</span>
                <input value={predictRaw} onChange={(e) => setPredictRaw(e.target.value)} placeholder="e.g. 4.2, 50" className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
              </label>
              <label>
                <span className="font-medium text-slate-700">Alpha α</span>
                <select value={alpha} onChange={(e) => setAlpha(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5">
                  <option value="0.10">0.10</option>
                  <option value="0.05">0.05</option>
                  <option value="0.01">0.01</option>
                </select>
              </label>
            </div>

            {err && <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{err}</div>}
            <button type="button" onClick={solve} className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
              Run Correlation &amp; Regression
            </button>
          </div>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {res && (
          <>
            <DecisionBanner
              decision={res.decision}
              pValue={res.coefficients[1].p_value}
              alpha={res.alpha}
              precision={precision}
              rejectText={`Reject H₀ (ρ = 0): Statistically significant ${res.strength_label} between ${res.x_name} and ${res.y_name}. Correlation does not imply causation!`}
              failText={`Do not reject H₀ (ρ = 0): Insufficient evidence of a linear relationship in the population. Do NOT rely on this equation for prediction.`}
            />

            <SectionCard title="Regression Statistics & Equation" subtitle={res.equation}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                <MetricTile label="Signed Pearson r" value={res.r_signed} precision={precision} highlight sublabel={res.strength_label} />
                <MetricTile label="Multiple R (|r|)" value={res.multiple_r} precision={precision} />
                <MetricTile label="R Square (R²)" value={res.r_square} precision={precision} highlight sublabel={`${formatHalfUp(res.r_square * 100, 1)}% explained`} />
                <MetricTile label="Adjusted R²" value={res.adj_r_square} precision={precision} />
                <MetricTile label="Standard Error" value={res.std_error} precision={precision} />
              </div>

              <div className="overflow-x-auto mb-4">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5">Term</th>
                      <th className="py-1.5">Coefficients</th>
                      <th className="py-1.5">Std Error</th>
                      <th className="py-1.5">t Stat</th>
                      <th className="py-1.5">P-value</th>
                      <th className="py-1.5">Lower 95%</th>
                      <th className="py-1.5">Upper 95%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {res.coefficients.map((c: any) => (
                      <tr key={c.term}>
                        <td className="py-1.5 font-semibold">{c.term}</td>
                        <td className="font-bold text-indigo-700">{formatHalfUp(c.coef, precision)}</td>
                        <td>{formatHalfUp(c.se, precision)}</td>
                        <td>{formatHalfUp(c.t_stat, precision)}</td>
                        <td className="font-semibold">{formatHalfUp(c.p_value, precision)}</td>
                        <td>{formatHalfUp(c.lower_ci, precision)}</td>
                        <td>{formatHalfUp(c.upper_ci, precision)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ScatterRegressionChart
                points={res.points}
                intercept={res.intercept}
                slope={res.slope}
                xName={res.x_name}
                yName={res.y_name}
              />
            </SectionCard>

            {res.predictions.length > 0 && (
              <SectionCard title="Predictions (with Extrapolation & Significance Guardrails)">
                <div className="space-y-3">
                  {res.predictions.map((pr: any, i: number) => (
                    <div key={i} className="rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700">
                          At {res.x_name} = {pr.x0} (observed range [{res.x_min}, {res.x_max}])
                        </span>
                        <span className="text-sm font-bold text-indigo-700 tabular-nums">
                          Ŷ = {formatHalfUp(pr.y_hat, precision)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 tabular-nums">
                        95% CI (Mean Response): [{formatHalfUp(pr.ci_mean_lower, precision)}, {formatHalfUp(pr.ci_mean_upper, precision)}] •
                        95% Prediction Interval (Individual): [{formatHalfUp(pr.pi_ind_lower, precision)}, {formatHalfUp(pr.pi_ind_upper, precision)}]
                      </div>
                      {(pr.is_extrapolation || !pr.model_is_significant) && (
                        <AssumptionBanner
                          ok={false}
                          title="Prediction Warning"
                          details={[
                            ...(pr.is_extrapolation ? [`EXTRAPOLATION: X = ${pr.x0} is outside observed range [${res.x_min}, ${res.x_max}] — prediction is unreliable!`] : []),
                            ...(!pr.model_is_significant ? ['Model is NOT statistically significant (p > α) — do not rely on this equation for prediction.'] : []),
                          ]}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}
          </>
        )}
      </div>
    </div>
  );
}
