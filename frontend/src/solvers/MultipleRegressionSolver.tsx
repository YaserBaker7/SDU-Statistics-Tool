import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Plus, Trash2, Upload } from 'lucide-react';
import { apiPost, ExcelParseResponse, ExcelSheet, parseTextNumbers, uploadExcelFile } from '../api/client';
import { AssumptionBanner, MetricTile, SectionCard } from '../components/ResultCard';
import { PrecisionMode, formatHalfUp, parseNum } from '../utils/format';

interface XVarInput {
  id: string;
  name: string;
  raw: string;
  selected: boolean;
  type: 'numeric' | 'categorical';
  reference: string;
}

function parseCategoryList(raw: string): string[] {
  const text = raw.trim();
  if (!text) return [];
  if (/[\r\n\t;]/.test(text)) {
    return text
      .split(/[\r\n\t;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (text.includes(',')) {
    return text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return text.split(/\s+/).filter(Boolean);
}

let nextVarId = 3;
function makeId() {
  nextVarId += 1;
  return `x-${nextVarId}`;
}

export function MultipleRegressionSolver({ precision }: { precision: PrecisionMode }) {
  const [yName, setYName] = useState('Y (Dependent)');
  const [rawY, setRawY] = useState('');
  const [xVars, setXVars] = useState<XVarInput[]>([
    { id: 'x-1', name: 'X1', raw: '', selected: true, type: 'numeric', reference: '' },
    { id: 'x-2', name: 'X2', raw: '', selected: true, type: 'numeric', reference: '' },
  ]);
  const [alpha, setAlpha] = useState('0.05');

  const [excelData, setExcelData] = useState<ExcelParseResponse | null>(null);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [hasHeader, setHasHeader] = useState<boolean | undefined>(undefined);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [predictValues, setPredictValues] = useState<Record<string, string>>({});
  const [enablePredict, setEnablePredict] = useState(false);

  const [contrastCol, setContrastCol] = useState('');
  const [contrastA, setContrastA] = useState('');
  const [contrastB, setContrastB] = useState('');

  const [res, setRes] = useState<any>(null);
  const [selRes, setSelRes] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  const xVarsWithCategories = useMemo(
    () =>
      xVars.map((v) => {
        const categories =
          v.type === 'categorical' ? Array.from(new Set(parseCategoryList(v.raw))).sort() : [];
        const effectiveRef = categories.includes(v.reference) ? v.reference : categories[0] || '';
        return { ...v, categories, effectiveRef };
      }),
    [xVars]
  );

  const loadExample = () => {
    setYName('HeartDisease');
    setRawY('2.3, 3.9, 5.7, 4.7, 7.8, 8.8, 6.5, 8.7, 11.3, 12.0, 8.9, 10.4, 11.7, 10.6, 14.0');
    setXVars([
      {
        id: 'x-1',
        name: 'Smoking',
        raw: '12, 18, 22, 25, 29, 32, 35, 38, 41, 44, 47, 50, 53, 56, 60',
        selected: true,
        type: 'numeric',
        reference: '',
      },
      {
        id: 'x-2',
        name: 'Biking',
        raw: '22, 8, 18, 12, 25, 7, 20, 14, 6, 19, 10, 24, 9, 16, 5',
        selected: true,
        type: 'numeric',
        reference: '',
      },
    ]);
    setAlpha('0.05');
    setRes(null);
    setSelRes(null);
    setErr(null);
  };

  const applyExcelSheet = (sheet: ExcelSheet) => {
    setRes(null);
    setSelRes(null);
    setErr(null);
    if (!sheet.columns.length) {
      setErr('Uploaded sheet has no columns.');
      return;
    }
    const numCols = sheet.columns.filter((c) => c.type === 'numeric');
    const yColObj = numCols[0] || sheet.columns[0];
    setYName(yColObj.name);
    setRawY(
      sheet.rows
        .map((r) => r[yColObj.name])
        .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
        .join(', ')
    );

    const restCols = sheet.columns.filter((c) => c.name !== yColObj.name);
    const loadedX: XVarInput[] = restCols.map((c) => {
      const vals = sheet.rows
        .map((r) => r[c.name])
        .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
        .map((v) => String(v));
      const cats = Array.from(new Set(vals)).sort();
      return {
        id: makeId(),
        name: c.name,
        raw: c.type === 'categorical' ? vals.join('\n') : vals.join(', '),
        selected: true,
        type: c.type,
        reference: c.type === 'categorical' ? cats[0] || '' : '',
      };
    });

    setXVars(
      loadedX.length > 0
        ? loadedX
        : [{ id: makeId(), name: 'X1', raw: '', selected: true, type: 'numeric', reference: '' }]
    );

    const firstCat = loadedX.find((x) => x.type === 'categorical');
    if (firstCat) {
      const cats = Array.from(new Set(parseCategoryList(firstCat.raw))).sort();
      setContrastCol(firstCat.name);
      setContrastA(cats[1] || cats[0] || '');
      setContrastB(cats[0] || '');
    }
  };

  const handleFile = async (file: File, hdrOverride?: boolean) => {
    setUploading(true);
    setErr(null);
    setLastFile(file);
    try {
      const parsed = await uploadExcelFile(file, hdrOverride);
      setExcelData(parsed);
      setSheetIdx(0);
      if (parsed.sheets[0]) {
        applyExcelSheet(parsed.sheets[0]);
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Failed to parse file');
    } finally {
      setUploading(false);
    }
  };

  const addXVar = () => {
    const idx = xVars.length + 1;
    setXVars((prev) => [
      ...prev,
      { id: makeId(), name: `X${idx}`, raw: '', selected: true, type: 'numeric', reference: '' },
    ]);
  };

  const removeXVar = (id: string) => {
    setXVars((prev) => (prev.length > 1 ? prev.filter((v) => v.id !== id) : prev));
  };

  const updateXVar = (id: string, patch: Partial<XVarInput>) => {
    setXVars((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  };

  const buildDataset = async () => {
    const cleanYName = yName.trim() || 'Y';
    const yValues = await parseTextNumbers(rawY);
    if (yValues.length < 3) {
      throw new Error(`Enter at least 3 numeric values for "${cleanYName}" (Y).`);
    }

    const activeXs = xVarsWithCategories.filter((v) => v.selected);
    if (activeXs.length === 0) {
      throw new Error('Select or add at least one independent variable (X).');
    }

    const usedNames = new Set<string>([cleanYName]);
    const parsedColumns: {
      col: string;
      type: 'numeric' | 'categorical';
      reference: string;
      values: (number | string)[];
      categories: string[];
    }[] = [];

    for (const v of activeXs) {
      const colName = v.name.trim();
      if (!colName) {
        throw new Error('Every active independent variable must have a name.');
      }
      if (usedNames.has(colName)) {
        throw new Error(`Duplicate variable name "${colName}". Give each variable a unique name.`);
      }
      usedNames.add(colName);

      if (v.type === 'numeric') {
        const nums = await parseTextNumbers(v.raw);
        if (nums.length !== yValues.length) {
          throw new Error(
            `"${colName}" has ${nums.length} values, expected ${yValues.length} to match "${cleanYName}".`
          );
        }
        parsedColumns.push({
          col: colName,
          type: 'numeric',
          reference: '',
          values: nums,
          categories: [],
        });
      } else {
        const catsList = parseCategoryList(v.raw);
        if (catsList.length !== yValues.length) {
          throw new Error(
            `"${colName}" has ${catsList.length} values, expected ${yValues.length} to match "${cleanYName}".`
          );
        }
        const uniqueCats = Array.from(new Set(catsList)).sort();
        if (uniqueCats.length < 2) {
          throw new Error(`Categorical variable "${colName}" needs at least 2 distinct categories.`);
        }
        parsedColumns.push({
          col: colName,
          type: 'categorical',
          reference: v.effectiveRef || uniqueCats[0],
          values: catsList,
          categories: uniqueCats,
        });
      }
    }

    const rows: Record<string, number | string>[] = yValues.map((yVal, i) => {
      const row: Record<string, number | string> = { [cleanYName]: yVal };
      for (const c of parsedColumns) {
        row[c.col] = c.values[i];
      }
      return row;
    });

    const predictors = parsedColumns.map((c) => ({
      col: c.col,
      type: c.type,
      reference: c.reference,
    }));

    return { rows, y_col: cleanYName, predictors, parsedColumns };
  };

  const runRegression = async () => {
    setErr(null);
    try {
      const { rows, y_col, predictors, parsedColumns } = await buildDataset();

      let predict_input: Record<string, unknown> | null = null;
      if (enablePredict) {
        predict_input = {};
        for (const p of parsedColumns) {
          if (p.type === 'numeric') {
            const val = parseNum(predictValues[p.col] ?? '');
            if (val === null) throw new Error(`Enter a numeric prediction value for "${p.col}".`);
            predict_input[p.col] = val;
          } else {
            predict_input[p.col] = predictValues[p.col] || p.reference;
          }
        }
      }

      const catPreds = parsedColumns.filter((p) => p.type === 'categorical' && p.categories.length >= 3);
      const activeContrastCol = catPreds.find((p) => p.col === contrastCol)?.col || catPreds[0]?.col || '';
      const contrastPred = catPreds.find((p) => p.col === activeContrastCol);
      const effA = contrastPred?.categories.includes(contrastA) ? contrastA : contrastPred?.categories[1] || '';
      const effB = contrastPred?.categories.includes(contrastB) ? contrastB : contrastPred?.categories[0] || '';
      const contrast =
        contrastPred && effA && effB && effA !== effB
          ? { col: activeContrastCol, level_a: effA, level_b: effB }
          : null;

      const out = await apiPost('/api/regression/multiple', {
        rows,
        y_col,
        predictors,
        alpha: parseNum(alpha) ?? 0.05,
        predict_input,
        contrast,
      });
      setRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const runSelection = async (method: 'backward' | 'forward') => {
    setErr(null);
    try {
      const { rows, y_col, predictors } = await buildDataset();
      const out = await apiPost('/api/regression/select', {
        rows,
        y_col,
        predictors,
        method,
        alpha: parseNum(alpha) ?? 0.05,
      });
      setSelRes(out);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Error');
    }
  };

  const activeSheet = excelData?.sheets[sheetIdx];
  const multiCatVars = xVarsWithCategories.filter(
    (v) => v.selected && v.type === 'categorical' && v.categories.length >= 3
  );
  const currentContrastVar =
    multiCatVars.find((v) => v.name === contrastCol) || multiCatVars[0] || null;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-4">
        <SectionCard
          title="Multiple Regression & Auto Dummies"
          subtitle="Type or paste columns directly, or upload Excel/CSV • Auto k−1 dummies, Forward & Backward selection"
          right={
            <button
              type="button"
              onClick={loadExample}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              Load Example
            </button>
          }
        >
          <div className="space-y-4 text-xs">
            {/* Compact Excel/CSV Upload */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-indigo-600" />
                  Import from Excel / CSV (optional)
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Reading...' : excelData ? 'Change File' : 'Upload .xlsx / .csv'}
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
              </div>

              {excelData && (
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-600">
                  <span className="font-medium text-slate-700 truncate max-w-[180px]" title={excelData.filename}>
                    {excelData.filename}
                  </span>
                  {excelData.sheets.length > 1 && (
                    <label className="flex items-center gap-1">
                      <span>Sheet:</span>
                      <select
                        value={sheetIdx}
                        onChange={(e) => {
                          const idx = Number(e.target.value);
                          setSheetIdx(idx);
                          if (excelData.sheets[idx]) applyExcelSheet(excelData.sheets[idx]);
                        }}
                        className="rounded border border-slate-300 bg-white px-1.5 py-0.5"
                      >
                        {excelData.sheets.map((s, idx) => (
                          <option key={s.name} value={idx}>
                            {s.name} ({s.row_count} rows)
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label className="flex items-center gap-1">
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
              )}
            </div>

            {/* Dependent Variable (Y) */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-indigo-800">Dependent Variable (Y)</span>
                <span className="text-[11px] text-slate-500">Numeric</span>
              </div>
              <input
                value={yName}
                onChange={(e) => setYName(e.target.value)}
                placeholder="Y variable name..."
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-800"
              />
              <textarea
                rows={2}
                value={rawY}
                onChange={(e) => setRawY(e.target.value)}
                placeholder="Paste Excel column or comma/space-separated Y values (e.g. 2.3, 3.9, 5.7)..."
                className="w-full rounded border border-slate-300 bg-white p-2 font-mono text-slate-800"
              />
            </div>

            {/* Independent Variables (X) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Independent Variables (X)</span>
                <button
                  type="button"
                  onClick={addXVar}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Variable
                </button>
              </div>

              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {xVarsWithCategories.map((v, idx) => (
                  <div
                    key={v.id}
                    className={`rounded-xl border p-2.5 space-y-2 ${
                      v.selected ? 'border-slate-200 bg-slate-50/70' : 'border-slate-200 bg-slate-100/50 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={v.selected}
                        onChange={(e) => updateXVar(v.id, { selected: e.target.checked })}
                        title="Include in regression"
                      />
                      <input
                        value={v.name}
                        onChange={(e) => updateXVar(v.id, { name: e.target.value })}
                        placeholder={`X${idx + 1} name...`}
                        className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-800"
                      />
                      <select
                        value={v.type}
                        onChange={(e) =>
                          updateXVar(v.id, { type: e.target.value as 'numeric' | 'categorical' })
                        }
                        className="rounded border border-slate-300 bg-white px-1.5 py-1 text-[11px]"
                      >
                        <option value="numeric">Numeric</option>
                        <option value="categorical">Categorical (k−1)</option>
                      </select>
                      {xVars.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeXVar(v.id)}
                          title="Remove variable"
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <textarea
                      rows={2}
                      value={v.raw}
                      onChange={(e) => updateXVar(v.id, { raw: e.target.value })}
                      placeholder={
                        v.type === 'numeric'
                          ? `Paste Excel column or comma/space-separated values for ${v.name || `X${idx + 1}`}...`
                          : `Paste categories (one per line or comma-separated, e.g. North, South, East)...`
                      }
                      className="w-full rounded border border-slate-300 bg-white p-2 font-mono text-slate-800"
                    />

                    {v.selected && v.type === 'categorical' && v.categories.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500">Reference Category:</span>
                        <select
                          value={v.effectiveRef}
                          onChange={(e) => updateXVar(v.id, { reference: e.target.value })}
                          className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
                        >
                          {v.categories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Predict Ŷ */}
            <div className="border-t border-slate-200 pt-3 space-y-2">
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={enablePredict}
                  onChange={(e) => setEnablePredict(e.target.checked)}
                />
                Predict Ŷ for new values
              </label>
              {enablePredict && (
                <div className="grid grid-cols-2 gap-2">
                  {xVarsWithCategories
                    .filter((v) => v.selected)
                    .map((v) => (
                      <label key={v.id}>
                        <span className="text-[11px] text-slate-600">{v.name}</span>
                        {v.type === 'numeric' ? (
                          <input
                            value={predictValues[v.name] ?? ''}
                            onChange={(e) =>
                              setPredictValues({ ...predictValues, [v.name]: e.target.value })
                            }
                            className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1"
                          />
                        ) : (
                          <select
                            value={predictValues[v.name] ?? v.effectiveRef}
                            onChange={(e) =>
                              setPredictValues({ ...predictValues, [v.name]: e.target.value })
                            }
                            className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1"
                          >
                            {v.categories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        )}
                      </label>
                    ))}
                </div>
              )}
            </div>

            {/* Category Contrasts */}
            {currentContrastVar && (
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="font-semibold text-slate-700">
                  Compare Non-Reference Categories (b_A − b_B)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={currentContrastVar.name}
                    onChange={(e) => setContrastCol(e.target.value)}
                    className="rounded border border-slate-300 px-2 py-1"
                  >
                    {multiCatVars.map((v) => (
                      <option key={v.id} value={v.name}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={
                      currentContrastVar.categories.includes(contrastA)
                        ? contrastA
                        : currentContrastVar.categories[1] || ''
                    }
                    onChange={(e) => setContrastA(e.target.value)}
                    className="rounded border border-slate-300 px-2 py-1"
                  >
                    {currentContrastVar.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={
                      currentContrastVar.categories.includes(contrastB)
                        ? contrastB
                        : currentContrastVar.categories[0] || ''
                    }
                    onChange={(e) => setContrastB(e.target.value)}
                    className="rounded border border-slate-300 px-2 py-1"
                  >
                    {currentContrastVar.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <label className="block">
              <span className="font-medium text-slate-700">Alpha α</span>
              <select
                value={alpha}
                onChange={(e) => setAlpha(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5"
              >
                <option value="0.10">0.10</option>
                <option value="0.05">0.05</option>
                <option value="0.01">0.01</option>
              </select>
            </label>

            {err && <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{err}</div>}

            <button
              type="button"
              onClick={runRegression}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Fit Multiple Regression
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => runSelection('backward')}
                className="rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Run Backward Elimination
              </button>
              <button
                type="button"
                onClick={() => runSelection('forward')}
                className="rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Run Forward Selection
              </button>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        {res && (
          <>
            <SectionCard title="Excel SUMMARY OUTPUT (Multiple Regression)" subtitle={res.equation}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                <MetricTile label="Multiple R" value={res.multiple_r} precision={precision} />
                <MetricTile label="R Square" value={res.r_square} precision={precision} highlight />
                <MetricTile label="Adjusted R Square" value={res.adj_r_square} precision={precision} highlight />
                <MetricTile label="Standard Error" value={res.std_error} precision={precision} />
                <MetricTile label="Observations" value={res.n} precision={precision} raw />
              </div>

              <div className="overflow-x-auto mb-4">
                <table className="w-full text-xs mb-4">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5">ANOVA</th>
                      <th className="py-1.5">df</th>
                      <th className="py-1.5">SS</th>
                      <th className="py-1.5">MS</th>
                      <th className="py-1.5">F</th>
                      <th className="py-1.5">Significance F</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    <tr>
                      <td className="py-1.5 font-semibold">Regression</td>
                      <td>{res.anova.regression.df}</td>
                      <td>{formatHalfUp(res.anova.regression.ss, precision)}</td>
                      <td>{formatHalfUp(res.anova.regression.ms, precision)}</td>
                      <td>{formatHalfUp(res.anova.regression.f, precision)}</td>
                      <td className="font-semibold text-indigo-700">
                        {formatHalfUp(res.anova.regression.significance_f, precision)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-semibold">Residual</td>
                      <td>{res.anova.residual.df}</td>
                      <td>{formatHalfUp(res.anova.residual.ss, precision)}</td>
                      <td>{formatHalfUp(res.anova.residual.ms, precision)}</td>
                      <td></td>
                      <td></td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-semibold">Total</td>
                      <td>{res.anova.total.df}</td>
                      <td>{formatHalfUp(res.anova.total.ss, precision)}</td>
                      <td></td>
                      <td></td>
                      <td></td>
                    </tr>
                  </tbody>
                </table>

                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5">Variable / Term</th>
                      <th className="py-1.5">Coefficients</th>
                      <th className="py-1.5">Std Error</th>
                      <th className="py-1.5">t Stat</th>
                      <th className="py-1.5">P-value</th>
                      <th className="py-1.5">95% CI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {res.coefficients.map((c: any) => (
                      <tr key={c.term} className={c.significant && c.term !== 'Intercept' ? 'bg-indigo-50/40' : ''}>
                        <td className="py-1.5 font-semibold">{c.term}</td>
                        <td className="font-bold text-indigo-700">{formatHalfUp(c.coef, precision)}</td>
                        <td>{formatHalfUp(c.se, precision)}</td>
                        <td>{formatHalfUp(c.t_stat, precision)}</td>
                        <td
                          className={`font-semibold ${
                            c.term !== 'Intercept' && c.significant ? 'text-emerald-700' : 'text-slate-600'
                          }`}
                        >
                          {formatHalfUp(c.p_value, precision)}{' '}
                          {c.term !== 'Intercept' ? (c.significant ? '✓' : '(ns)') : ''}
                        </td>
                        <td>
                          [{formatHalfUp(c.lower_ci, precision)}, {formatHalfUp(c.upper_ci, precision)}]
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1 text-xs text-slate-600 bg-slate-50 rounded-xl p-3">
                <div className="font-semibold text-slate-800 mb-1">Coefficient Interpretations:</div>
                {res.interpretations.map((line: string, i: number) => (
                  <div key={i}>• {line}</div>
                ))}
              </div>
            </SectionCard>

            {res.prediction && (
              <SectionCard title="Multiple Regression Prediction">
                <div className="grid grid-cols-3 gap-2.5 mb-2">
                  <MetricTile
                    label={`Predicted Ŷ (${res.y_col})`}
                    value={res.prediction.y_hat}
                    precision={precision}
                    highlight
                  />
                  <MetricTile
                    label="95% CI (Mean)"
                    value={`[${formatHalfUp(res.prediction.ci_mean_lower, precision)}, ${formatHalfUp(
                      res.prediction.ci_mean_upper,
                      precision
                    )}]`}
                    precision={precision}
                  />
                  <MetricTile
                    label="95% PI (Individual)"
                    value={`[${formatHalfUp(res.prediction.pi_ind_lower, precision)}, ${formatHalfUp(
                      res.prediction.pi_ind_upper,
                      precision
                    )}]`}
                    precision={precision}
                  />
                </div>
                {res.prediction.is_extrapolation && (
                  <AssumptionBanner
                    ok={false}
                    title="Extrapolation Warning"
                    details={res.prediction.extrapolation_warnings}
                  />
                )}
              </SectionCard>
            )}

            {res.contrast && (
              <SectionCard title={`Category Contrast: ${res.contrast.level_a} − ${res.contrast.level_b}`}>
                <div className="grid grid-cols-3 gap-2.5">
                  <MetricTile label="b_A − b_B" value={res.contrast.diff} precision={precision} highlight />
                  <MetricTile label="Std Error" value={res.contrast.se} precision={precision} />
                  <MetricTile label="P-value" value={res.contrast.p_value} precision={precision} />
                </div>
              </SectionCard>
            )}
          </>
        )}

        {selRes && (
          <SectionCard
            title={`Automated ${selRes.method === 'backward' ? 'Backward Elimination' : 'Forward Selection'} (α = ${selRes.alpha})`}
            subtitle={`Selected predictors: ${selRes.selected_terms.join(', ') || 'None (Intercept only)'}`}
          >
            <div className="space-y-2 text-xs">
              {selRes.steps.map((s: any) => (
                <div key={s.step} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <div className="font-semibold text-slate-900">
                    Step {s.step}: {s.action}
                  </div>
                  <div className="text-slate-600 mt-0.5 tabular-nums">
                    R² = {formatHalfUp(s.r_square, precision)} • Adjusted R² ={' '}
                    {formatHalfUp(s.adj_r_square, precision)} • Active: [{s.variables.join(', ')}]
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
