import React, { useState } from 'react';
import { Upload, FileSpreadsheet, ClipboardPaste, Check } from 'lucide-react';
import { ExcelParseResponse, ExcelSheet, parseTextNumbers, uploadExcelFile } from '../api/client';

interface ColumnAssignment {
  key: string;
  label: string;
  multiple?: boolean;
}

export function DataImporter({
  assignments,
  onAssignSingle,
  onAssignMultiple,
  onExcelSheetLoaded,
}: {
  assignments: ColumnAssignment[];
  onAssignSingle?: (key: string, name: string, values: number[]) => void;
  onAssignMultiple?: (key: string, columns: { name: string; values: number[] }[]) => void;
  onExcelSheetLoaded?: (sheet: ExcelSheet) => void;
}) {
  const [tab, setTab] = useState<'paste' | 'excel'>('paste');
  const [excelData, setExcelData] = useState<ExcelParseResponse | null>(null);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [selectedCols, setSelectedCols] = useState<Record<string, string[]>>({});
  const [hasHeader, setHasHeader] = useState<boolean | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [pasteTarget, setPasteTarget] = useState(assignments[0]?.key || 'data');
  const [pasteRaw, setPasteRaw] = useState('');
  const [parsedPreview, setParsedPreview] = useState<number[] | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);

  const activeSheet = excelData?.sheets[sheetIdx];

  const handleFile = async (file: File, hdrOverride?: boolean) => {
    setLoading(true);
    setErr(null);
    setLastFile(file);
    try {
      const res = await uploadExcelFile(file, hdrOverride);
      setExcelData(res);
      setSheetIdx(0);
      setSelectedCols({});
      if (res.sheets[0] && onExcelSheetLoaded) {
        onExcelSheetLoaded(res.sheets[0]);
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Failed to parse file');
    } finally {
      setLoading(false);
    }
  };

  const handleParsePaste = async () => {
    setErr(null);
    try {
      const vals = await parseTextNumbers(pasteRaw);
      if (!vals.length) {
        setErr('No numbers found in pasted text.');
        return;
      }
      setParsedPreview(vals);
      const targetMeta = assignments.find((a) => a.key === pasteTarget);
      if (onAssignSingle && !targetMeta?.multiple) {
        onAssignSingle(pasteTarget, targetMeta?.label || pasteTarget, vals);
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Could not parse numbers');
    }
  };

  const toggleExcelColumn = (assignKey: string, colName: string, multiple?: boolean) => {
    if (!activeSheet) return;
    const colObj = activeSheet.columns.find((c) => c.name === colName);
    if (!colObj) return;
    if (colObj.type !== 'numeric') {
      setErr(`Column "${colName}" contains text/categorical values.`);
      return;
    }
    setErr(null);
    if (!multiple) {
      setSelectedCols((prev) => ({ ...prev, [assignKey]: [colName] }));
      onAssignSingle?.(assignKey, colName, colObj.numeric_values);
    } else {
      const current = selectedCols[assignKey] || [];
      const next = current.includes(colName) ? current.filter((c) => c !== colName) : [...current, colName];
      setSelectedCols((prev) => ({ ...prev, [assignKey]: next }));
      const mapped = next
        .map((n) => activeSheet.columns.find((c) => c.name === n))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((c) => ({ name: c.name, values: c.numeric_values }));
      onAssignMultiple?.(assignKey, mapped);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab('paste')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition ${
              tab === 'paste' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardPaste className="h-3.5 w-3.5" /> Paste / Type Numbers
          </button>
          <button
            type="button"
            onClick={() => setTab('excel')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition ${
              tab === 'excel' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Upload Excel (.xlsx / .csv)
          </button>
        </div>
      </div>

      {tab === 'paste' ? (
        <div className="space-y-2.5">
          {assignments.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-600 font-medium">Apply pasted values to:</span>
              {assignments
                .filter((a) => !a.multiple)
                .map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => setPasteTarget(a.key)}
                    className={`rounded-md px-2.5 py-1 border text-xs ${
                      pasteTarget === a.key
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-medium'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
            </div>
          )}
          <textarea
            value={pasteRaw}
            onChange={(e) => setPasteRaw(e.target.value)}
            rows={3}
            placeholder="Paste an Excel column, comma-separated list (e.g. 20, 26, 40), or Danish decimals (e.g. 63,15)..."
            className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs font-mono text-slate-800 focus:border-indigo-500 focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleParsePaste}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Parse &amp; Load Values
            </button>
            {parsedPreview && (
              <span className="text-xs text-emerald-700 font-medium">
                Parsed n = {parsedPreview.length}: [{parsedPreview.slice(0, 6).join(', ')}
                {parsedPreview.length > 6 ? ', ...' : ''}]
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 text-center hover:border-indigo-400">
            <Upload className="h-5 w-5 text-indigo-600 mb-1" />
            <span className="text-xs font-medium text-slate-700">
              {loading ? 'Reading workbook...' : excelData ? `Loaded: ${excelData.filename} (click to change)` : 'Click to choose .xlsx or .csv file'}
            </span>
            <input
              type="file"
              accept=".xlsx,.xlsm,.csv,.tsv,.txt"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f, hasHeader);
              }}
            />
          </label>

          {excelData && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {excelData.sheets.length > 1 && (
                  <label className="flex items-center gap-1.5">
                    <span className="text-slate-600">Sheet:</span>
                    <select
                      value={sheetIdx}
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        setSheetIdx(idx);
                        setSelectedCols({});
                        if (excelData.sheets[idx] && onExcelSheetLoaded) {
                          onExcelSheetLoaded(excelData.sheets[idx]);
                        }
                      }}
                      className="rounded border border-slate-300 bg-white px-2 py-1"
                    >
                      {excelData.sheets.map((s, idx) => (
                        <option key={s.name} value={idx}>
                          {s.name} ({s.row_count} rows)
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="flex items-center gap-1.5 text-slate-600">
                  <input
                    type="checkbox"
                    checked={hasHeader ?? activeSheet?.has_header ?? true}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setHasHeader(next);
                      if (lastFile) handleFile(lastFile, next);
                    }}
                  />
                  First row is headers
                </label>
              </div>

              {activeSheet && !onExcelSheetLoaded && (
                <div className="space-y-2">
                  {assignments.map((a) => (
                    <div key={a.key} className="space-y-1">
                      <div className="text-xs font-medium text-slate-700">
                        Select {a.label} {a.multiple ? '(click multiple columns)' : ''}:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeSheet.columns.map((col) => {
                          const active = (selectedCols[a.key] || []).includes(col.name);
                          return (
                            <button
                              key={col.name}
                              type="button"
                              onClick={() => toggleExcelColumn(a.key, col.name, a.multiple)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs transition ${
                                active
                                  ? 'border-indigo-600 bg-indigo-600 text-white'
                                  : col.type === 'numeric'
                                  ? 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400'
                                  : 'border-slate-200 bg-slate-100 text-slate-400'
                              }`}
                            >
                              {active && <Check className="h-3 w-3" />}
                              {col.name} ({col.count})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {err && <div className="mt-2 text-xs font-medium text-rose-600">{err}</div>}
    </div>
  );
}
