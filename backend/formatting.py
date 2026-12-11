"""Exact half-up rounding and safe JSON float serialization helpers."""

from __future__ import annotations

import math
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Any


def round_half_up(value: float, decimals: int) -> str:
    """Format a float using exact arithmetic half-up rounding (matches course/Excel)."""
    if value is None or math.isnan(value) or math.isinf(value):
        return "N/A"
    if decimals < 0:
        raise ValueError("decimals must be >= 0")
    try:
        dec = Decimal(str(float(value)))
    except (InvalidOperation, ValueError):
        return str(value)
    quant = Decimal("1") if decimals == 0 else Decimal("1." + "0" * decimals)
    rounded = dec.quantize(quant, rounding=ROUND_HALF_UP)
    if rounded == 0:
        rounded = Decimal("0").quantize(quant)
    return format(rounded, "f")


def round_half_up_float(value: float, decimals: int) -> float:
    """Return float rounded via exact half-up rounding."""
    return float(round_half_up(value, decimals))


def excel_round_int(value: float) -> int:
    """Round a positive/negative float to nearest integer using half-up (Excel ROUND)."""
    dec = Decimal(str(float(value)))
    return int(dec.quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def clean_float(value: Any) -> float | None:
    """Convert numpy/python scalar to finite float or None."""
    if value is None:
        return None
    f = float(value)
    if math.isnan(f) or math.isinf(f):
        return None
    return f
