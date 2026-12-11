import React from 'react';

export function HistogramChart({
  bins,
}: {
  bins: { lower: number; upper: number; count: number; label: string }[];
}) {
  if (!bins.length) return null;
  const W = 560;
  const H = 220;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 42;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxC = Math.max(1, ...bins.map((b) => b.count));
  const barW = innerW / bins.length;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
        const y = padT + innerH * (1 - t);
        const val = Math.round(maxC * t);
        return (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
            <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#64748b">
              {val}
            </text>
          </g>
        );
      })}
      {bins.map((b, i) => {
        const h = (b.count / maxC) * innerH;
        const x = padL + i * barW;
        const y = padT + innerH - h;
        return (
          <g key={i}>
            <rect
              x={x + 1}
              y={y}
              width={Math.max(2, barW - 2)}
              height={h}
              fill="#6366f1"
              fillOpacity={0.85}
              rx={2}
            />
            <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize="10" fill="#334155">
              {b.count}
            </text>
            <text
              x={x + barW / 2}
              y={H - padB + 14}
              textAnchor="middle"
              fontSize="9"
              fill="#475569"
            >
              {b.label}
            </text>
          </g>
        );
      })}
      <line x1={padL} x2={W - padR} y1={padT + innerH} y2={padT + innerH} stroke="#94a3b8" />
    </svg>
  );
}

export function DiscreteBarChart({
  rows,
  mode = 'pmf',
}: {
  rows: { x: number; pmf: number; cdf: number }[];
  mode?: 'pmf' | 'cdf';
}) {
  if (!rows.length) return null;
  const W = 540;
  const H = 200;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxY = mode === 'cdf' ? 1.0 : Math.max(0.1, ...rows.map((r) => r.pmf));
  const step = innerW / rows.length;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
        const y = padT + innerH * (1 - t);
        return (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
            <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#64748b">
              {(maxY * t).toFixed(2)}
            </text>
          </g>
        );
      })}
      {mode === 'pmf'
        ? rows.map((r, i) => {
            const h = (r.pmf / maxY) * innerH;
            const bw = Math.min(34, Math.max(4, step * 0.65));
            const x = padL + i * step + (step - bw) / 2;
            const y = padT + innerH - h;
            return (
              <g key={i}>
                <rect x={x} y={y} width={bw} height={h} fill="#4f46e5" rx={2} />
                {(rows.length <= 20 || i % Math.ceil(rows.length / 15) === 0) && (
                  <text x={x + bw / 2} y={H - 12} textAnchor="middle" fontSize="9.5" fill="#475569">
                    {r.x}
                  </text>
                )}
              </g>
            );
          })
        : rows.map((r, i) => {
            const x1 = padL + i * step;
            const x2 = padL + (i + 1) * step;
            const y = padT + innerH * (1 - r.cdf);
            const nextY = i < rows.length - 1 ? padT + innerH * (1 - rows[i + 1].cdf) : y;
            return (
              <g key={i}>
                <line x1={x1} x2={x2} y1={y} y2={y} stroke="#0d9488" strokeWidth="2.5" />
                {i < rows.length - 1 && (
                  <line x1={x2} x2={x2} y1={y} y2={nextY} stroke="#99f6e4" strokeDasharray="2 2" />
                )}
                <circle cx={x1 + 2} cy={y} r={3} fill="#0d9488" />
                {(rows.length <= 20 || i % Math.ceil(rows.length / 15) === 0) && (
                  <text x={x1 + step / 2} y={H - 12} textAnchor="middle" fontSize="9.5" fill="#475569">
                    {r.x}
                  </text>
                )}
              </g>
            );
          })}
      <line x1={padL} x2={W - padR} y1={padT + innerH} y2={padT + innerH} stroke="#94a3b8" />
    </svg>
  );
}

export function DensityCurveChart({
  points,
  shadeFrom,
  shadeTo,
  markerX,
  critLines = [],
  yKey = 'pdf',
}: {
  points: { x: number; pdf?: number; cdf?: number; y?: number }[];
  shadeFrom?: number | null;
  shadeTo?: number | null;
  markerX?: number | null;
  critLines?: { x: number; label: string; color?: string }[];
  yKey?: 'pdf' | 'cdf' | 'y';
}) {
  if (!points.length) return null;
  const W = 540;
  const H = 200;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => Number(p[yKey] ?? p.y ?? p.pdf ?? 0));
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const maxY = Math.max(1e-9, ...ys);

  const sx = (x: number) => padL + ((x - minX) / (maxX - minX || 1)) * innerW;
  const sy = (y: number) => padT + innerH - (y / maxY) * innerH;

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(2)} ${sy(ys[i]).toFixed(2)}`)
    .join(' ');

  let shadePath = '';
  if (shadeFrom !== undefined && shadeTo !== undefined && shadeFrom !== null && shadeTo !== null) {
    const sub = points
      .map((p, i) => ({ x: p.x, y: ys[i] }))
      .filter((pt) => pt.x >= shadeFrom && pt.x <= shadeTo);
    if (sub.length >= 2) {
      shadePath =
        `M ${sx(sub[0].x).toFixed(2)} ${sy(0).toFixed(2)} ` +
        sub.map((pt) => `L ${sx(pt.x).toFixed(2)} ${sy(pt.y).toFixed(2)}`).join(' ') +
        ` L ${sx(sub[sub.length - 1].x).toFixed(2)} ${sy(0).toFixed(2)} Z`;
    }
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
      <line x1={padL} x2={W - padR} y1={sy(0)} y2={sy(0)} stroke="#94a3b8" />
      {shadePath && <path d={shadePath} fill="#6366f1" fillOpacity={0.22} />}
      <path d={linePath} fill="none" stroke="#4f46e5" strokeWidth="2.2" />
      {critLines.map((cl, idx) => {
        if (cl.x < minX || cl.x > maxX) return null;
        const cx = sx(cl.x);
        return (
          <g key={idx}>
            <line
              x1={cx}
              x2={cx}
              y1={padT}
              y2={sy(0)}
              stroke={cl.color || '#f59e0b'}
              strokeDasharray="4 3"
              strokeWidth="1.5"
            />
            <text x={cx} y={padT - 4} textAnchor="middle" fontSize="9.5" fill={cl.color || '#b45309'}>
              {cl.label}
            </text>
          </g>
        );
      })}
      {markerX !== undefined && markerX !== null && markerX >= minX && markerX <= maxX && (
        <g>
          <line x1={sx(markerX)} x2={sx(markerX)} y1={padT} y2={sy(0)} stroke="#e11d48" strokeWidth="2" />
          <circle cx={sx(markerX)} cy={sy(0)} r={3.5} fill="#e11d48" />
        </g>
      )}
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
        const xv = minX + t * (maxX - minX);
        return (
          <text key={i} x={sx(xv)} y={H - 10} textAnchor="middle" fontSize="9.5" fill="#64748b">
            {xv.toFixed(2)}
          </text>
        );
      })}
    </svg>
  );
}

export function TestCurveChart({
  curve,
}: {
  curve: {
    dist: string;
    stat_obs: number;
    crit_val: number;
    tail: string;
    points: { x: number; y: number }[];
  };
}) {
  const crits =
    curve.tail === 'two'
      ? [
          { x: -Math.abs(curve.crit_val), label: `-crit (${(-Math.abs(curve.crit_val)).toFixed(2)})`, color: '#d97706' },
          { x: Math.abs(curve.crit_val), label: `+crit (${Math.abs(curve.crit_val).toFixed(2)})`, color: '#d97706' },
        ]
      : [{ x: curve.crit_val, label: `crit (${curve.crit_val.toFixed(2)})`, color: '#d97706' }];

  return (
    <DensityCurveChart
      points={curve.points}
      yKey="y"
      markerX={curve.stat_obs}
      critLines={crits}
      shadeFrom={curve.tail === 'two' ? -Math.abs(curve.crit_val) : null}
      shadeTo={curve.tail === 'two' ? Math.abs(curve.crit_val) : null}
    />
  );
}

export function ScatterRegressionChart({
  points,
  intercept,
  slope,
  xName,
  yName,
}: {
  points: { x: number; y: number; y_hat: number; residual: number }[];
  intercept: number;
  slope: number;
  xName: string;
  yName: string;
}) {
  if (!points.length) return null;
  const W = 540;
  const H = 240;
  const padL = 48;
  const padR = 18;
  const padT = 18;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const spanX = maxX - minX || 1;
  const xLo = minX - 0.05 * spanX;
  const xHi = maxX + 0.05 * spanX;

  const lineYLo = intercept + slope * xLo;
  const lineYHi = intercept + slope * xHi;
  const allY = [...ys, lineYLo, lineYHi];
  const minY = Math.min(...allY);
  const maxY = Math.max(...allY);
  const spanY = maxY - minY || 1;
  const yLo = minY - 0.08 * spanY;
  const yHi = maxY + 0.08 * spanY;

  const sx = (x: number) => padL + ((x - xLo) / (xHi - xLo)) * innerW;
  const sy = (y: number) => padT + innerH - ((y - yLo) / (yHi - yLo)) * innerH;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
      <line x1={padL} x2={W - padR} y1={padT + innerH} y2={padT + innerH} stroke="#94a3b8" />
      <line x1={padL} x2={padL} y1={padT} y2={padT + innerH} stroke="#94a3b8" />
      {/* Residual lines D = Y - Yhat */}
      {points.map((p, i) => (
        <line
          key={`res-${i}`}
          x1={sx(p.x)}
          x2={sx(p.x)}
          y1={sy(p.y)}
          y2={sy(p.y_hat)}
          stroke="#cbd5e1"
          strokeWidth="1.3"
        />
      ))}
      {/* OLS line */}
      <line
        x1={sx(xLo)}
        x2={sx(xHi)}
        y1={sy(lineYLo)}
        y2={sy(lineYHi)}
        stroke="#4f46e5"
        strokeWidth="2.2"
      />
      {/* Data points */}
      {points.map((p, i) => (
        <circle key={`pt-${i}`} cx={sx(p.x)} cy={sy(p.y)} r={4} fill="#0f172a" fillOpacity={0.8} />
      ))}
      <text x={padL + innerW / 2} y={H - 8} textAnchor="middle" fontSize="10.5" fill="#475569">
        {xName}
      </text>
      <text
        x={14}
        y={padT + innerH / 2}
        textAnchor="middle"
        fontSize="10.5"
        fill="#475569"
        transform={`rotate(-90 14 ${padT + innerH / 2})`}
      >
        {yName}
      </text>
    </svg>
  );
}
