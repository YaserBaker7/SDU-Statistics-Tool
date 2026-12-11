import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiPost } from '../api/client';
import { MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, parseNum } from '../utils/format';

export function LinearComboCLTSolver({ precision }: { precision: PrecisionMode }) {
  const [tab, setTab] = useState<'combo' | 'clt'>('combo');

  // Linear Combo
  const [terms, setTerms] = useState([
    { label: 'X₁ (Daytime)', coeff: '2', mean: '40', dispersion: '16', is_std: false },
    { label: 'X₂ (Nighttime)', coeff: '0.5', mean: '30', dispersion: '25', is_std: false },
  ]);
  const [constB, setConstB] = useState('100');
  const [assumeNormal, setAssumeNormal] = useState(false);
  const [qX, setQX] = useState('');
  const [comboRes, setComboRes] = useState<any>(null);

  // CLT
  const [cltMu, setCltMu] = useState('50');
  const [cltDisp, setCltDisp] = useState('10');
  const [cltIsVar, setCltIsVar] = useState(false);
  const [cltN, setCltN] = useState('25');
  const [cltXbar, setCltXbar] = useState('54');
  const [cltA, setCltA] = useState('');
  const [cltB, setCltB] = useState('');
  const [cltP, setCltP] = useState('');
  const [cltRes, setCltRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const solveCombo = async () => {
    setErr(null);
    try {
      const res = await apiPost('/api/continuous/linear-combo', {
        terms: terms.map((t) => ({
          label: t.label,
          coeff: parseNum(t.coeff) ?? 1,
          mean: parseNum(t.mean) ?? 0,
          dispersion: parseNum(t.dispersion) ?? 0,
          is_std: t.is_std,
        })),
        constant_b: parseNum(constB) ?? 0,
        assume_normal: assumeNormal,
        query_x: assumeNormal && qX.trim() ? parseNum(qX) : null,
      });
      setComboRes(res);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const solveClt = async () => {
    setErr(null);
    try {
      const res = await apiPost('/api/continuous/clt', {
        mu: parseNum(cltMu) ?? 0,
        dispersion: parseNum(cltDisp) ?? 1,
        is_variance: cltIsVar,
        n: Number(cltN),
        xbar_query: cltXbar.trim() ? parseNum(cltXbar) : null,
        interval_a: cltA.trim() ? parseNum(cltA) : null,
        interval_b: cltB.trim() ? parseNum(cltB) : null,
        quantile_p: cltP.trim() ? parseNum(cltP) : null,
      });
      setCltRes(res);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => { setTab('combo'); setErr(null); }}
          className={`rounded-lg px-3 py-1.5 ${tab === 'combo' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
        >
          Linear Combination Y = ∑aᵢXᵢ + b
        </button>
        <button
          type="button"
          onClick={() => { setTab('clt'); setErr(null); }}
          className={`rounded-lg px-3 py-1.5 ${tab === 'clt' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}
        >
          Central Limit Theorem (Sample Mean X̄ₙ)
        </button>
      </div>

      {err && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{err}</div>}

      {tab === 'combo' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionCard title="Y = a₁X₁ + a₂X₂ + ... + b (Independent Xᵢ)">
              <div className="space-y-2.5 text-xs">
                {terms.map((t, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                    <label className="col-span-3">
                      <span className="text-[11px] text-slate-600">Name</span>
                      <input value={t.label} onChange={(e) => { const n = [...terms]; n[idx].label = e.target.value; setTerms(n); }} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1" />
                    </label>
                    <label className="col-span-2">
                      <span className="text-[11px] text-slate-600">Coeff aᵢ</span>
                      <input value={t.coeff} onChange={(e) => { const n = [...terms]; n[idx].coeff = e.target.value; setTerms(n); }} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1" />
                    </label>
                    <label className="col-span-2">
                      <span className="text-[11px] text-slate-600">E[Xᵢ]</span>
                      <input value={t.mean} onChange={(e) => { const n = [...terms]; n[idx].mean = e.target.value; setTerms(n); }} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1" />
                    </label>
                    <label className="col-span-2">
                      <span className="text-[11px] text-slate-600">{t.is_std ? 'SD σᵢ' : 'Var(Xᵢ)'}</span>
                      <input value={t.dispersion} onChange={(e) => { const n = [...terms]; n[idx].dispersion = e.target.value; setTerms(n); }} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1" />
                    </label>
                    <label className="col-span-2 flex items-center gap-1 pb-1">
                      <input type="checkbox" checked={t.is_std} onChange={(e) => { const n = [...terms]; n[idx].is_std = e.target.checked; setTerms(n); }} />
                      <span>is SD</span>
                    </label>
                    <button type="button" onClick={() => terms.length > 1 && setTerms(terms.filter((_, i) => i !== idx))} className="col-span-1 pb-1 text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button type="button" onClick={() => setTerms([...terms, { label: `X${terms.length + 1}`, coeff: '1', mean: '0', dispersion: '1', is_std: false }])} className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                  <Plus className="h-3.5 w-3.5" /> Add Variable Term
                </button>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <label>
                    <span className="font-medium text-slate-700">Constant b</span>
                    <input value={constB} onChange={(e) => setConstB(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                  </label>
                  <label className="flex items-center gap-2 pt-5">
                    <input type="checkbox" checked={assumeNormal} onChange={(e) => setAssumeNormal(e.target.checked)} />
                    <span>Assume Normal Xᵢ (compute P(Y ≤ y))</span>
                  </label>
                </div>
                {assumeNormal && (
                  <label className="block">
                    <span className="font-medium text-slate-700">Query Y value</span>
                    <input value={qX} onChange={(e) => setQX(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                  </label>
                )}
              </div>
              <button type="button" onClick={solveCombo} className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                Calculate E[Y], Var(Y), SD(Y)
              </button>
            </SectionCard>
          </div>
          <div className="lg:col-span-6">
            {comboRes && (
              <SectionCard title="Linear Combination Results">
                <div className="grid grid-cols-3 gap-2.5">
                  <MetricTile label="E[Y]" value={comboRes.mean} precision={precision} highlight />
                  <MetricTile label="Var(Y)" value={comboRes.variance} precision={precision} highlight />
                  <MetricTile label="SD (σ_Y)" value={comboRes.std} precision={precision} highlight />
                </div>
                {comboRes.normal_approximation?.point_query && (
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <MetricTile label={`P(Y ≤ ${comboRes.normal_approximation.point_query.x})`} value={comboRes.normal_approximation.point_query.p_le} precision={precision} />
                    <MetricTile label={`P(Y ≥ ${comboRes.normal_approximation.point_query.x})`} value={comboRes.normal_approximation.point_query.p_ge} precision={precision} />
                  </div>
                )}
              </SectionCard>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionCard title="Central Limit Theorem (Sample Mean X̄ₙ)">
              <div className="space-y-3 text-xs">
                <label className="block">
                  <span className="font-medium text-slate-700">Population Mean μ</span>
                  <input value={cltMu} onChange={(e) => setCltMu(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                </label>
                <div className="grid grid-cols-2 gap-2 items-end">
                  <label>
                    <span className="font-medium text-slate-700">{cltIsVar ? 'Population Var σ²' : 'Population SD σ'}</span>
                    <input value={cltDisp} onChange={(e) => setCltDisp(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                  </label>
                  <label className="flex items-center gap-1.5 pb-1.5">
                    <input type="checkbox" checked={cltIsVar} onChange={(e) => setCltIsVar(e.target.checked)} />
                    Input is Variance (σ²)
                  </label>
                </div>
                <label className="block">
                  <span className="font-medium text-slate-700">Sample size n</span>
                  <input type="number" value={cltN} onChange={(e) => setCltN(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5" />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="font-medium text-slate-700">Query x̄</span>
                    <input value={cltXbar} onChange={(e) => setCltXbar(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
                  </label>
                  <label>
                    <span className="font-medium text-slate-700">Quantile Prob p</span>
                    <input value={cltP} onChange={(e) => setCltP(e.target.value)} placeholder="Optional" className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
                  </label>
                  <label>
                    <span className="font-medium text-slate-700">Interval a</span>
                    <input value={cltA} onChange={(e) => setCltA(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
                  </label>
                  <label>
                    <span className="font-medium text-slate-700">Interval b</span>
                    <input value={cltB} onChange={(e) => setCltB(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5" />
                  </label>
                </div>
              </div>
              <button type="button" onClick={solveClt} className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                Calculate CLT Distribution
              </button>
            </SectionCard>
          </div>
          <div className="lg:col-span-7">
            {cltRes && (
              <SectionCard title="Sampling Distribution of Sample Mean">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile label="E[X̄ₙ] = μ" value={cltRes.mu_xbar} precision={precision} highlight />
                  <MetricTile label="Var(X̄ₙ) = σ²/n" value={cltRes.var_xbar} precision={precision} />
                  <MetricTile label="SE = σ/√n" value={cltRes.se} precision={precision} highlight />
                  <MetricTile label="Z = (x̄ − μ)/SE" value={cltRes.z_obs} precision={precision} />
                </div>
                {cltRes.distribution_result.point_query && (
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <MetricTile label={`P(X̄ₙ ≤ ${cltRes.distribution_result.point_query.x})`} value={cltRes.distribution_result.point_query.p_le} precision={precision} highlight />
                    <MetricTile label={`P(X̄ₙ ≥ ${cltRes.distribution_result.point_query.x})`} value={cltRes.distribution_result.point_query.p_ge} precision={precision} />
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
