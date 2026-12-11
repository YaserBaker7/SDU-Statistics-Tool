import React, { useState } from 'react';
import { apiPost, parseTextNumbers } from '../api/client';
import { DataImporter } from '../components/DataImporter';
import { TestCurveChart } from '../components/Charts';
import { DecisionBanner, MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

export function TwoSampleSolver({ precision }: { precision: PrecisionMode }) {
  const [testMode, setTestMode] = useState<'welch' | 'paired'>('welch');
  const [inputMode, setInputMode] = useState<'raw' | 'summary'>('raw');

  const [name1, setName1] = useState('Group 1');
  const [name2, setName2] = useState('Group 2');
  const [raw1, setRaw1] = useState('');
  const [raw2, setRaw2] = useState('');

  // Summary Welch
  const [sm1, setSm1] = useState('90');
  const [sv1, setSv1] = useState('5');
  const [sn1, setSn1] = useState('100');
  const [sm2, setSm2] = useState('88');
  const [sv2, setSv2] = useState('6');
  const [sn2, setSn2] = useState('100');
  const [sumIsVar, setSumIsVar] = useState(false);

  // Summary Paired
  const [pMeanD, setPMeanD] = useState('5.1');
  const [pSdD, setPSdD] = useState('3.315');
  const [pN, setPN] = useState('10');

  const [d0, setD0] = useState('0');
  const [alpha, setAlpha] = useState('0.05');
  const [tail, setTail] = useState<'two' | 'right' | 'left'>('two');

  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadExample = () => {
    setInputMode('raw');
    if (testMode === 'welch') {
      setName1('Closed');
      setName2('Open');
      setRaw1('3, 4, 3, 2, 2, 3, 4, 6, 5, 4');
      setRaw2('3, 3, 2, 2, 1, 2, 3, 5, 4, 3');
    } else {
      setName1('Before (dB)');
      setName2('After (dB)');
      setRaw1('68, 64, 72, 66, 70, 63, 74, 69, 65, 71');
      setRaw2('61, 59, 65, 60, 63, 65, 67, 62, 65, 64');
    }
  };

  const solve = async () => {
    setErr(null);
    try {
      const a = parseNum(alpha) ?? 0.05;
      const d0Val = parseNum(d0) ?? 0;
      if (testMode === 'welch') {
        const body: Record<string, unknown> = { name1, name2, d0: d0Val, alpha: a, tail };
        if (inputMode === 'raw') {
          body.values1 = await parseTextNumbers(raw1);
          body.values2 = await parseTextNumbers(raw2);
        } else {
          body.mean1 = parseNum(sm1);
          body.n1 = Number(sn1);
          body.mean2 = parseNum(sm2);
          body.n2 = Number(sn2);
          if (sumIsVar) {
            body.var1 = parseNum(sv1);
            body.var2 = parseNum(sv2);
          } else {
            body.std1 = parseNum(sv1);
            body.std2 = parseNum(sv2);
          }
        }
        const out = await apiPost('/api/hypothesis/two-sample/welch', body);
        setRes({ mode: 'welch', data: out });
      } else {
        const body: Record<string, unknown> = { name1, name2, d0: d0Val, alpha: a, tail };
        if (inputMode === 'raw') {
          body.values1 = await parseTextNumbers(raw1);
          body.values2 = await parseTextNumbers(raw2);
        } else {
          body.summary_mean_d = parseNum(pMeanD);
          body.summary_sd_d = parseNum(pSdD);
          body.summary_n = Number(pN);
        }
        const out = await apiPost('/api/hypothesis/two-sample/paired', body);
        setRes({ mode: 'paired', data: out });
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <SectionCard
          title="Two-Sample Hypothesis Tests (L7)"
          subtitle="Matches Excel Data Analysis ToolPak (including rounded integer Welch df)"
          right={
            <button type="button" onClick={loadExample} className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              Load L7 Example
            </button>
          }
        >
          <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
            <button
              type="button"
              onClick={() => { setTestMode('welch'); setRes(null); setErr(null); }}
              className={`rounded-lg border py-2 font-semibold ${testMode === 'welch' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 text-slate-700'}`}
            >
              Independent (Welch t-Test)
            </button>
            <button
              type="button"
              onClick={() => { setTestMode('paired'); setRes(null); setErr(null); }}
              className={`rounded-lg border py-2 font-semibold ${testMode === 'paired' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 text-slate-700'}`}
            >
              Dependent (Paired t-Test)
            </button>
          </div>

          <div className="flex gap-2 mb-3 text-xs">
            <button
              type="button"
              onClick={() => setInputMode('raw')}
              className={`rounded border px-2.5 py-1 font-medium ${inputMode === 'raw' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200'}`}
            >
              Raw Data Columns
            </button>
            <button
              type="button"
              onClick={() => setInputMode('summary')}
              className={`rounded border px-2.5 py-1 font-medium ${inputMode === 'summary' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200'}`}
            >
              Summary Stats
            </button>
          </div>

          {inputMode === 'raw' ? (
            <div className="space-y-3 text-xs">
              <DataImporter
                assignments={[
                  { key: 'g1', label: 'Variable 1' },
                  { key: 'g2', label: 'Variable 2' },
                ]}
                onAssignSingle={(key, colName, vals) => {
                  if (key === 'g1') { setName1(colName); setRaw1(vals.join(', ')); }
                  else { setName2(colName); setRaw2(vals.join(', ')); }
                }}
              />
              <div>
                <input value={name1} onChange={(e) => setName1(e.target.value)} className="mb-1 rounded border border-slate-300 px-2 py-1 font-semibold" />
                <textarea rows={2} value={raw1} onChange={(e) => setRaw1(e.target.value)} placeholder="Variable 1 values..." className="w-full rounded border border-slate-300 p-2 font-mono" />
              </div>
              <div>
                <input value={name2} onChange={(e) => setName2(e.target.value)} className="mb-1 rounded border border-slate-300 px-2 py-1 font-semibold" />
                <textarea rows={2} value={raw2} onChange={(e) => setRaw2(e.target.value)} placeholder="Variable 2 values..." className="w-full rounded border border-slate-300 p-2 font-mono" />
              </div>
            </div>
          ) : testMode === 'welch' ? (
            <div className="space-y-3 text-xs">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={sumIsVar} onChange={(e) => setSumIsVar(e.target.checked)} />
                Dispersion inputs are Variance (s²) instead of SD (s)
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label><span>Mean 1</span><input value={sm1} onChange={(e) => setSm1(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" /></label>
                <label><span>{sumIsVar ? 'Var 1' : 'SD 1'}</span><input value={sv1} onChange={(e) => setSv1(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" /></label>
                <label><span>n₁</span><input type="number" value={sn1} onChange={(e) => setSn1(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" /></label>
                <label><span>Mean 2</span><input value={sm2} onChange={(e) => setSm2(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" /></label>
                <label><span>{sumIsVar ? 'Var 2' : 'SD 2'}</span><input value={sv2} onChange={(e) => setSv2(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" /></label>
                <label><span>n₂</span><input type="number" value={sn2} onChange={(e) => setSn2(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" /></label>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label><span>Mean Diff D̄</span><input value={pMeanD} onChange={(e) => setPMeanD(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" /></label>
              <label><span>SD of Diff (s_D)</span><input value={pSdD} onChange={(e) => setPSdD(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" /></label>
              <label><span>Pairs (n)</span><input type="number" value={pN} onChange={(e) => setPN(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" /></label>
            </div>
          )}

          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <label>
              <span className="font-medium text-slate-700">Hyp. Diff d₀</span>
              <input value={d0} onChange={(e) => setD0(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
            </label>
            <label>
              <span className="font-medium text-slate-700">Alpha α</span>
              <select value={alpha} onChange={(e) => setAlpha(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5">
                <option value="0.10">0.10</option>
                <option value="0.05">0.05</option>
                <option value="0.01">0.01</option>
              </select>
            </label>
            <label>
              <span className="font-medium text-slate-700">Tail</span>
              <select value={tail} onChange={(e) => setTail(e.target.value as typeof tail)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5">
                <option value="two">Two-tailed</option>
                <option value="right">Right (&gt;)</option>
                <option value="left">Left (&lt;)</option>
              </select>
            </label>
          </div>

          {err && <div className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{err}</div>}
          <button type="button" onClick={solve} className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            Run Two-Sample Test
          </button>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {res && (
          <>
            <DecisionBanner
              decision={res.data.decision}
              pValue={res.data.p_active}
              alpha={res.data.alpha}
              precision={precision}
              rejectText={
                res.mode === 'welch'
                  ? `Reject H₀: Sufficient evidence at α = ${res.data.alpha} that the population means of ${res.data.name1} and ${res.data.name2} differ.`
                  : `Reject H₀: Sufficient evidence at α = ${res.data.alpha} of a non-zero population mean paired difference (note: this does not mean every individual pair changed in the same direction).`
              }
              failText={`Do not reject H₀: Insufficient evidence at α = ${res.data.alpha} of a population difference.`}
              extra={`Error risk: ${res.data.error_risk}`}
            />

            <SectionCard title={res.data.test_name} subtitle="Excel Data Analysis ToolPak Parity Table">
              <div className="overflow-x-auto mb-4">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5">Metric</th>
                      <th className="py-1.5">{res.data.name1}</th>
                      <th className="py-1.5">{res.data.name2}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    <tr><td className="py-1.5 font-medium">Mean</td><td>{formatHalfUp(res.data.mean1, precision)}</td><td>{formatHalfUp(res.data.mean2, precision)}</td></tr>
                    <tr><td className="py-1.5 font-medium">Variance</td><td>{formatHalfUp(res.data.variance1, precision)}</td><td>{formatHalfUp(res.data.variance2, precision)}</td></tr>
                    <tr><td className="py-1.5 font-medium">Std Deviation (SD)</td><td>{formatHalfUp(res.data.std1, precision)}</td><td>{formatHalfUp(res.data.std2, precision)}</td></tr>
                    <tr><td className="py-1.5 font-medium">Observations</td><td>{res.mode === 'welch' ? res.data.n1 : res.data.n}</td><td>{res.mode === 'welch' ? res.data.n2 : res.data.n}</td></tr>
                    {res.mode === 'paired' && (
                      <tr><td className="py-1.5 font-medium">Pearson Correlation</td><td colSpan={2}>{formatHalfUp(res.data.pearson_correlation, precision)}</td></tr>
                    )}
                    <tr><td className="py-1.5 font-medium">Hypothesized Mean Difference</td><td colSpan={2}>{res.data.d0}</td></tr>
                    <tr>
                      <td className="py-1.5 font-medium">df</td>
                      <td colSpan={2}>
                        {res.data.df}
                        {res.mode === 'welch' && (
                          <span className="ml-2 text-slate-400">(exact Welch–Satterthwaite ν = {formatHalfUp(res.data.df_exact, 4)})</span>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                <MetricTile label="t Stat" value={res.data.t_stat} precision={precision} highlight />
                <MetricTile label="P(T≤t) one-tail" value={res.data.p_one_tail} precision={precision} />
                <MetricTile label="t Critical one-tail" value={res.data.t_crit_one_tail} precision={precision} />
                <MetricTile label="P(T≤t) two-tail" value={res.data.p_two_tail} precision={precision} highlight />
                <MetricTile label="t Critical two-tail" value={res.data.t_crit_two_tail} precision={precision} />
              </div>

              {res.mode === 'welch' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                  <MetricTile label="Mean Diff (x̄₁ − x̄₂)" value={res.data.mean_diff} precision={precision} />
                  <MetricTile label="% Diff vs Group 2" value={res.data.pct_diff_vs_2 !== null ? `${formatHalfUp(res.data.pct_diff_vs_2, precision)}%` : '—'} precision={precision} sublabel="Check practical importance" />
                  <MetricTile label="SE of Difference" value={res.data.se_diff} precision={precision} />
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                  <MetricTile label="Mean Diff (D̄ = x̄₁ − x̄₂)" value={res.data.mean_d} precision={precision} highlight />
                  <MetricTile label="SD of Differences (s_D)" value={res.data.sd_d} precision={precision} />
                  <MetricTile label="SE(D̄)" value={res.data.se_d} precision={precision} />
                  <MetricTile
                    label="Pair Directions (+ / − / 0)"
                    value={res.data.n_positive_diff !== null ? `${res.data.n_positive_diff} / ${res.data.n_negative_diff} / ${res.data.n_zero_diff}` : '—'}
                    precision={precision}
                  />
                </div>
              )}

              <TestCurveChart curve={res.data.curve} />
            </SectionCard>
          </>
        )}
      </div>
    </div>
  );
}
