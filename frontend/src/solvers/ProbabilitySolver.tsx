import React, { useState } from 'react';
import { apiPost } from '../api/client';
import { MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

export function ProbabilitySolver({ precision }: { precision: PrecisionMode }) {
  const [tab, setTab] = useState<'two' | 'three' | 'sets'>('two');

  // 2-event state
  const [pA, setPA] = useState('');
  const [pB, setPB] = useState('');
  const [pAB, setPAB] = useState('');
  const [pAorB, setPAorB] = useState('');
  const [pAGivenB, setPAGivenB] = useState('');
  const [pBGivenA, setPBGivenA] = useState('');
  const [indep, setIndep] = useState(false);
  const [disjoint, setDisjoint] = useState(false);
  const [twoRes, setTwoRes] = useState<any>(null);

  // 3-event state
  const [p3, setP3] = useState({ a: '0.5', b: '0.4', c: '0.3', ab: '0.2', ac: '0.1', bc: '0.1', abc: '0.05' });
  const [threeRes, setThreeRes] = useState<any>(null);

  // Set expression checker state
  const [targetExpr, setTargetExpr] = useState("B ∩ (A' ∪ (A ∩ C))");
  const [candidatesRaw, setCandidatesRaw] = useState("(B ∩ A') ∪ (B ∩ C)\nB ∩ (A' ∪ C)\nB ∩ (A ∩ C)");
  const [setRes, setSetRes] = useState<any>(null);

  const [err, setErr] = useState<string | null>(null);

  const solveTwo = async () => {
    setErr(null);
    try {
      const opt = (s: string) => (s.trim() === '' ? null : parseNum(s));
      const res = await apiPost('/api/probability/two-events', {
        p_a: opt(pA),
        p_b: opt(pB),
        p_a_and_b: opt(pAB),
        p_a_or_b: opt(pAorB),
        p_a_given_b: opt(pAGivenB),
        p_b_given_a: opt(pBGivenA),
        independent: indep,
        mutually_exclusive: disjoint,
      });
      setTwoRes(res);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const solveThree = async () => {
    setErr(null);
    try {
      const res = await apiPost('/api/probability/three-union', {
        p_a: parseNum(p3.a) ?? 0,
        p_b: parseNum(p3.b) ?? 0,
        p_c: parseNum(p3.c) ?? 0,
        p_ab: parseNum(p3.ab) ?? 0,
        p_ac: parseNum(p3.ac) ?? 0,
        p_bc: parseNum(p3.bc) ?? 0,
        p_abc: parseNum(p3.abc) ?? 0,
      });
      setThreeRes(res);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const solveSets = async () => {
    setErr(null);
    try {
      const res = await apiPost('/api/probability/set-check', {
        target_expr: targetExpr,
        candidates: candidatesRaw.split('\n').map((s) => s.trim()).filter(Boolean),
      });
      setSetRes(res);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const insertSymbol = (sym: string) => setTargetExpr((prev) => prev + sym);

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
        {[
          { k: 'two', l: '2-Event Probability Solver' },
          { k: 'three', l: '3-Event Union P(A ∪ B ∪ C)' },
          { k: 'sets', l: 'Set Expression Equivalence Checker' },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => {
              setTab(t.k as typeof tab);
              setErr(null);
            }}
            className={`rounded-lg px-3 py-1.5 transition ${
              tab === t.k ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {err && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{err}</div>}

      {tab === 'two' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionCard
              title="Known Probabilities (leave unknowns blank)"
              subtitle="Accepts decimals or fractions like 1/3, 5/18"
              right={
                <button
                  type="button"
                  onClick={() => {
                    setPA('0.3');
                    setPB('0.4');
                    setPAB('0.1');
                    setPAorB('');
                    setPAGivenB('');
                    setPBGivenA('');
                    setIndep(false);
                    setDisjoint(false);
                  }}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700"
                >
                  Load L3 Example
                </button>
              }
            >
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { label: 'P(A)', val: pA, set: setPA },
                  { label: 'P(B)', val: pB, set: setPB },
                  { label: 'P(A ∩ B)', val: pAB, set: setPAB },
                  { label: 'P(A ∪ B)', val: pAorB, set: setPAorB },
                  { label: 'P(A | B)', val: pAGivenB, set: setPAGivenB },
                  { label: 'P(B | A)', val: pBGivenA, set: setPBGivenA },
                ].map((f) => (
                  <label key={f.label} className="block">
                    <span className="font-medium text-slate-700">{f.label}</span>
                    <input
                      type="text"
                      value={f.val}
                      onChange={(e) => f.set(e.target.value)}
                      placeholder="e.g. 0.3 or 1/3"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={indep} onChange={(e) => setIndep(e.target.checked)} />
                  Events A &amp; B are independent
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={disjoint} onChange={(e) => setDisjoint(e.target.checked)} />
                  Mutually exclusive (A ∩ B = ∅)
                </label>
              </div>
              <button
                type="button"
                onClick={solveTwo}
                className="mt-4 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Solve All Probabilities
              </button>
            </SectionCard>
          </div>

          <div className="lg:col-span-7">
            {twoRes && (
              <SectionCard
                title="All Derived Event & Conditional Probabilities"
                subtitle={`Independent: ${twoRes.is_independent ? 'Yes' : 'No'} • Mutually Exclusive: ${twoRes.is_mutually_exclusive ? 'Yes' : 'No'}`}
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile label="P(A)" value={twoRes.p_a} precision={precision} highlight />
                  <MetricTile label="P(B)" value={twoRes.p_b} precision={precision} highlight />
                  <MetricTile label="P(A ∩ B)" value={twoRes.p_a_and_b} precision={precision} highlight />
                  <MetricTile label="P(A ∪ B)" value={twoRes.p_a_or_b} precision={precision} highlight />
                  <MetricTile label="P(A')" value={twoRes.p_not_a} precision={precision} />
                  <MetricTile label="P(B')" value={twoRes.p_not_b} precision={precision} />
                  <MetricTile label="P(A ∩ B') (A only)" value={twoRes.p_a_and_not_b} precision={precision} />
                  <MetricTile label="P(A' ∩ B) (B only)" value={twoRes.p_not_a_and_b} precision={precision} />
                  <MetricTile label="P(A' ∩ B') (Neither)" value={twoRes.p_not_a_and_not_b} precision={precision} />
                  <MetricTile label="P(A' ∪ B')" value={twoRes.p_not_a_or_not_b} precision={precision} />
                  <MetricTile label="P(A | B)" value={twoRes.p_a_given_b} precision={precision} />
                  <MetricTile label="P(B | A)" value={twoRes.p_b_given_a} precision={precision} />
                </div>
              </SectionCard>
            )}
          </div>
        </div>
      )}

      {tab === 'three' && (
        <SectionCard title="3-Event Union: P(A ∪ B ∪ C)">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {Object.entries(p3).map(([k, v]) => (
              <label key={k}>
                <span className="font-medium text-slate-700">P({k.toUpperCase().split('').join(' ∩ ')})</span>
                <input
                  type="text"
                  value={v}
                  onChange={(e) => setP3({ ...p3, [k]: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={solveThree}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Calculate Union
          </button>
          {threeRes && (
            <div className="mt-4 grid grid-cols-2 gap-3 max-w-md">
              <MetricTile label="P(A ∪ B ∪ C)" value={threeRes.p_union} precision={precision} highlight />
              <MetricTile label="P(Neither A, B, nor C)" value={threeRes.p_none} precision={precision} />
            </div>
          )}
        </SectionCard>
      )}

      {tab === 'sets' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionCard
              title="Set Expression Equivalence Checker (L2 & L3 Set 3)"
              subtitle="Supports A, B, C, ∩ (&), ∪ (|), ' (or ~), Ω, ∅"
            >
              <div className="flex flex-wrap gap-1.5 mb-2">
                {['A', 'B', 'C', ' ∩ ', ' ∪ ', "'", '(', ')', 'Ω', '∅'].map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => insertSymbol(sym)}
                    className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-mono hover:bg-slate-100"
                  >
                    {sym.trim() || sym}
                  </button>
                ))}
              </div>
              <label className="block text-xs">
                <span className="font-medium text-slate-700">Target Expression</span>
                <input
                  type="text"
                  value={targetExpr}
                  onChange={(e) => setTargetExpr(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono"
                />
              </label>
              <label className="block text-xs mt-3">
                <span className="font-medium text-slate-700">Candidate MCQ Options (one per line)</span>
                <textarea
                  rows={4}
                  value={candidatesRaw}
                  onChange={(e) => setCandidatesRaw(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-xs font-mono"
                />
              </label>
              <button
                type="button"
                onClick={solveSets}
                className="mt-3 w-full rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Verify Equivalence via Truth Table
              </button>
            </SectionCard>
          </div>
          <div className="lg:col-span-6">
            {setRes && (
              <SectionCard title="Equivalence & Truth Table" subtitle={`Simplified: ${setRes.canonical_summary}`}>
                <div className="space-y-2 mb-4">
                  {setRes.comparisons.map((c: any, idx: number) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                        c.equivalent
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold'
                          : 'border-slate-200 bg-slate-50 text-slate-600'
                      }`}
                    >
                      <span className="font-mono">{c.expression}</span>
                      <span>{c.error ? c.error : c.equivalent ? 'EQUIVALENT ✓' : 'Not Equivalent ✗'}</span>
                    </div>
                  ))}
                </div>
                <div className="text-xs font-semibold text-slate-700 mb-1">
                  Active Venn Regions: {setRes.active_regions.join(', ') || '∅ (None)'}
                </div>
              </SectionCard>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
