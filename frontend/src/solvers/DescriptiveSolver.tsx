import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiPost, parseTextNumbers } from '../api/client';
import { DataImporter } from '../components/DataImporter';
import { HistogramChart } from '../components/Charts';
import { MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp } from '../utils/format';

interface DatasetInput {
  name: string;
  raw: string;
}

export function DescriptiveSolver({ precision }: { precision: PrecisionMode }) {
  const [datasets, setDatasets] = useState<DatasetInput[]>([
    { name: 'Sample 1', raw: '' },
  ]);
  const [percentilesRaw, setPercentilesRaw] = useState('25, 50, 75');
  const [ranksRaw, setRanksRaw] = useState('');
  const [clPercent, setClPercent] = useState('95');
  const [binWidth, setBinWidth] = useState('');
  const [numBins, setNumBins] = useState('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadExample = () => {
    setDatasets([
      {
        name: 'Classroom A',
        raw: '156, 175, 189, 165, 160, 154, 158, 170, 171, 169, 180, 175, 172, 169, 162',
      },
      {
        name: 'Classroom B',
        raw: '185, 175, 169, 182, 179, 163, 191, 182, 180, 174, 161, 180, 176, 174, 182, 173',
      },
    ]);
    setPercentilesRaw('10, 25, 50, 75, 80');
    setRanksRaw('169, 175');
    setClPercent('95');
  };

  const calculate = async () => {
    setError(null);
    setLoading(true);
    try {
      const parsedDatasets = [];
      for (const ds of datasets) {
        const vals = await parseTextNumbers(ds.raw);
        if (!vals.length) {
          throw new Error(`Dataset "${ds.name}" has no numeric values.`);
        }
        parsedDatasets.push({ name: ds.name || 'Sample', values: vals });
      }
      const pcts = percentilesRaw.trim() ? await parseTextNumbers(percentilesRaw) : [];
      const ranks = ranksRaw.trim() ? await parseTextNumbers(ranksRaw) : [];
      const cl = Number(clPercent) / 100;
      const res = await apiPost('/api/descriptive', {
        datasets: parsedDatasets,
        percentiles: pcts,
        percentrank_targets: ranks,
        confidence_level: cl > 0 && cl < 1 ? cl : 0.95,
        bin_width: binWidth.trim() ? Number(binWidth) : null,
        num_bins: numBins.trim() ? Number(numBins) : null,
      });
      setResult(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Calculation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <SectionCard
          title="Input Data & Options"
          subtitle="Matches Excel Data Analysis -> Descriptive Statistics, PERCENTILE.INC, PERCENTRANK.INC, SKEW, KURT"
          right={
            <button
              type="button"
              onClick={loadExample}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              Load Course Example
            </button>
          }
        >
          <div className="space-y-4">
            <DataImporter
              assignments={[{ key: 'multi', label: 'Datasets', multiple: true }]}
              onAssignSingle={(_, name, values) => {
                setDatasets([{ name, raw: values.join(', ') }]);
              }}
              onAssignMultiple={(_, cols) => {
                if (cols.length > 0) {
                  setDatasets(cols.map((c) => ({ name: c.name, raw: c.values.join(', ') })));
                }
              }}
            />

            <div className="space-y-3">
              {datasets.map((ds, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={ds.name}
                      onChange={(e) => {
                        const next = [...datasets];
                        next[idx].name = e.target.value;
                        setDatasets(next);
                      }}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                    />
                    {datasets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setDatasets(datasets.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <textarea
                    value={ds.raw}
                    onChange={(e) => {
                      const next = [...datasets];
                      next[idx].raw = e.target.value;
                      setDatasets(next);
                    }}
                    rows={3}
                    placeholder="Enter values separated by commas, spaces, or newlines..."
                    className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-mono"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setDatasets([...datasets, { name: `Sample ${datasets.length + 1}`, raw: '' }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Group to Compare Side-by-Side
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="block text-xs">
                <span className="font-medium text-slate-700">Percentiles (e.g. 10, 25, 80)</span>
                <input
                  type="text"
                  value={percentilesRaw}
                  onChange={(e) => setPercentilesRaw(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </label>
              <label className="block text-xs">
                <span className="font-medium text-slate-700">Percentile Rank of x (e.g. 12, 65)</span>
                <input
                  type="text"
                  value={ranksRaw}
                  onChange={(e) => setRanksRaw(e.target.value)}
                  placeholder="Optional target x"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </label>
              <label className="block text-xs">
                <span className="font-medium text-slate-700">Confidence Level (%)</span>
                <input
                  type="number"
                  value={clPercent}
                  onChange={(e) => setClPercent(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700">Bin Width</span>
                  <input
                    type="number"
                    step="any"
                    value={binWidth}
                    onChange={(e) => setBinWidth(e.target.value)}
                    placeholder="Auto"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-slate-700"># Bins</span>
                  <input
                    type="number"
                    value={numBins}
                    onChange={(e) => setNumBins(e.target.value)}
                    placeholder="Auto"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                  />
                </label>
              </div>
            </div>

            {error && <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{error}</div>}

            <button
              type="button"
              onClick={calculate}
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Calculating...' : 'Calculate Descriptive Statistics'}
            </button>
          </div>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {!result ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            Enter or upload sample values on the left and click <strong>Calculate Descriptive Statistics</strong>.
          </div>
        ) : (
          <>
            {result.comparison && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3.5 text-xs text-indigo-950 font-medium">
                {result.comparison.summary}
              </div>
            )}

            {result.datasets.map((ds: any, idx: number) => (
              <SectionCard
                key={idx}
                title={`${ds.name} (n = ${ds.count})`}
                subtitle={`Skewness: ${ds.skewness_label} • Kurtosis: ${ds.kurtosis_label}`}
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile label="Mean" value={ds.mean} precision={precision} highlight />
                  <MetricTile label="Median (Q2)" value={ds.median} precision={precision} highlight />
                  <MetricTile label="Mode(s)" value={ds.modes.label} precision={precision} />
                  <MetricTile label="Sample SD (s)" value={ds.sample_std} precision={precision} highlight />
                  <MetricTile label="Sample Var (s²)" value={ds.sample_variance} precision={precision} />
                  <MetricTile label="Standard Error" value={ds.standard_error} precision={precision} />
                  <MetricTile label="Pop SD (σ)" value={ds.pop_std} precision={precision} />
                  <MetricTile label="Pop Var (σ²)" value={ds.pop_variance} precision={precision} />
                  <MetricTile label="Min" value={ds.min} precision={precision} />
                  <MetricTile label="Max" value={ds.max} precision={precision} />
                  <MetricTile label="Range" value={ds.range} precision={precision} />
                  <MetricTile label="Sum" value={ds.sum} precision={precision} />
                  <MetricTile label="Q1 (P25)" value={ds.q1} precision={precision} />
                  <MetricTile label="Q3 (P75)" value={ds.q3} precision={precision} />
                  <MetricTile label="IQR (Q3−Q1)" value={ds.iqr} precision={precision} />
                  <MetricTile label="Skewness (=SKEW)" value={ds.skewness} precision={precision} />
                  <MetricTile label="Kurtosis (=KURT)" value={ds.kurtosis} precision={precision} />
                  <MetricTile
                    label={`CI Margin (${(ds.confidence_level * 100).toFixed(0)}%)`}
                    value={ds.confidence_margin}
                    precision={precision}
                  />
                  <MetricTile
                    label="CI Lower–Upper"
                    value={
                      ds.ci_lower !== null
                        ? `[${formatHalfUp(ds.ci_lower, precision)}, ${formatHalfUp(ds.ci_upper, precision)}]`
                        : '—'
                    }
                    precision={precision}
                  />
                  <MetricTile
                    label="Outliers (1.5×IQR)"
                    value={
                      ds.outliers.length
                        ? ds.outliers.map((o: number) => formatHalfUp(o, precision)).join(', ')
                        : 'None'
                    }
                    precision={precision}
                    sublabel={`Fences: [${formatHalfUp(ds.lower_fence, precision)}, ${formatHalfUp(ds.upper_fence, precision)}]`}
                  />
                </div>

                {(ds.percentiles.length > 0 || ds.percent_ranks.length > 0) && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {ds.percentiles.length > 0 && (
                      <div className="rounded-xl border border-slate-200 p-3">
                        <div className="text-xs font-semibold text-slate-700 mb-2">PERCENTILE.INC</div>
                        <div className="space-y-1 text-xs">
                          {ds.percentiles.map((p: any, i: number) => (
                            <div key={i} className="flex justify-between tabular-nums">
                              <span className="text-slate-600">{p.k_percent}th percentile</span>
                              <span className="font-semibold text-slate-900">{formatHalfUp(p.value, precision)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {ds.percent_ranks.length > 0 && (
                      <div className="rounded-xl border border-slate-200 p-3">
                        <div className="text-xs font-semibold text-slate-700 mb-2">PERCENTRANK.INC (%)</div>
                        <div className="space-y-1 text-xs">
                          {ds.percent_ranks.map((r: any, i: number) => (
                            <div key={i} className="flex justify-between tabular-nums">
                              <span className="text-slate-600">Rank of x = {r.target}</span>
                              <span className="font-semibold text-slate-900">
                                {r.valid ? `${formatHalfUp(r.percent_rank, precision)}%` : r.error}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4">
                  <div className="text-xs font-semibold text-slate-700 mb-1">Histogram</div>
                  <HistogramChart bins={ds.histogram.bins} />
                </div>
              </SectionCard>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
