import React, { useState } from 'react';
import { apiPost, ExcelSheet } from '../api/client';
import { DataImporter } from '../components/DataImporter';
import { AssumptionBanner, MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

interface PredConfig {
  col: string;
  selected: boolean;
  type: 'numeric' | 'categorical';
  reference: string;
  categories: string[];
}

const SAMPLE_SHEET: ExcelSheet = {
  name: 'HeartDisease_Ex1',
  has_header: true,
  row_count: 15,
  columns: [
    { name: 'HeartDisease', index: 0, type: 'numeric', count: 15, numeric_values: [2.3, 3.9, 5.7, 4.7, 7.8, 8.8, 6.5, 8.7, 11.3, 12.0, 8.9, 10.4, 11.7, 10.6, 14.0], values: [], unique_categories: [] },
    { name: 'Smoking', index: 1, type: 'numeric', count: 15, numeric_values: [12, 18, 22, 25, 29, 32, 35, 38, 41, 44, 47, 50, 53, 56, 60], values: [], unique_categories: [] },
    { name: 'Biking', index: 2, type: 'numeric', count: 15, numeric_values: [22, 8, 18, 12, 25, 7, 20, 14, 6, 19, 10, 24, 9, 16, 5], values: [], unique_categories: [] },
  ],
  preview_rows: [],
  rows: [
    { HeartDisease: 2.3, Smoking: 12, Biking: 22 },
    { HeartDisease: 3.9, Smoking: 18, Biking: 8 },
    { HeartDisease: 5.7, Smoking: 22, Biking: 18 },
    { HeartDisease: 4.7, Smoking: 25, Biking: 12 },
    { HeartDisease: 7.8, Smoking: 29, Biking: 25 },
    { HeartDisease: 8.8, Smoking: 32, Biking: 7 },
    { HeartDisease: 6.5, Smoking: 35, Biking: 20 },
    { HeartDisease: 8.7, Smoking: 38, Biking: 14 },
    { HeartDisease: 11.3, Smoking: 41, Biking: 6 },
    { HeartDisease: 12.0, Smoking: 44, Biking: 19 },
    { HeartDisease: 8.9, Smoking: 47, Biking: 10 },
    { HeartDisease: 10.4, Smoking: 50, Biking: 24 },
    { HeartDisease: 11.7, Smoking: 53, Biking: 9 },
    { HeartDisease: 10.6, Smoking: 56, Biking: 16 },
    { HeartDisease: 14.0, Smoking: 60, Biking: 5 },
  ],
};

export function MultipleRegressionSolver({ precision }: { precision: PrecisionMode }) {
  const [sheet, setSheet] = useState<ExcelSheet | null>(null);
  const [yCol, setYCol] = useState('');
  const [preds, setPreds] = useState<PredConfig[]>([]);
  const [alpha, setAlpha] = useState('0.05');

  const [predictValues, setPredictValues] = useState<Record<string, string>>({});
  const [enablePredict, setEnablePredict] = useState(false);

  const [contrastCol, setContrastCol] = useState('');
  const [contrastA, setContrastA] = useState('');
  const [contrastB, setContrastB] = useState('');

  const [res, setRes] = useState<any>(null);
  const [selRes, setSelRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadSheet = (s: ExcelSheet) => {
    setSheet(s);
    setRes(null);
    setSelRes(null);
    setErr(null);
    const numCols = s.columns.filter((c) => c.type === 'numeric');
    const defaultY = numCols[0]?.name || s.columns[0]?.name || '';
    setYCol(defaultY);
    const configs: PredConfig[] = s.columns.map((c) => {
      const cats = Array.from(new Set(s.rows.map((r) => String(r[c.name] ?? '')).filter(Boolean))).sort();
      return {
        col: c.name,
        selected: c.name !== defaultY,
        type: c.type,
        reference: cats[0] || '',
        categories: cats,
      };
    });
    setPreds(configs);
    const firstCat = configs.find((p) => p.type === 'categorical' && p.col !== defaultY);
    if (firstCat) {
      setContrastCol(firstCat.col);
      setContrastA(firstCat.categories[1] || firstCat.categories[0] || '');
      setContrastB(firstCat.categories[0] || '');
    }
  };

  const activePredictors = preds
    .filter((p) => p.selected && p.col !== yCol)
    .map((p) => ({ col: p.col, type: p.type, reference: p.reference }));

  const runRegression = async () => {
    if (!sheet) {
      setErr('Upload an Excel/CSV file or load the course example first.');
      return;
    }
    setErr(null);
    try {
      let predict_input: Record<string, unknown> | null = null;
      if (enablePredict) {
        predict_input = {};
        for (const p of preds.filter((pr) => pr.selected && pr.col !== yCol)) {
          if (p.type === 'numeric') {
            const val = parseNum(predictValues[p.col] ?? '');
            if (val === null) throw new Error(`Enter a numeric prediction value for "${p.col}".`);
            predict_input[p.col] = val;
          } else {
            predict_input[p.col] = predictValues[p.col] || p.reference;
          }
        }
      }
      const catPred = preds.find((p) => p.col === contrastCol && p.selected && p.type === 'categorical' && p.col !== yCol);
      const contrast =
        catPred && contrastA && contrastB && contrastA !== contrastB
          ? { col: contrastCol, level_a: contrastA, level_b: contrastB }
          : null;

      const out = await apiPost('/api/regression/multiple', {
        rows: sheet.rows,
        y_col: yCol,
        predictors: activePredictors,
        alpha: parseNum(alpha) ?? 0.05,
        predict_input,
        contrast,
      });
      setRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const runSelection = async (method: 'backward' | 'forward') => {
    if (!sheet) return;
    setErr(null);
    try {
      const out = await apiPost('/api/regression/select', {
        rows: sheet.rows,
        y_col: yCol,
        predictors: activePredictors,
        method,
        alpha: parseNum(alpha) ?? 0.05,
      });
      setSelRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <SectionCard
          title="Multiple Regression & Auto Dummies (L10)"
          subtitle="Handles non-contiguous columns, auto k−1 dummies, Forward & Backward selection"
          right={
            <button
              type="button"
              onClick={() => loadSheet(SAMPLE_SHEET)}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700"
            >
              Load L10 Example
            </button>
          }
        >
          <DataImporter assignments={[]} onExcelSheetLoaded={loadSheet} />

          {sheet && (
            <div className="mt-4 space-y-4 text-xs">
              <div className="text-slate-600 font-medium">
                Loaded <strong>{sheet.name}</strong> ({sheet.row_count} rows, {sheet.columns.length} columns)
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Dependent Variable (Y)</span>
                <select
                  value={yCol}
                  onChange={(e) => {
                    const nextY = e.target.value;
                    setYCol(nextY);
                    setPreds(preds.map((p) => (p.col === nextY ? { ...p, selected: false } : p)));
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                >
                  {sheet.columns.filter((c) => c.type === 'numeric').map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </label>

              <div>
                <div className="font-semibold text-slate-700 mb-1.5">Independent Variables (X)</div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {preds
                    .filter((p) => p.col !== yCol)
                    .map((p) => (
                      <div key={p.col} className="rounded-lg border border-slate-200 bg-slate-50 p-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-2 font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={p.selected}
                              onChange={(e) =>
                                setPreds(preds.map((x) => (x.col === p.col ? { ...x, selected: e.target.checked } : x)))
                              }
                            />
                            {p.col}
                          </label>
                          <select
                            value={p.type}
                            onChange={(e) =>
                              setPreds(preds.map((x) => (x.col === p.col ? { ...x, type: e.target.value as 'numeric' | 'categorical' } : x)))
                            }
                            className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
                          >
                            <option value="numeric">Numeric</option>
                            <option value="categorical">Categorical (k−1 Dummies)</option>
                          </select>
                        </div>
                        {p.selected && p.type === 'categorical' && (
                          <div className="flex items-center gap-2 pl-5">
                            <span className="text-[11px] text-slate-500">Reference Category:</span>
                            <select
                              value={p.reference}
                              onChange={(e) =>
                                setPreds(preds.map((x) => (x.col === p.col ? { ...x, reference: e.target.value } : x)))
                              }
                              className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
                            >
                              {p.categories.map((cat) => (
                                <option key={cat} value={cat}>{cat}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2">
                <label className="flex items-center gap-2 font-semibold text-slate-700">
                  <input type="checkbox" checked={enablePredict} onChange={(e) => setEnablePredict(e.target.checked)} />
                  Predict Ŷ for new values
                </label>
                {enablePredict && (
                  <div className="grid grid-cols-2 gap-2">
                    {preds
                      .filter((p) => p.selected && p.col !== yCol)
                      .map((p) => (
                        <label key={p.col}>
                          <span className="text-[11px] text-slate-600">{p.col}</span>
                          {p.type === 'numeric' ? (
                            <input
                              value={predictValues[p.col] ?? ''}
                              onChange={(e) => setPredictValues({ ...predictValues, [p.col]: e.target.value })}
                              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1"
                            />
                          ) : (
                            <select
                              value={predictValues[p.col] ?? p.reference}
                              onChange={(e) => setPredictValues({ ...predictValues, [p.col]: e.target.value })}
                              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1"
                            >
                              {p.categories.map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </select>
                          )}
                        </label>
                      ))}
                  </div>
                )}
              </div>

              {preds.some((p) => p.selected && p.type === 'categorical' && p.categories.length >= 3) && (
                <div className="border-t border-slate-200 pt-3 space-y-2">
                  <div className="font-semibold text-slate-700">Compare Non-Reference Categories (b_A − b_B)</div>
                  <div className="grid grid-cols-3 gap-2">
                    <select value={contrastCol} onChange={(e) => setContrastCol(e.target.value)} className="rounded border border-slate-300 px-2 py-1">
                      {preds.filter((p) => p.selected && p.type === 'categorical').map((p) => (
                        <option key={p.col} value={p.col}>{p.col}</option>
                      ))}
                    </select>
                    <select value={contrastA} onChange={(e) => setContrastA(e.target.value)} className="rounded border border-slate-300 px-2 py-1">
                      {(preds.find((p) => p.col === contrastCol)?.categories || []).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <select value={contrastB} onChange={(e) => setContrastB(e.target.value)} className="rounded border border-slate-300 px-2 py-1">
                      {(preds.find((p) => p.col === contrastCol)?.categories || []).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <label className="block">
                <span className="font-medium text-slate-700">Alpha α</span>
                <select value={alpha} onChange={(e) => setAlpha(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5">
                  <option value="0.10">0.10</option>
                  <option value="0.05">0.05</option>
                  <option value="0.01">0.01</option>
                </select>
              </label>

              {err && <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{err}</div>}

              <button type="button" onClick={runRegression} className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                Fit Multiple Regression
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => runSelection('backward')} className="rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Run Backward Elimination
                </button>
                <button type="button" onClick={() => runSelection('forward')} className="rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Run Forward Selection
                </button>
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {res && (
          <>
            <SectionCard title="Excel SUMMARY OUTPUT (Multiple Regression)" subtitle={res.equation}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                <MetricTile label="Multiple R" value={res.multiple_r} precision={precision} />
                <MetricTile label="R Square" value={res.r_square} precision={precision} highlight />
                <MetricTile label="Adjusted R Square" value={res.adj_r_square} precision={precision} highlight />
                <MetricTile label="Standard Error" value={res.std_error} precision={precision} />
                <MetricTile label="Observations" value={res.n} precision={precision} raw />
              </div>

              <div className="overflow-x-auto mb-4">
                <table className="w-full text-xs mb-4">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5">ANOVA</th>
                      <th className="py-1.5">df</th>
                      <th className="py-1.5">SS</th>
                      <th className="py-1.5">MS</th>
                      <th className="py-1.5">F</th>
                      <th className="py-1.5">Significance F</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    <tr>
                      <td className="py-1.5 font-semibold">Regression</td>
                      <td>{res.anova.regression.df}</td>
                      <td>{formatHalfUp(res.anova.regression.ss, precision)}</td>
                      <td>{formatHalfUp(res.anova.regression.ms, precision)}</td>
                      <td>{formatHalfUp(res.anova.regression.f, precision)}</td>
                      <td className="font-semibold text-indigo-700">{formatHalfUp(res.anova.regression.significance_f, precision)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-semibold">Residual</td>
                      <td>{res.anova.residual.df}</td>
                      <td>{formatHalfUp(res.anova.residual.ss, precision)}</td>
                      <td>{formatHalfUp(res.anova.residual.ms, precision)}</td>
                      <td></td><td></td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-semibold">Total</td>
                      <td>{res.anova.total.df}</td>
                      <td>{formatHalfUp(res.anova.total.ss, precision)}</td>
                      <td></td><td></td><td></td>
                    </tr>
                  </tbody>
                </table>

                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5">Variable / Term</th>
                      <th className="py-1.5">Coefficients</th>
                      <th className="py-1.5">Std Error</th>
                      <th className="py-1.5">t Stat</th>
                      <th className="py-1.5">P-value</th>
                      <th className="py-1.5">95% CI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {res.coefficients.map((c: any) => (
                      <tr key={c.term} className={c.significant && c.term !== 'Intercept' ? 'bg-indigo-50/40' : ''}>
                        <td className="py-1.5 font-semibold">{c.term}</td>
                        <td className="font-bold text-indigo-700">{formatHalfUp(c.coef, precision)}</td>
                        <td>{formatHalfUp(c.se, precision)}</td>
                        <td>{formatHalfUp(c.t_stat, precision)}</td>
                        <td className={`font-semibold ${c.term !== 'Intercept' && c.significant ? 'text-emerald-700' : 'text-slate-600'}`}>
                          {formatHalfUp(c.p_value, precision)} {c.term !== 'Intercept' ? (c.significant ? '✓' : '(ns)') : ''}
                        </td>
                        <td>[{formatHalfUp(c.lower_ci, precision)}, {formatHalfUp(c.upper_ci, precision)}]</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1 text-xs text-slate-600 bg-slate-50 rounded-xl p-3">
                <div className="font-semibold text-slate-800 mb-1">Coefficient Interpretations:</div>
                {res.interpretations.map((line: string, i: number) => (
                  <div key={i}>• {line}</div>
                ))}
              </div>
            </SectionCard>

            {res.prediction && (
              <SectionCard title="Multiple Regression Prediction">
                <div className="grid grid-cols-3 gap-2.5 mb-2">
                  <MetricTile label={`Predicted Ŷ (${res.y_col})`} value={res.prediction.y_hat} precision={precision} highlight />
                  <MetricTile
                    label="95% CI (Mean)"
                    value={`[${formatHalfUp(res.prediction.ci_mean_lower, precision)}, ${formatHalfUp(res.prediction.ci_mean_upper, precision)}]`}
                    precision={precision}
                  />
                  <MetricTile
                    label="95% PI (Individual)"
                    value={`[${formatHalfUp(res.prediction.pi_ind_lower, precision)}, ${formatHalfUp(res.prediction.pi_ind_upper, precision)}]`}
                    precision={precision}
                  />
                </div>
                {res.prediction.is_extrapolation && (
                  <AssumptionBanner ok={false} title="Extrapolation Warning" details={res.prediction.extrapolation_warnings} />
                )}
              </SectionCard>
            )}

            {res.contrast && (
              <SectionCard title={`Category Contrast: ${res.contrast.level_a} − ${res.contrast.level_b}`}>
                <div className="grid grid-cols-3 gap-2.5">
                  <MetricTile label="b_A − b_B" value={res.contrast.diff} precision={precision} highlight />
                  <MetricTile label="Std Error" value={res.contrast.se} precision={precision} />
                  <MetricTile label="P-value" value={res.contrast.p_value} precision={precision} />
                </div>
              </SectionCard>
            )}
          </>
        )}

        {selRes && (
          <SectionCard
            title={`Automated ${selRes.method === 'backward' ? 'Backward Elimination' : 'Forward Selection'} (α = ${selRes.alpha})`}
            subtitle={`Selected predictors: ${selRes.selected_terms.join(', ') || 'None (Intercept only)'}`}
          >
            <div className="space-y-2 text-xs">
              {selRes.steps.map((s: any) => (
                <div key={s.step} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <div className="font-semibold text-slate-900">Step {s.step}: {s.action}</div>
                  <div className="text-slate-600 mt-0.5 tabular-nums">
                    R² = {formatHalfUp(s.r_square, precision)} • Adjusted R² = {formatHalfUp(s.adj_r_square, precision)} • Active: [{s.variables.join(', ')}]
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
