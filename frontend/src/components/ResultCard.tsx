import React, { useState } from 'react';
import { Check, Copy, AlertTriangle, CheckCircle2, XCircle, Info } from 'lucide-react';
import { PrecisionMode, copyToClipboard, formatHalfUp } from '../utils/format';

export function MetricTile({
  label,
  value,
  precision,
  raw,
  sublabel,
  highlight = false,
}: {
  label: string;
  value: number | string | null | undefined;
  precision: PrecisionMode;
  raw?: boolean;
  sublabel?: string;
  highlight?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const display =
    typeof value === 'string'
      ? value
      : raw && typeof value === 'number'
      ? String(value)
      : formatHalfUp(value as number | null | undefined, precision);

  const handleCopy = async () => {
    if (display === '—') return;
    if (await copyToClipboard(display)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`${label} — click to copy rounded value`}
      className={`group flex flex-col justify-start h-full w-full text-left rounded-xl border p-3.5 transition-all hover:shadow-sm ${
        highlight
          ? 'border-indigo-200 bg-white hover:border-indigo-400'
          : 'border-slate-200 bg-white hover:border-indigo-400'
      }`}
    >
      <div className="flex w-full items-start justify-between gap-1.5 text-xs font-semibold text-slate-700">
        <span className="leading-snug break-words">{label}</span>
        {display !== '—' && (
          <span className="shrink-0 mt-0.5 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          </span>
        )}
      </div>
      <div
        className={`mt-1.5 text-lg font-bold tracking-tight tabular-nums ${
          highlight ? 'text-indigo-700' : 'text-slate-900'
        }`}
      >
        {display}
      </div>
      {sublabel && <div className="mt-1 text-[11px] leading-snug text-slate-600">{sublabel}</div>}
    </button>
  );
}

export function DecisionBanner({
  decision,
  pValue,
  alpha,
  precision,
  rejectText,
  failText,
  extra,
}: {
  decision: 'reject' | 'fail_to_reject';
  pValue?: number | null;
  alpha: number;
  precision: PrecisionMode;
  rejectText: string;
  failText: string;
  extra?: string;
}) {
  const isReject = decision === 'reject';
  return (
    <div
      className={`rounded-xl border p-4 ${
        isReject
          ? 'border-rose-200 bg-rose-50/80 text-rose-950'
          : 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
      }`}
    >
      <div className="flex items-start gap-3">
        {isReject ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        ) : (
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        )}
        <div className="space-y-1 text-sm">
          <div className="font-semibold">
            {isReject ? 'Decision: Reject H₀' : 'Decision: Do Not Reject H₀'}
            {pValue !== undefined && pValue !== null && (
              <span className="ml-2 font-normal text-xs opacity-80 tabular-nums">
                (p = {formatHalfUp(pValue, precision)} {isReject ? '≤' : '>'} α = {alpha})
              </span>
            )}
          </div>
          <p className="leading-relaxed">{isReject ? rejectText : failText}</p>
          {extra && <p className="text-xs opacity-85">{extra}</p>}
        </div>
      </div>
    </div>
  );
}

export function AssumptionBanner({
  ok,
  title,
  details,
}: {
  ok: boolean;
  title: string;
  details: string[];
}) {
  return (
    <div
      className={`rounded-xl border p-3.5 text-sm ${
        ok
          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
          : 'border-amber-300 bg-amber-50 text-amber-950'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {ok ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        )}
        <div>
          <div className="font-semibold">{title}</div>
          <ul className="mt-1 space-y-0.5 text-xs">
            {details.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ValidationAlert({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return (
    <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950">
      <div className="flex items-start gap-2.5">
        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div>
          <div className="font-semibold">Invalid Model / Assumptions Failed</div>
          <ul className="mt-1 list-disc pl-4 text-xs space-y-0.5">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}
