import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiPost } from '../api/client';
import { DiscreteBarChart } from '../components/Charts';
import { MetricTile, SectionCard, ValidationAlert } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

export function DiscreteRVSolver({ precision }: { precision: PrecisionMode }) {
  const [tab, setTab] = useState<'custom' | 'binomial'>('custom');

  // Custom PMF/CDF state
  const [inputMode, setInputMode] = useState<'pmf' | 'cdf'>('pmf');
  const [rows, setRows] = useState([
    { x: '0', p: '0.20' },
    { x: '1', p: '0.30' },
    { x: '2', p: '0.25' },
    { x: '3', p: '0.15' },
    { x: '4', p: '0.07' },
    { x: '5', p: '0.03' },
  ]);
  const [queryX, setQueryX] = useState('2');
  const [intA, setIntA] = useState('2');
  const [intB, setIntB] = useState('4');
  const [transformType, setTransformType] = useState<'none' | 'linear' | 'square'>('none');
  const [transA, setTransA] = useState('1');
  const [transB, setTransB] = useState('0');
  const [customRes, setCustomRes] = useState<any>(null);

  // Binomial state
  const [binN, setBinN] = useState('25');
  const [binP, setBinP] = useState('0.08');
  const [binK, setBinK] = useState('2');
  const [binA, setBinA] = useState('0');
  const [binB, setBinB] = useState('2');
  const [binQ, setBinQ] = useState('');
  const [binRes, setBinRes] = useState<any>(null);

  const [err, setErr] = useState<string | null>(null);

  const solveCustom = async () => {
    setErr(null);
    try {
      const parsedRows = rows.map((r) => {
        const xv = parseNum(r.x);
        const pv = parseNum(r.p);
        if (xv === null || pv === null) throw new Error(`Invalid number in row (${r.x}, ${r.p}).`);
        return { x: xv, p: pv };
      });
      const res = await apiPost('/api/discrete/custom', {
        mode: inputMode,
        rows: parsedRows,
        query_x: queryX.trim() ? parseNum(queryX) : null,
        interval_a: intA.trim() ? parseNum(intA) : null,
        interval_b: intB.trim() ? parseNum(intB) : null,
        transform_type: transformType,
        transform_a: Number(transA) || 1,
        transform_b: Number(transB) || 0,
      });
      setCustomRes(res);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const solveBinomial = async () => {
    setErr(null);
    try {
      const res = await apiPost('/api/discrete/binomial', {
        n: Number(binN),
        p: parseNum(binP),
        k: binK.trim() ? Number(binK) : null,
        interval_a: binA.trim() ? Number(binA) : null,
        interval_b: binB.trim() ? Number(binB) : null,
        quantile_prob: binQ.trim() ? parseNum(binQ) : null,
      });
      setBinRes(res);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => { setTab('custom'); setErr(null); }}
          className={`rounded-lg px-3 py-1.5 ${tab === 'custom' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
        >
          Custom PMF / CDF Table
        </button>
        <button
          type="button"
          onClick={() => { setTab('binomial'); setErr(null); }}
          className={`rounded-lg px-3 py-1.5 ${tab === 'binomial' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
        >
          Binomial &amp; Bernoulli (BINOM.DIST)
        </button>
      </div>

      {err && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{err}</div>}

      {tab === 'custom' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionCard title="PMF / CDF Input Table" subtitle="Supports fractions like 1/3, -1/22">
              <div className="flex gap-2 mb-3 text-xs">
                {(['pmf', 'cdf'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setInputMode(m)}
                    className={`rounded-lg border px-3 py-1.5 font-semibold ${
                      inputMode === m ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {m === 'pmf' ? 'Input is PMF f(x) = P(X=x)' : 'Input is CDF F(x) = P(X≤x)'}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                {rows.map((r, idx) => (
                  <div key={idx} className="grid grid-cols-11 gap-2 items-center text-xs">
                    <input
                      className="col-span-5 rounded border border-slate-300 px-2 py-1"
                      value={r.x}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].x = e.target.value;
                        setRows(next);
                      }}
                      placeholder="x"
                    />
                    <input
                      className="col-span-5 rounded border border-slate-300 px-2 py-1"
                      value={r.p}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].p = e.target.value;
                        setRows(next);
                      }}
                      placeholder={inputMode === 'pmf' ? 'P(X=x)' : 'P(X≤x)'}
                    />
                    <button
                      type="button"
                      onClick={() => rows.length > 1 && setRows(rows.filter((_, i) => i !== idx))}
                      className="col-span-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setRows([...rows, { x: '', p: '' }])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 mt-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Outcome Row
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
                <label>
                  <span className="font-medium text-slate-700">Query x</span>
                  <input value={queryX} onChange={(e) => setQueryX(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" />
                </label>
                <label>
                  <span className="font-medium text-slate-700">Interval a</span>
                  <input value={intA} onChange={(e) => setIntA(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" />
                </label>
                <label>
                  <span className="font-medium text-slate-700">Interval b</span>
                  <input value={intB} onChange={(e) => setIntB(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1" />
                </label>
              </div>

              <div className="mt-3 border-t border-slate-200 pt-3 text-xs space-y-2">
                <div className="font-medium text-slate-700">Optional Transformation Y</div>
                <select
                  value={transformType}
                  onChange={(e) => setTransformType(e.target.value as typeof transformType)}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                >
                  <option value="none">None</option>
                  <option value="linear">Linear Y = a·X + b</option>
                  <option value="square">Quadratic Y = X²</option>
                </select>
                {transformType === 'linear' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input value={transA} onChange={(e) => setTransA(e.target.value)} placeholder="a" className="rounded border border-slate-300 px-2 py-1" />
                    <input value={transB} onChange={(e) => setTransB(e.target.value)} placeholder="b" className="rounded border border-slate-300 px-2 py-1" />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={solveCustom}
                className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Analyze Discrete Distribution
              </button>
            </SectionCard>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {customRes && (
              <>
                <ValidationAlert errors={customRes.validation_errors} />
                {customRes.is_valid && (
                  <SectionCard title="Discrete RV Summary & Queries">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <MetricTile label="E[X] (Mean)" value={customRes.mean} precision={precision} highlight />
                      <MetricTile label="Var(X)" value={customRes.variance} precision={precision} highlight />
                      <MetricTile label="SD (σ_X)" value={customRes.std} precision={precision} highlight />
                      <MetricTile label="Mode(s)" value={customRes.modes.join(', ')} precision={precision} />
                    </div>

                    {customRes.point_query && (
                      <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <MetricTile label={`P(X = ${customRes.point_query.x})`} value={customRes.point_query.p_eq} precision={precision} />
                        <MetricTile label={`P(X ≤ ${customRes.point_query.x})`} value={customRes.point_query.p_le} precision={precision} />
                        <MetricTile label={`P(X < ${customRes.point_query.x})`} value={customRes.point_query.p_lt} precision={precision} />
                        <MetricTile label={`P(X ≥ ${customRes.point_query.x})`} value={customRes.point_query.p_ge} precision={precision} />
                        <MetricTile label={`P(X > ${customRes.point_query.x})`} value={customRes.point_query.p_gt} precision={precision} />
                      </div>
                    )}

                    {customRes.interval_query && (
                      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <MetricTile label={`P(${customRes.interval_query.a} ≤ X ≤ ${customRes.interval_query.b})`} value={customRes.interval_query.p_a_le_x_le_b} precision={precision} />
                        <MetricTile label={`P(${customRes.interval_query.a} < X ≤ ${customRes.interval_query.b})`} value={customRes.interval_query.p_a_lt_x_le_b} precision={precision} />
                        <MetricTile label={`P(${customRes.interval_query.a} ≤ X < ${customRes.interval_query.b})`} value={customRes.interval_query.p_a_le_x_lt_b} precision={precision} />
                        <MetricTile label={`P(${customRes.interval_query.a} < X < ${customRes.interval_query.b})`} value={customRes.interval_query.p_a_lt_x_lt_b} precision={precision} />
                      </div>
                    )}

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div>
                        <div className="text-xs font-semibold text-slate-600 mb-1">PMF</div>
                        <DiscreteBarChart rows={customRes.table} mode="pmf" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-600 mb-1">CDF</div>
                        <DiscreteBarChart rows={customRes.table} mode="cdf" />
                      </div>
                    </div>
                  </SectionCard>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionCard title="Binomial X ~ Bin(n, p)" subtitle="Set n = 1 for Bernoulli(p)">
              <div className="space-y-3 text-xs">
                <label className="block">
                  <span className="font-medium text-slate-700">Number of trials (n)</span>
                  <input type="number" value={binN} onChange={(e) => setBinN(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                </label>
                <label className="block">
                  <span className="font-medium text-slate-700">Success probability (p)</span>
                  <input type="text" value={binP} onChange={(e) => setBinP(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                </label>
                <label className="block">
                  <span className="font-medium text-slate-700">Query count k</span>
                  <input type="number" value={binK} onChange={(e) => setBinK(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="font-medium text-slate-700">Interval a</span>
                    <input type="number" value={binA} onChange={(e) => setBinA(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
                  </label>
                  <label>
                    <span className="font-medium text-slate-700">Interval b</span>
                    <input type="number" value={binB} onChange={(e) => setBinB(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
                  </label>
                </div>
                <label className="block">
                  <span className="font-medium text-slate-700">Quantile Prob (BINOM.INV)</span>
                  <input type="text" value={binQ} onChange={(e) => setBinQ(e.target.value)} placeholder="Optional, e.g. 0.90" className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                </label>
              </div>
              <button
                type="button"
                onClick={solveBinomial}
                className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Calculate Binomial Probabilities
              </button>
            </SectionCard>
          </div>

          <div className="lg:col-span-8">
            {binRes && (
              <SectionCard title={`X ~ Bin(n = ${binRes.n}, p = ${binRes.p})`}>
                <div className="grid grid-cols-3 gap-2.5">
                  <MetricTile label="E[X] = np" value={binRes.mean} precision={precision} highlight />
                  <MetricTile label="Var(X) = np(1−p)" value={binRes.variance} precision={precision} highlight />
                  <MetricTile label="SD (σ_X)" value={binRes.std} precision={precision} highlight />
                </div>
                {binRes.point_query && (
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <MetricTile label={`P(X = ${binRes.point_query.k})`} value={binRes.point_query.p_eq} precision={precision} />
                    <MetricTile label={`P(X ≤ ${binRes.point_query.k})`} value={binRes.point_query.p_le} precision={precision} />
                    <MetricTile label={`P(X < ${binRes.point_query.k})`} value={binRes.point_query.p_lt} precision={precision} />
                    <MetricTile label={`P(X ≥ ${binRes.point_query.k})`} value={binRes.point_query.p_ge} precision={precision} />
                    <MetricTile label={`P(X > ${binRes.point_query.k})`} value={binRes.point_query.p_gt} precision={precision} />
                  </div>
                )}
                {binRes.interval_query && (
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <MetricTile label={`P(${binRes.interval_query.a} ≤ X ≤ ${binRes.interval_query.b})`} value={binRes.interval_query.p_a_le_x_le_b} precision={precision} highlight />
                    <MetricTile label={`P(${binRes.interval_query.a} < X ≤ ${binRes.interval_query.b})`} value={binRes.interval_query.p_a_lt_x_le_b} precision={precision} />
                  </div>
                )}
                {binRes.inverse_k !== null && (
                  <div className="mt-3">
                    <MetricTile label={`BINOM.INV(${binRes.quantile_prob})`} value={binRes.inverse_k} precision={precision} raw />
                  </div>
                )}
                <div className="mt-4">
                  <DiscreteBarChart rows={binRes.table.map((t: any) => ({ x: t.k, pmf: t.pmf, cdf: t.cdf }))} mode="pmf" />
                </div>
              </SectionCard>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
