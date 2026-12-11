"""End-to-end FastAPI TestClient & Excel (.xlsx) upload verification tests."""

from __future__ import annotations

import io
import openpyxl
from fastapi.testclient import TestClient

from backend.main import app


client = TestClient(app)


def test_health_and_reference():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    ref = client.get("/api/reference")
    assert ref.status_code == 200
    assert len(ref.json()["items"]) >= 12


def test_excel_xlsx_upload_unequal_columns():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "ExamData"
    ws.append(["Class A", "Class B", "Group"])
    a_vals = [156, 175, 189, 165, 160]
    b_vals = [185, 175, 169, 182, 179, 163]
    g_vals = ["Low", "Med", "High", "Low", "Med", "High"]
    for i in range(6):
        ws.append([a_vals[i] if i < len(a_vals) else None, b_vals[i], g_vals[i]])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)

    r = client.post(
        "/api/excel/parse",
        files={"file": ("exam.xlsx", buf.getvalue(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
    )
    assert r.status_code == 200
    data = r.json()
    sheet = data["sheets"][0]
    assert sheet["name"] == "ExamData"
    assert sheet["has_header"] is True
    assert sheet["columns"][0]["numeric_values"] == [156.0, 175.0, 189.0, 165.0, 160.0]
    assert sheet["columns"][1]["numeric_values"] == [185.0, 175.0, 169.0, 182.0, 179.0, 163.0]
    assert sheet["columns"][2]["type"] == "categorical"
    assert sheet["columns"][2]["unique_categories"] == ["High", "Low", "Med"]


def test_text_parse_and_api_endpoints():
    p = client.post("/api/text/parse", json={"raw": "20, 26, 40, 36, 23"})
    assert p.status_code == 200
    assert p.json()["values"] == [20.0, 26.0, 40.0, 36.0, 23.0]

    p_danish = client.post("/api/text/parse", json={"raw": "63,15\n67,00\n70,20"})
    assert p_danish.status_code == 200
    assert p_danish.json()["values"] == [63.15, 67.0, 70.2]

    r_anova = client.post(
        "/api/anova",
        json={
            "groups": [
                {"name": "G1", "values": [10, 12, 9, 15, 13]},
                {"name": "G2", "values": [6, 8, 3, 0, 2]},
                {"name": "G3", "values": [5, 9, 12, 8, 4]},
            ],
            "alpha": 0.05,
        },
    )
    assert r_anova.status_code == 200
    assert r_anova.json()["anova_significant"] is True
    assert r_anova.json()["pairwise"][1]["df"] == 7

    r_err = client.post("/api/anova", json={"groups": [{"name": "G1", "values": [1, 2]}], "alpha": 0.05})
    assert r_err.status_code == 400
