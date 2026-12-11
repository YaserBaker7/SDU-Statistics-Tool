"""Lectures 2 & 3: Probability Rules, Set Expression Equivalence, Total Probability & Bayes."""

from __future__ import annotations

import math
from typing import Any


TOL = 1e-9


def _check_prob(val: float | None, label: str) -> None:
    if val is not None and not (-1e-9 <= val <= 1.0 + 1e-9):
        raise ValueError(f"{label} must be between 0 and 1 (got {val}).")


def _consistent(a: float, b: float, label: str) -> None:
    if abs(a - b) > 1e-5:
        raise ValueError(f"Contradictory inputs for {label}: {a:.6g} vs {b:.6g}.")


def solve_two_events(
    p_a: float | None = None,
    p_b: float | None = None,
    p_a_and_b: float | None = None,
    p_a_or_b: float | None = None,
    p_a_given_b: float | None = None,
    p_b_given_a: float | None = None,
    p_a_and_not_b: float | None = None,
    p_not_a_and_b: float | None = None,
    independent: bool = False,
    mutually_exclusive: bool = False,
) -> dict[str, Any]:
    """Iteratively deduce all 2-event probabilities from any valid partial specification."""
    for v, lbl in [
        (p_a, "P(A)"),
        (p_b, "P(B)"),
        (p_a_and_b, "P(A ∩ B)"),
        (p_a_or_b, "P(A ∪ B)"),
        (p_a_given_b, "P(A | B)"),
        (p_b_given_a, "P(B | A)"),
        (p_a_and_not_b, "P(A ∩ B')"),
        (p_not_a_and_b, "P(A' ∩ B)"),
    ]:
        _check_prob(v, lbl)

    if mutually_exclusive and independent:
        # Only possible if P(A)=0 or P(B)=0
        pass

    if mutually_exclusive:
        if p_a_and_b is not None:
            _consistent(p_a_and_b, 0.0, "P(A ∩ B) with mutually exclusive")
        p_a_and_b = 0.0

    # Iterative constraint propagation
    for _ in range(12):
        # From A \ B and A ∩ B
        if p_a is None and p_a_and_not_b is not None and p_a_and_b is not None:
            p_a = p_a_and_not_b + p_a_and_b
        if p_a_and_b is None and p_a is not None and p_a_and_not_b is not None:
            p_a_and_b = p_a - p_a_and_not_b
        if p_a_and_not_b is None and p_a is not None and p_a_and_b is not None:
            p_a_and_not_b = p_a - p_a_and_b

        if p_b is None and p_not_a_and_b is not None and p_a_and_b is not None:
            p_b = p_not_a_and_b + p_a_and_b
        if p_a_and_b is None and p_b is not None and p_not_a_and_b is not None:
            p_a_and_b = p_b - p_not_a_and_b
        if p_not_a_and_b is None and p_b is not None and p_a_and_b is not None:
            p_not_a_and_b = p_b - p_a_and_b

        # Union rule: P(A U B) = P(A) + P(B) - P(A ∩ B)
        if p_a_or_b is None and p_a is not None and p_b is not None and p_a_and_b is not None:
            p_a_or_b = p_a + p_b - p_a_and_b
        if p_a_and_b is None and p_a is not None and p_b is not None and p_a_or_b is not None:
            p_a_and_b = p_a + p_b - p_a_or_b
        if p_a is None and p_a_or_b is not None and p_b is not None and p_a_and_b is not None:
            p_a = p_a_or_b - p_b + p_a_and_b
        if p_b is None and p_a_or_b is not None and p_a is not None and p_a_and_b is not None:
            p_b = p_a_or_b - p_a + p_a_and_b

        # Conditional rules
        if p_a_given_b is not None and p_b is not None:
            val = p_a_given_b * p_b
            if p_a_and_b is None:
                p_a_and_b = val
            else:
                _consistent(p_a_and_b, val, "P(A ∩ B)")
        if p_b_given_a is not None and p_a is not None:
            val = p_b_given_a * p_a
            if p_a_and_b is None:
                p_a_and_b = val
            else:
                _consistent(p_a_and_b, val, "P(A ∩ B)")
        if p_b is None and p_a_and_b is not None and p_a_given_b is not None and p_a_given_b > 0:
            p_b = p_a_and_b / p_a_given_b
        if p_a is None and p_a_and_b is not None and p_b_given_a is not None and p_b_given_a > 0:
            p_a = p_a_and_b / p_b_given_a

        # Independence
        if independent:
            if p_a is None and p_a_given_b is not None:
                p_a = p_a_given_b
            if p_b is None and p_b_given_a is not None:
                p_b = p_b_given_a
            if p_a_and_b is None and p_a is not None and p_b is not None:
                p_a_and_b = p_a * p_b
            if p_a is None and p_a_and_b is not None and p_b is not None and p_b > 0:
                p_a = p_a_and_b / p_b
            if p_b is None and p_a_and_b is not None and p_a is not None and p_a > 0:
                p_b = p_a_and_b / p_a
            if p_a_or_b is not None and p_a is not None and p_b is None and (1 - p_a) > 0:
                p_b = (p_a_or_b - p_a) / (1.0 - p_a)
            if p_a_or_b is not None and p_b is not None and p_a is None and (1 - p_b) > 0:
                p_a = (p_a_or_b - p_b) / (1.0 - p_b)

    if p_a is None or p_b is None or p_a_and_b is None:
        raise ValueError(
            "Insufficient information to uniquely determine P(A), P(B), and P(A ∩ B). "
            "Provide at least 3 compatible values (or 2 values plus Independent / Mutually Exclusive)."
        )

    p_a_or_b_calc = p_a + p_b - p_a_and_b
    if p_a_or_b is not None:
        _consistent(p_a_or_b, p_a_or_b_calc, "P(A ∪ B)")
    p_a_or_b = p_a_or_b_calc

    # Clamp tiny floating-point overshoot
    def clamp(x: float) -> float:
        if -1e-9 <= x < 0:
            return 0.0
        if 1.0 < x <= 1.0 + 1e-9:
            return 1.0
        return x

    p_a = clamp(p_a)
    p_b = clamp(p_b)
    p_a_and_b = clamp(p_a_and_b)
    p_a_or_b = clamp(p_a_or_b)

    # Validate Kolmogorov bounds
    for val, lbl in [(p_a, "P(A)"), (p_b, "P(B)"), (p_a_and_b, "P(A ∩ B)"), (p_a_or_b, "P(A ∪ B)")]:
        if not (0.0 <= val <= 1.0):
            raise ValueError(f"Computed {lbl} = {val:.4f} is outside [0, 1]. Check inputs.")
    if p_a_and_b > min(p_a, p_b) + 1e-6:
        raise ValueError("P(A ∩ B) cannot exceed min(P(A), P(B)).")

    p_not_a = clamp(1.0 - p_a)
    p_not_b = clamp(1.0 - p_b)
    p_a_only = clamp(p_a - p_a_and_b)
    p_b_only = clamp(p_b - p_a_and_b)
    p_neither = clamp(1.0 - p_a_or_b)
    p_not_a_or_not_b = clamp(1.0 - p_a_and_b)
    p_xor = clamp(p_a_only + p_b_only)

    cond_a_given_b = clamp(p_a_and_b / p_b) if p_b > 1e-12 else None
    cond_b_given_a = clamp(p_a_and_b / p_a) if p_a > 1e-12 else None
    cond_not_a_given_b = clamp(p_b_only / p_b) if p_b > 1e-12 else None
    cond_not_b_given_a = clamp(p_a_only / p_a) if p_a > 1e-12 else None
    cond_a_given_not_b = clamp(p_a_only / p_not_b) if p_not_b > 1e-12 else None
    cond_b_given_not_a = clamp(p_b_only / p_not_a) if p_not_a > 1e-12 else None

    is_indep = abs(p_a_and_b - p_a * p_b) <= 1e-6
    is_disjoint = p_a_and_b <= 1e-9

    return {
        "p_a": p_a,
        "p_b": p_b,
        "p_not_a": p_not_a,
        "p_not_b": p_not_b,
        "p_a_and_b": p_a_and_b,
        "p_a_or_b": p_a_or_b,
        "p_a_and_not_b": p_a_only,
        "p_not_a_and_b": p_b_only,
        "p_not_a_and_not_b": p_neither,
        "p_not_a_or_not_b": p_not_a_or_not_b,
        "p_xor": p_xor,
        "p_a_given_b": cond_a_given_b,
        "p_b_given_a": cond_b_given_a,
        "p_not_a_given_b": cond_not_a_given_b,
        "p_not_b_given_a": cond_not_b_given_a,
        "p_a_given_not_b": cond_a_given_not_b,
        "p_b_given_not_a": cond_b_given_not_a,
        "is_independent": is_indep,
        "is_mutually_exclusive": is_disjoint,
        "venn": {
            "a_only": p_a_only,
            "both": p_a_and_b,
            "b_only": p_b_only,
            "neither": p_neither,
        },
    }


def solve_three_union(
    p_a: float,
    p_b: float,
    p_c: float,
    p_ab: float,
    p_ac: float,
    p_bc: float,
    p_abc: float,
) -> dict[str, float]:
    """Compute P(A ∪ B ∪ C) via inclusion-exclusion (L3 Set 1 Ex 13)."""
    p_union = p_a + p_b + p_c - p_ab - p_ac - p_bc + p_abc
    if not (-1e-9 <= p_union <= 1.0 + 1e-9):
        raise ValueError(f"Resulting P(A ∪ B ∪ C) = {p_union:.4f} is outside [0, 1].")
    p_union = min(1.0, max(0.0, p_union))
    return {
        "p_union": p_union,
        "p_none": 1.0 - p_union,
    }


# --- Set Expression Parser & Equivalence Checker (L2 & L3 Set 3) ---

def _tokenize_set_expr(expr: str) -> list[tuple[str, str]]:
    s = expr.strip()
    # Normalize unicode & words
    replacements = [
        ("∩", " & "),
        ("∪", " | "),
        ("Ω", " OMEGA "),
        ("Ω", " OMEGA "),
        ("∅", " EMPTY "),
        ("¬", " ~ "),
        ("¯", "'"),
    ]
    for old, new in replacements:
        s = s.replace(old, new)

    tokens: list[tuple[str, str]] = []
    i = 0
    while i < len(s):
        ch = s[i]
        if ch.isspace():
            i += 1
            continue
        if ch in "()&|*+'~!":
            if ch in "&*":
                tokens.append(("AND", "&"))
            elif ch in "|+":
                tokens.append(("OR", "|"))
            elif ch in "~!":
                tokens.append(("NOT", "~"))
            elif ch == "'":
                tokens.append(("POST_NOT", "'"))
            elif ch == "(":
                tokens.append(("LPAREN", "("))
            elif ch == ")":
                tokens.append(("RPAREN", ")"))
            i += 1
            continue
        if ch.isalpha():
            j = i
            while j < len(s) and s[j].isalnum():
                j += 1
            word = s[i:j].upper()
            if word == "AND":
                tokens.append(("AND", "&"))
            elif word == "OR":
                tokens.append(("OR", "|"))
            elif word == "NOT":
                tokens.append(("NOT", "~"))
            elif word in ("OMEGA", "U", "ALL"):
                tokens.append(("CONST", "OMEGA"))
            elif word in ("EMPTY", "NULL", "NONE"):
                tokens.append(("CONST", "EMPTY"))
            elif word in ("A", "B", "C"):
                tokens.append(("VAR", word))
            elif word in ("AC", "BC", "CC"):
                tokens.append(("VAR", word[0]))
                tokens.append(("POST_NOT", "'"))
            else:
                raise ValueError(f"Unknown symbol '{word}' in set expression. Use A, B, C, OMEGA, EMPTY.")
            i = j
            continue
        raise ValueError(f"Unexpected character '{ch}' in set expression.")
    return tokens


class _SetParser:
    def __init__(self, tokens: list[tuple[str, str]]):
        self.tokens = tokens
        self.pos = 0

    def peek(self) -> tuple[str, str] | None:
        return self.tokens[self.pos] if self.pos < len(self.tokens) else None

    def consume(self) -> tuple[str, str]:
        tok = self.tokens[self.pos]
        self.pos += 1
        return tok

    def parse(self) -> Any:
        node = self.parse_or()
        if self.pos < len(self.tokens):
            raise ValueError("Unexpected trailing tokens in set expression.")
        return node

    def parse_or(self) -> Any:
        left = self.parse_and()
        while self.peek() and self.peek()[0] == "OR":
            self.consume()
            right = self.parse_and()
            left = ("OR", left, right)
        return left

    def parse_and(self) -> Any:
        left = self.parse_unary()
        while self.peek() and self.peek()[0] == "AND":
            self.consume()
            right = self.parse_unary()
            left = ("AND", left, right)
        return left

    def parse_unary(self) -> Any:
        if self.peek() and self.peek()[0] == "NOT":
            self.consume()
            return ("NOT", self.parse_unary())
        node = self.parse_primary()
        while self.peek() and self.peek()[0] == "POST_NOT":
            self.consume()
            node = ("NOT", node)
        return node

    def parse_primary(self) -> Any:
        tok = self.peek()
        if tok is None:
            raise ValueError("Unexpected end of set expression.")
        if tok[0] == "LPAREN":
            self.consume()
            node = self.parse_or()
            nxt = self.peek()
            if nxt is None or nxt[0] != "RPAREN":
                raise ValueError("Missing closing ')' in set expression.")
            self.consume()
            return node
        if tok[0] in ("VAR", "CONST"):
            self.consume()
            return tok
        raise ValueError(f"Unexpected token '{tok[1]}' in set expression.")


def _eval_set_ast(node: Any, env: dict[str, bool]) -> bool:
    kind = node[0]
    if kind == "VAR":
        return env[node[1]]
    if kind == "CONST":
        return node[1] == "OMEGA"
    if kind == "NOT":
        return not _eval_set_ast(node[1], env)
    if kind == "AND":
        return _eval_set_ast(node[1], env) and _eval_set_ast(node[2], env)
    if kind == "OR":
        return _eval_set_ast(node[1], env) or _eval_set_ast(node[2], env)
    raise ValueError(f"Invalid AST node {kind}")


def _truth_vector(expr: str) -> list[dict[str, Any]]:
    tokens = _tokenize_set_expr(expr)
    ast = _SetParser(tokens).parse()
    rows = []
    for a in (False, True):
        for b in (False, True):
            for c in (False, True):
                res = _eval_set_ast(ast, {"A": a, "B": b, "C": c})
                rows.append({"A": a, "B": b, "C": c, "in_set": res})
    return rows


def check_set_expressions(target_expr: str, candidates: list[str] | None = None) -> dict[str, Any]:
    """Evaluate a set expression across all 8 A/B/C Venn regions and check candidate equivalence."""
    target_rows = _truth_vector(target_expr)
    target_mask = [r["in_set"] for r in target_rows]

    active_regions = []
    for r in target_rows:
        if r["in_set"]:
            lbl = "".join(v if r[v] else f"{v}'" for v in ("A", "B", "C"))
            active_regions.append(lbl)

    if all(target_mask):
        canonical = "Ω (Entire sample space)"
    elif not any(target_mask):
        canonical = "∅ (Empty set)"
    else:
        # Check simple 1-var & 2-var canonical shortcuts
        shortcut = None
        for cand in [
            "A", "B", "C", "A'", "B'", "C'",
            "A ∩ B", "A ∪ B", "A ∩ B'", "A' ∩ B", "A' ∩ B'", "A' ∪ B'", "A ∪ B'", "A' ∪ B",
            "B ∩ (A' ∪ C)", "B ∩ (A ∪ C)", "A ∩ C", "A ∪ C",
        ]:
            if [r["in_set"] for r in _truth_vector(cand)] == target_mask:
                shortcut = cand
                break
        canonical = shortcut if shortcut else " ∪ ".join(f"({reg})" for reg in active_regions)

    comparisons = []
    for cand in candidates or []:
        cand_clean = cand.strip()
        if not cand_clean:
            continue
        try:
            cand_mask = [r["in_set"] for r in _truth_vector(cand_clean)]
            comparisons.append(
                {
                    "expression": cand_clean,
                    "equivalent": cand_mask == target_mask,
                    "error": None,
                }
            )
        except ValueError as exc:
            comparisons.append({"expression": cand_clean, "equivalent": False, "error": str(exc)})

    return {
        "target": target_expr,
        "canonical_summary": canonical,
        "truth_table": target_rows,
        "active_regions": active_regions,
        "comparisons": comparisons,
    }


# --- Law of Total Probability & Bayes' Theorem ---

def solve_bayes_partitions(partitions: list[dict[str, Any]]) -> dict[str, Any]:
    """
    Given mutually exclusive & exhaustive events C_i with priors P(C_i) and likelihoods P(B|C_i),
    compute P(B), P(B'), joint probabilities, and posteriors P(C_i|B) and P(C_i|B').
    """
    if len(partitions) < 2:
        raise ValueError("Provide at least 2 mutually exclusive and exhaustive scenarios.")
    total_prior = sum(float(p["prior"]) for p in partitions)
    if abs(total_prior - 1.0) > 1e-4:
        raise ValueError(f"Prior probabilities must sum to 1 (currently sum to {total_prior:.6g}).")

    p_b = 0.0
    rows = []
    for item in partitions:
        prior = float(item["prior"])
        lik = float(item["likelihood"])
        _check_prob(prior, f"Prior for {item['label']}")
        _check_prob(lik, f"Likelihood for {item['label']}")
        joint = prior * lik
        p_b += joint
        rows.append(
            {
                "label": item["label"],
                "prior": prior,
                "likelihood_given_b": lik,
                "joint_b": joint,
                "joint_not_b": prior * (1.0 - lik),
            }
        )

    p_not_b = 1.0 - p_b
    for r in rows:
        r["posterior_given_b"] = (r["joint_b"] / p_b) if p_b > 1e-12 else None
        r["posterior_given_not_b"] = (r["joint_not_b"] / p_not_b) if p_not_b > 1e-12 else None

    most_likely = max(rows, key=lambda r: r["posterior_given_b"] or -1.0)

    return {
        "total_prior": total_prior,
        "p_evidence": p_b,
        "p_not_evidence": p_not_b,
        "most_likely_given_evidence": most_likely["label"],
        "rows": rows,
    }


def solve_diagnostic_test(
    prevalence: float,
    sensitivity: float,
    specificity: float,
) -> dict[str, Any]:
    """Diagnostic test wrapper around Bayes' theorem (COVID example / L3 Set 1 Ex 20)."""
    _check_prob(prevalence, "Prevalence P(Condition)")
    _check_prob(sensitivity, "Sensitivity P(+ | Condition)")
    _check_prob(specificity, "Specificity P(- | No Condition)")

    res = solve_bayes_partitions(
        [
            {"label": "Condition Present (A)", "prior": prevalence, "likelihood": sensitivity},
            {"label": "Condition Absent (A')", "prior": 1.0 - prevalence, "likelihood": 1.0 - specificity},
        ]
    )
    cond_row, no_cond_row = res["rows"]
    return {
        "p_positive": res["p_evidence"],
        "p_negative": res["p_not_evidence"],
        "ppv": cond_row["posterior_given_b"],
        "p_no_cond_given_pos": no_cond_row["posterior_given_b"],
        "p_cond_given_neg": cond_row["posterior_given_not_b"],
        "npv": no_cond_row["posterior_given_not_b"],
        "rows": res["rows"],
    }


def solve_bayes_direct(p_a: float, p_b_given_a: float, p_b: float) -> dict[str, float]:
    """Direct Bayes rule P(A|B) = P(B|A)*P(A)/P(B) (L3 Set 1 Ex 17-19)."""
    _check_prob(p_a, "P(A)")
    _check_prob(p_b_given_a, "P(B|A)")
    _check_prob(p_b, "P(B)")
    if p_b <= 0:
        raise ValueError("P(B) must be > 0.")
    joint = p_b_given_a * p_a
    if joint > p_b + 1e-6:
        raise ValueError("P(B|A) * P(A) cannot exceed P(B).")
    p_a_given_b = min(1.0, joint / p_b)
    return {
        "p_a_and_b": joint,
        "p_a_given_b": p_a_given_b,
        "p_not_a_given_b": 1.0 - p_a_given_b,
    }
