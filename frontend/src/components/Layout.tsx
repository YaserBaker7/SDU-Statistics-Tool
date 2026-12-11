import React from 'react';
import {
  BarChart3,
  Calculator,
  GitBranch,
  Home,
  Layers,
  Percent,
  PieChart,
  Scale,
  Sigma,
  Sliders,
  TrendingUp,
  WifiOff,
} from 'lucide-react';
import { PrecisionMode } from '../utils/format';

export type SolverId =
  | 'home'
  | 'descriptive'
  | 'probability'
  | 'bayes'
  | 'discrete'
  | 'continuous'
  | 'clt'
  | 'one-sample'
  | 'two-sample'
  | 'anova'
  | 'simple-reg'
  | 'multi-reg'
  | 'one-prop'
  | 'two-prop';

export interface NavItem {
  id: SolverId;
  label: string;
  lecture: string;
  section: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Exam Picker & Wizard', lecture: 'Start', section: 'Start', icon: Home },
  { id: 'descriptive', label: 'Descriptive Stats', lecture: 'L1', section: 'Descriptive & Probability', icon: BarChart3 },
  { id: 'probability', label: 'Probability & Sets', lecture: 'L2–3', section: 'Descriptive & Probability', icon: Layers },
  { id: 'bayes', label: 'Total Prob & Bayes', lecture: 'L3', section: 'Descriptive & Probability', icon: GitBranch },
  { id: 'discrete', label: 'Discrete RVs & Binomial', lecture: 'L4', section: 'Random Variables', icon: PieChart },
  { id: 'continuous', label: 'Continuous Distributions', lecture: 'L5', section: 'Random Variables', icon: Sigma },
  { id: 'clt', label: 'Linear Combos & CLT', lecture: 'L5', section: 'Random Variables', icon: Sliders },
  { id: 'one-sample', label: 'One-Sample t / CI', lecture: 'L6', section: 'Hypothesis Testing (Means)', icon: Calculator },
  { id: 'two-sample', label: 'Two-Sample (Welch / Paired)', lecture: 'L7', section: 'Hypothesis Testing (Means)', icon: Scale },
  { id: 'anova', label: 'One-Way ANOVA + Post-Hoc', lecture: 'L8', section: 'Hypothesis Testing (Means)', icon: Layers },
  { id: 'simple-reg', label: 'Simple Regression & Corr', lecture: 'L9', section: 'Regression', icon: TrendingUp },
  { id: 'multi-reg', label: 'Multiple Regression & Dummies', lecture: 'L10', section: 'Regression', icon: TrendingUp },
  { id: 'one-prop', label: 'One Proportion (Z / CI)', lecture: 'L11', section: 'Proportions', icon: Percent },
  { id: 'two-prop', label: 'Two Proportions (Pooled Z)', lecture: 'L12', section: 'Proportions', icon: Percent },
];

const SECTIONS = [
  'Start',
  'Descriptive & Probability',
  'Random Variables',
  'Hypothesis Testing (Means)',
  'Regression',
  'Proportions',
];

export function Layout({
  active,
  onSelect,
  precision,
  onPrecisionChange,
  backendOnline,
  children,
}: {
  active: SolverId;
  onSelect: (id: SolverId) => void;
  precision: PrecisionMode;
  onPrecisionChange: (p: PrecisionMode) => void;
  backendOnline: boolean;
  children: React.ReactNode;
}) {
  const current = NAV_ITEMS.find((n) => n.id === active) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-slate-200 bg-white flex flex-col">
        <div className="border-b border-slate-200 px-4 py-4">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            SDU Exam Companion
          </div>
          <div className="mt-0.5 text-sm font-bold text-slate-900">
            Statistics &amp; Data Analysis
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
            <WifiOff className="h-3 w-3 text-emerald-600" />
            <span>100% Local Offline Engine</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {SECTIONS.map((sec) => {
            const items = NAV_ITEMS.filter((i) => i.section === sec);
            return (
              <div key={sec}>
                {sec !== 'Start' && (
                  <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {sec}
                  </div>
                )}
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.id === active;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelect(item.id)}
                        className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-700 font-semibold'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] ${
                            isActive ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {item.lecture}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur px-6 py-3">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-bold text-slate-900">{current.label}</h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {current.lecture}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-medium text-slate-500">Rounding (Half-Up):</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {([2, 3, 4, 6, 'full'] as PrecisionMode[]).map((p) => (
                  <button
                    key={String(p)}
                    type="button"
                    onClick={() => onPrecisionChange(p)}
                    className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                      precision === p
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p === 'full' ? 'Full' : `${p} dec`}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                backendOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${backendOnline ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              {backendOnline ? 'Engine Ready' : 'Backend Offline'}
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
