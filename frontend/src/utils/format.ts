export type PrecisionMode = 2 | 3 | 4 | 6 | 'full';

/**
 * Exact half-up rounding for exam answers (avoids JS floating-point .toFixed inaccuracies
 * like (5.995).toFixed(2) === "5.99").
 */
export function formatHalfUp(value: number | null | undefined, precision: PrecisionMode | number): string {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return '—';
  }
  if (precision === 'full') {
    if (Math.abs(value) > 0 && Math.abs(value) < 1e-4) {
      return value.toExponential(4);
    }
    return Number(value.toPrecision(10)).toString();
  }
  const d = precision;
  if (Math.abs(value) > 0 && Math.abs(value) < Math.pow(10, -d - 1)) {
    // Still show 0.000 unless user picks more decimals, or show scientific in tooltip
  }
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  // Shift using exponential notation to avoid binary float multiplication drift
  const shifted = Number(`${abs}e+${d}`);
  const roundedInt = Math.floor(shifted + 0.5);
  if (roundedInt === 0) {
    return (0).toFixed(d);
  }
  const resNum = Number(`${roundedInt}e-${d}`) * sign;
  return resNum.toFixed(d);
}

export function formatMaybeInt(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return Number.isInteger(value) ? String(value) : String(value);
}

/**
 * Parse a numeric expression or fraction on the client (e.g. "1/3", "0.25", "3,14").
 */
export function parseNum(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length === 2) {
      const a = Number(parts[0].trim().replace(',', '.'));
      const b = Number(parts[1].trim().replace(',', '.'));
      if (!Number.isNaN(a) && !Number.isNaN(b) && b !== 0) return a / b;
    }
    return null;
  }
  const normalized = s.includes(',') && !s.includes('.') ? s.replace(',', '.') : s;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
