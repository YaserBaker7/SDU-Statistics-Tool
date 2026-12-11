export interface ExcelColumn {
  name: string;
  index: number;
  type: 'numeric' | 'categorical';
  count: number;
  numeric_values: number[];
  values: (number | string | null)[];
  unique_categories: string[];
}

export interface ExcelSheet {
  name: string;
  has_header: boolean;
  row_count: number;
  columns: ExcelColumn[];
  preview_rows: Record<string, number | string | null>[];
  rows: Record<string, number | string | null>[];
}

export interface ExcelParseResponse {
  filename: string;
  sheets: ExcelSheet[];
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) detail = typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail);
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function uploadExcelFile(file: File, hasHeader?: boolean): Promise<ExcelParseResponse> {
  const fd = new FormData();
  fd.append('file', file);
  if (hasHeader !== undefined) {
    fd.append('has_header', String(hasHeader));
  }
  const res = await fetch('/api/excel/parse', { method: 'POST', body: fd });
  if (!res.ok) {
    let detail = `Upload failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) detail = err.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json() as Promise<ExcelParseResponse>;
}

export async function parseTextNumbers(raw: string, allowFraction = true): Promise<number[]> {
  const data = await apiPost<{ values: number[]; count: number }>('/api/text/parse', {
    raw,
    allow_fraction: allowFraction,
  });
  return data.values;
}
