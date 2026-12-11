import React, { useState } from 'react';
import { apiPost, parseTextNumbers } from '../api/client';
import { DataImporter } from '../components/DataImporter';
import { TestCurveChart } from '../components/Charts';
import { DecisionBanner, MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

export function OneSampleSolver({ precision }: { precision: PrecisionMode }) {
  const [inputMode, setInputMode] = useState<'raw' | 'summary'>('raw');
  const [rawText, setRawText] = useState('');
  const [sumMean, setSumMean] = useState('');
  const [sumDisp, setSumDisp] = useState('');
  const [sumIsVar, setSumIsVar] = useState(false);
  const [sumN, setSumN] = useState('');

  const [mu0, setMu0] = useState('');
  const [alpha, setAlpha] = useState('0.05');
  const [tail, setTail] = useState<'two' | 'right' | 'left'>('two');
  const [testType, setTestType] = useState<'t' | 'z'>('t');
  const [clPercent, setClPercent] = useState('95');

  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadExample = () => {
    setInputMode('raw');
    setRawText('5460, 5900, 6090, 6310, 7160, 8440, 9930');
    setMu0('5475');
    setAlpha('0.05');
    setTail('two');
    setTestType('t');
    setClPercent('99');
  };

  const solve = async () => {
    setErr(null);
    try {
      const cl = Number(clPercent) / 100;
      const body: Record<string, unknown> = {
        mu0: mu0.trim() ? parseNum(mu0) : null,
        alpha: parseNum(alpha) ?? 0.05,
        tail,
        test_type: testType,
        confidence_level: cl > 0 && cl < 1 ? cl : null,
      };
      if (inputMode === 'raw') {
        const vals = await parseTextNumbers(rawText);
        if (vals.length < 2) throw new Error('Enter at least 2 sample values.');
        body.values = vals;
      } else {
        body.summary_mean = parseNum(sumMean);
        body.summary_n = Number(sumN);
        if (sumIsVar) body.summary_var = parseNum(sumDisp);
        else body.summary_std = parseNum(sumDisp);
      }
      const out = await apiPost('/api/hypothesis/one-sample', body);
      setRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <SectionCard
          title="One-Sample Hypothesis Test & CI (L6)"
          subtitle="Native One-Sample t-test without Excel's dummy-column workaround"
          right={
            <button type="button" onClick={loadExample} className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              Load L6 Example
            </button>
          }
        >
          <div className="flex gap-2 mb-3 text-xs">
            <button
              type="button"
              onClick={() => setInputMode('raw')}
              className={`rounded-lg border px-3 py-1.5 font-semibold ${inputMode === 'raw' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'}`}
            >
              Raw Sample Data
            </button>
            <button
              type="button"
              onClick={() => setInputMode('summary')}
              className={`rounded-lg border px-3 py-1.5 font-semibold ${inputMode === 'summary' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'}`}
            >
              Summary Stats (x̄, s, n)
            </button>
          </div>

          {inputMode === 'raw' ? (
            <div className="space-y-3">
              <DataImporter
                assignments={[{ key: 'sample', label: 'Sample Column' }]}
                onAssignSingle={(_, __, vals) => setRawText(vals.join(', '))}
              />
              <textarea
                rows={3}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste sample values..."
                className="w-full rounded-lg border border-slate-300 p-2 text-xs font-mono"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label>
                <span className="font-medium text-slate-700">Sample Mean (x̄)</span>
                <input value={sumMean} onChange={(e) => setSumMean(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
              </label>
              <label>
                <span className="font-medium text-slate-700">Sample Size (n)</span>
                <input type="number" value={sumN} onChange={(e) => setSumN(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
              </label>
              <label>
                <span className="font-medium text-slate-700">{sumIsVar ? 'Variance (s²)' : 'SD (s or σ)'}</span>
                <input value={sumDisp} onChange={(e) => setSumDisp(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
              </label>
              <label className="flex items-center gap-1.5 pt-5">
                <input type="checkbox" checked={sumIsVar} onChange={(e) => setSumIsVar(e.target.checked)} />
                Input is Variance
              </label>
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <label>
              <span className="font-medium text-slate-700">Hypothesized Mean μ₀ (optional)</span>
              <input value={mu0} onChange={(e) => setMu0(e.target.value)} placeholder="Leave blank for CI only" className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </label>
            <label>
              <span className="font-medium text-slate-700">Significance α</span>
              <select value={alpha} onChange={(e) => setAlpha(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5">
                <option value="0.10">0.10 (90% CL)</option>
                <option value="0.05">0.05 (95% CL)</option>
                <option value="0.01">0.01 (99% CL)</option>
              </select>
            </label>
            <label>
              <span className="font-medium text-slate-700">Alternative H₁</span>
              <select value={tail} onChange={(e) => setTail(e.target.value as typeof tail)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5">
                <option value="two">Two-tailed (μ ≠ μ₀) [Course Default]</option>
                <option value="right">Right-tailed (μ &gt; μ₀)</option>
                <option value="left">Left-tailed (μ &lt; μ₀)</option>
              </select>
            </label>
            <label>
              <span className="font-medium text-slate-700">Test Type &amp; Custom CI %</span>
              <div className="mt-1 flex gap-1.5">
                <select value={testType} onChange={(e) => setTestType(e.target.value as typeof testType)} className="rounded border border-slate-300 px-2 py-1.5">
                  <option value="t">t-test</option>
                  <option value="z">z-test (known σ)</option>
                </select>
                <input type="number" value={clPercent} onChange={(e) => setClPercent(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1.5" title="Confidence Level %" />
              </div>
            </label>
          </div>

          {err && <div className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{err}</div>}
          <button type="button" onClick={solve} className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            Run One-Sample Analysis
          </button>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {res && (
          <>
            {res.test && (
              <DecisionBanner
                decision={res.test.decision}
                pValue={res.test.p_active}
                alpha={res.test.alpha}
                precision={precision}
                rejectText={`At α = ${res.test.alpha}, there is sufficient statistical evidence that the population mean differs from ${res.test.mu0}.`}
                failText={`At α = ${res.test.alpha}, there is insufficient statistical evidence to reject H₀ (μ = ${res.test.mu0} remains plausible).`}
                extra={`Error risk: ${res.test.error_risk}`}
              />
            )}

            <SectionCard title="Sample Summary & Confidence Intervals">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                <MetricTile label="Mean (x̄)" value={res.mean} precision={precision} highlight />
                <MetricTile label="SD (s)" value={res.std} precision={precision} />
                <MetricTile label="Variance (s²)" value={res.variance} precision={precision} />
                <MetricTile label="Std Error (SE)" value={res.standard_error} precision={precision} />
                <MetricTile label="n (df = n−1)" value={`${res.n} (df=${res.df})`} precision={precision} />
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 mb-4 text-xs">
                <div className="font-bold text-indigo-900">
                  Selected {res.ci_active.confidence_percent.toFixed(0)}% Confidence Interval: [
                  {formatHalfUp(res.ci_active.lower, precision)}, {formatHalfUp(res.ci_active.upper, precision)}]
                </div>
                <div className="text-indigo-800 mt-0.5 tabular-nums">
                  Margin of Error (Excel Confidence Level) = ±{formatHalfUp(res.ci_active.margin, precision)}
                  {res.ci_active.contains_mu0 !== null && (
                    <span className="ml-2 font-semibold">
                      • μ₀ = {res.test.mu0} is {res.ci_active.contains_mu0 ? 'INSIDE CI (supports H₀)' : 'OUTSIDE CI (rejects H₀)'}
                    </span>
                  )}
                </div>
              </div>

              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-1.5">Confidence Level</th>
                    <th className="py-1.5">Critical Value</th>
                    <th className="py-1.5">Margin (±E)</th>
                    <th className="py-1.5">Lower Limit</th>
                    <th className="py-1.5">Upper Limit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {res.ci_table.map((row: any) => (
                    <tr key={row.confidence_percent}>
                      <td className="py-1.5 font-semibold">{row.confidence_percent.toFixed(0)}%</td>
                      <td className="py-1.5">{formatHalfUp(row.crit, precision)}</td>
                      <td className="py-1.5">{formatHalfUp(row.margin, precision)}</td>
                      <td className="py-1.5 font-semibold">{formatHalfUp(row.lower, precision)}</td>
                      <td className="py-1.5 font-semibold">{formatHalfUp(row.upper, precision)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </SectionCard>

            {res.test && (
              <SectionCard title="Excel-Format Hypothesis Test Table">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                  <MetricTile label={`${res.test.test_type.toUpperCase()} Stat`} value={res.test.stat_obs} precision={precision} highlight />
                  <MetricTile label="P(T≤t) one-tail" value={res.test.p_one_tail} precision={precision} />
                  <MetricTile label="t Critical one-tail" value={res.test.crit_one_tail} precision={precision} />
                  <MetricTile label="P(T≤t) two-tail" value={res.test.p_two_tail} precision={precision} highlight />
                  <MetricTile label="t Critical two-tail" value={res.test.crit_two_tail} precision={precision} />
                </div>

                {res.curve && <TestCurveChart curve={res.curve} />}
              </SectionCard>
            )}
          </>
        )}
      </div>
    </div>
  );
}
