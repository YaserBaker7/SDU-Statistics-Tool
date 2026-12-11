"""Excel (.xlsx/.xlsm), CSV/TSV, and pasted numeric/categorical list parsing."""

from __future__ import annotations

import csv
import io
import re
from fractions import Fraction
from typing import Any

import openpyxl


def parse_number_token(token: str, allow_fraction: bool = True) -> float:
    """Parse a single numeric token, optionally supporting fractions like '1/3'."""
    s = token.strip()
    if not s:
        raise ValueError("Empty numeric token")
    if allow_fraction and "/" in s:
        parts = s.split("/")
        if len(parts) == 2:
            num = float(parts[0].strip().replace(",", "."))
            den = float(parts[1].strip().replace(",", "."))
            if den == 0:
                raise ValueError(f"Division by zero in fraction '{s}'")
            return float(Fraction(parts[0].strip()) / Fraction(parts[1].strip())) if (
                "." not in parts[0] and "." not in parts[1] and "," not in parts[0] and "," not in parts[1]
            ) else num / den
    # Handle European decimal comma when no dot is present
    if "," in s and "." not in s:
        s = s.replace(",", ".")
    return float(s)


def parse_numeric_list(raw: str, allow_fraction: bool = True) -> list[float]:
    """
    Parse pasted/typed numbers from Excel columns, rows, or inline comma/space lists.

    Handles:
    - Newline / tab / semicolon separated values (including Danish decimal commas like `63,15`)
    - Comma-separated lists like `20, 26, 40, 36`
    - Space-separated lists like `10 20 30`
    """
    text = raw.strip()
    if not text:
        return []

    # Check if text uses newlines, tabs, or semicolons as delimiters
    has_line_or_tab_or_semi = any(ch in text for ch in ("\n", "\r", "\t", ";"))
    if has_line_or_tab_or_semi:
        # Split on newlines, tabs, semicolons, or whitespace — NOT commas unless commas look like list separators
        lines = [ln.strip() for ln in re.split(r"[\r\n;\t]+", text) if ln.strip()]
        tokens: list[str] = []
        for ln in lines:
            # If a single line has comma+space (e.g. "20, 26, 40") or multiple commas, split on comma
            if re.search(r",\s+", ln) or ln.count(",") > 1:
                for part in ln.split(","):
                    for sub in part.strip().split():
                        if sub:
                            tokens.append(sub)
            elif "," in ln and "." not in ln:
                # Could be a single Danish decimal like "63,15" or two ints "20,26"?
                # If spaces separate items on the line, split by space first
                parts = ln.split()
                for p in parts:
                    tokens.append(p)
            else:
                tokens.extend(ln.split())
        return [parse_number_token(tok, allow_fraction=allow_fraction) for tok in tokens]

    # Single line without tabs/semicolons
    if "," in text:
        # Check if it's a single Danish decimal like "3,14" (one comma, no spaces)
        if text.count(",") == 1 and " " not in text:
            # Ambiguous between "3,14" (decimal) and "3,14" (two items); in stats lists, single number with comma is decimal,
            # unless user entered "1,2" — wait: usually comma-separated lists have spaces or >=2 commas.
            # Still, check if fractional part is 3 digits or similar? Better: treat "a, b" with space or >=2 commas as delimiter.
            return [parse_number_token(text, allow_fraction=allow_fraction)]
        parts = [p.strip() for p in text.split(",") if p.strip()]
        tokens = []
        for p in parts:
            tokens.extend(p.split())
        return [parse_number_token(tok, allow_fraction=allow_fraction) for tok in tokens]

    return [parse_number_token(tok, allow_fraction=allow_fraction) for tok in text.split() if tok.strip()]


def _try_float(val: Any) -> tuple[bool, float | None]:
    if val is None or isinstance(val, bool):
        return False, None
    if isinstance(val, (int, float)):
        return True, float(val)
    if isinstance(val, str):
        s = val.strip()
        if not s:
            return False, None
        # Handle simple comma decimal if no dot
        if "," in s and "." not in s and re.fullmatch(r"[-+]?\d+,\d+", s):
            s = s.replace(",", ".")
        try:
            return True, float(s)
        except ValueError:
            return False, None
    return False, None


def _is_header_row(first_row: list[Any], rest_rows: list[list[Any]]) -> bool:
    if not first_row:
        return False
    first_non_empty = [c for c in first_row if c is not None and str(c).strip() != ""]
    if not first_non_empty:
        return False
    first_num_count = sum(1 for c in first_non_empty if _try_float(c)[0])
    # If all non-empty cells in row 1 are strings (non-numeric), definitely a header
    if first_num_count == 0:
        return True
    # If row 1 has any non-numeric string and subsequent rows are numeric, it's a header
    if first_num_count < len(first_non_empty):
        return True
    return False


def _build_sheet_payload(name: str, grid: list[list[Any]], has_header: bool | None = None) -> dict[str, Any]:
    # Trim completely empty trailing rows and columns
    non_empty_rows = [
        row for row in grid if any(c is not None and str(c).strip() != "" for c in row)
    ]
    if not non_empty_rows:
        return {
            "name": name,
            "has_header": False,
            "row_count": 0,
            "columns": [],
            "preview_rows": [],
            "rows": [],
        }

    max_cols = max(len(r) for r in non_empty_rows)
    padded = [list(r) + [None] * (max_cols - len(r)) for r in non_empty_rows]

    # Trim trailing all-empty columns
    last_col = -1
    for c_idx in range(max_cols):
        if any(r[c_idx] is not None and str(r[c_idx]).strip() != "" for r in padded):
            last_col = c_idx
    padded = [r[: last_col + 1] for r in padded]
    n_cols = len(padded[0])

    detected_header = _is_header_row(padded[0], padded[1:]) if has_header is None else has_header
    if detected_header and len(padded) >= 1:
        raw_headers = padded[0]
        data_rows = padded[1:]
        headers = [
            str(h).strip() if h is not None and str(h).strip() != "" else f"Column {i + 1}"
            for i, h in enumerate(raw_headers)
        ]
    else:
        data_rows = padded
        headers = [f"Column {i + 1}" for i in range(n_cols)]

    # Deduplicate header names if any repeat
    seen_headers: dict[str, int] = {}
    unique_headers: list[str] = []
    for h in headers:
        if h in seen_headers:
            seen_headers[h] += 1
            unique_headers.append(f"{h}_{seen_headers[h]}")
        else:
            seen_headers[h] = 1
            unique_headers.append(h)
    headers = unique_headers

    columns_meta: list[dict[str, Any]] = []
    for c_idx, col_name in enumerate(headers):
        raw_vals = [r[c_idx] for r in data_rows]
        non_null_vals = [v for v in raw_vals if v is not None and str(v).strip() != ""]
        numeric_vals: list[float] = []
        str_vals: list[str] = []
        all_numeric = len(non_null_vals) > 0
        for v in non_null_vals:
            ok, f = _try_float(v)
            if ok and f is not None:
                numeric_vals.append(f)
                str_vals.append(str(v).strip())
            else:
                all_numeric = False
                str_vals.append(str(v).strip())

        col_type = "numeric" if all_numeric else "categorical"
        unique_vals = sorted(set(str_vals)) if len(str_vals) > 0 else []
        columns_meta.append(
            {
                "name": col_name,
                "index": c_idx,
                "type": col_type,
                "count": len(non_null_vals),
                "numeric_values": numeric_vals if all_numeric else [],
                "values": [
                    (_try_float(v)[1] if all_numeric else str(v).strip())
                    if (v is not None and str(v).strip() != "")
                    else None
                    for v in raw_vals
                ],
                "unique_categories": unique_vals[:50],
            }
        )

    dict_rows: list[dict[str, Any]] = []
    for r in data_rows:
        row_obj: dict[str, Any] = {}
        for c_idx, col_name in enumerate(headers):
            v = r[c_idx]
            if v is None or str(v).strip() == "":
                row_obj[col_name] = None
            elif columns_meta[c_idx]["type"] == "numeric":
                row_obj[col_name] = _try_float(v)[1]
            else:
                row_obj[col_name] = str(v).strip()
        dict_rows.append(row_obj)

    return {
        "name": name,
        "has_header": detected_header,
        "row_count": len(data_rows),
        "columns": columns_meta,
        "preview_rows": dict_rows[:10],
        "rows": dict_rows,
    }


def parse_excel_file(file_bytes: bytes, filename: str, has_header: bool | None = None) -> dict[str, Any]:
    """Parse an uploaded .xlsx/.xlsm/.csv/.tsv file into sheets, columns, and typed rows."""
    lower = filename.lower()
    if lower.endswith((".xlsx", ".xlsm")):
        wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
        sheets = []
        for sheet_name in wb.sheetnames:
            ws = wb[sheet_name]
            grid = [[cell.value for cell in row] for row in ws.iter_rows()]
            sheets.append(_build_sheet_payload(sheet_name, grid, has_header=has_header))
        return {"filename": filename, "sheets": sheets}

    if lower.endswith((".csv", ".tsv", ".txt")):
        text = file_bytes.decode("utf-8-sig", errors="replace")
        sample = text[:4096]
        delimiter = ","
        if "\t" in sample:
            delimiter = "\t"
        elif ";" in sample:
            delimiter = ";"
        else:
            try:
                dialect = csv.Sniffer().sniff(sample, delimiters=",;\t")
                delimiter = dialect.delimiter
            except csv.Error:
                delimiter = ","
        reader = csv.reader(io.StringIO(text), delimiter=delimiter)
        grid = [row for row in reader]
        return {
            "filename": filename,
            "sheets": [_build_sheet_payload("Sheet1", grid, has_header=has_header)],
        }

    raise ValueError(f"Unsupported file format '{filename}'. Please upload .xlsx, .csv, or .tsv.")
