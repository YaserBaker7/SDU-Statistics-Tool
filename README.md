# 📊 SDU Statistics & Data Analysis Exam Tool

[![Python](https://img.shields.io/badge/Backend-Python%20%2B%20FastAPI%20%2B%20SciPy-3776AB.svg?logo=python)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20TypeScript-61DAFB.svg?logo=react)](https://react.dev/)
[![Offline](https://img.shields.io/badge/Engine-100%25%20Local%20Offline-10b981.svg)](#)
[![Platform](https://img.shields.io/badge/Platform-Windows%20x64-blue.svg)](#)
[![Version](https://img.shields.io/badge/Version-v1.0.0-success.svg)](https://github.com/YaserBaker7/SDU-Statistics-Tool/releases)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A **100% offline Windows desktop companion** engineered specifically for the **University of Southern Denmark (SDU) Statistics & Data Analysis** course and exam.

Built with a **Python (FastAPI + NumPy + SciPy)** statistical engine embedded inside a native **Edge WebView2** desktop window with a crisp **React 19 + TypeScript + Tailwind CSS** interface — providing exact Excel parity, Danish decimal support (`63,15`), `.xlsx`/`.csv` upload, half-up rounding controls, and instant hypothesis test decisions with zero internet connection required.

---

## 📸 Screenshots

| Exam Picker & Wizard | Simple Linear Regression & Correlation |
| :---: | :---: |
| ![Exam Picker & Wizard](docs/screenshots/exam-wizard.jpg) | ![Simple Linear Regression & Correlation](docs/screenshots/regression-solver.jpg) |

---

## ✨ Complete Course Coverage (Lectures 1–12)

* **Quick Exam Wizard**: Interactive decision helper that maps exam questions directly to the exact statistical solver needed.
* **L1 — Descriptive Statistics**: Mean, Median, Mode(s), Sample & Population SD/Variance, `PERCENTILE.INC`, `PERCENTRANK.INC`, IQR Outlier Detection, Skewness, Kurtosis, and Histograms.
* **L2–3 — Probability, Sets & Bayes**: 2-event & 3-event union/intersection/conditional/independence solvers, Set Expression Equivalence Checker, Law of Total Probability, multi-scenario Bayes partitions, and diagnostic test calculators.
* **L4 — Discrete Random Variables & Binomial**: Custom PMF/CDF validator & calculator (with linear/quadratic transforms $Y = aX + b$ and $X^2$) + Binomial & Bernoulli (`BINOM.DIST` / `BINOM.INV`).
* **L5 — Continuous Distributions & CLT**: Normal, Standard Normal, Uniform, Exponential (+ Inv CDF), Log-Normal, Student-$t$, Custom PDF Integrator & Quantile Solver, Linear Combinations, and Central Limit Theorem.
* **L6–8 — Hypothesis Testing & ANOVA**: One-Sample $t$-test & $z$-test with simultaneous 90% / 95% / 99% CIs, Two-Sample Independent Welch $t$-test (exact Excel rounded integer $df$) & Paired $t$-test, plus One-Way ANOVA with FWER calculator and automatic Bonferroni pairwise Welch post-hoc tests.
* **L9–10 — Regression & Correlation**: Simple Linear Regression (fixing Excel's missing sign on Multiple $R$ + Extrapolation warnings & CI/PI plots) and Multiple Regression with categorical dummy variables, contrast testing, and automated stepwise/backward variable selection.
* **L11–12 — Proportions**: One-Proportion $Z$-test / CI (+ reverse sample size solver) and Two-Proportions Pooled $Z$-test.

### Exam-Focused Quality of Life
* **Excel & Paste Input**: Upload `.xlsx`/`.csv` files directly or paste raw Excel columns, comma-separated values, or Danish-locale comma decimals.
* **Global Rounding Bar**: Switch instantly between `2 dec`, `3 dec`, `4 dec`, `6 dec`, and `Full` precision using consistent Half-Up rounding.
* **100% Local & Offline**: Runs entirely locally in a single native desktop window — no browser tabs, no console window, and no external network calls.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Statistical Engine** | Python 3, FastAPI, NumPy, SciPy, OpenPyXL, Pydantic |
| **Desktop Host** | Native Edge WebView2 via `pywebview` (in-process Uvicorn server) |
| **Frontend UI** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons |
| **Testing & Verification** | Pytest test suite covering course exercises, API endpoints, and Excel I/O |
| **Packaging** | Self-contained PyInstaller bundle + Inno Setup 6 Windows Installer |

---

## 📥 Download & Installation

### Windows Setup Installer (Recommended)
1. Go to [GitHub Releases](https://github.com/YaserBaker7/SDU-Statistics-Tool/releases).
2. Download **`SDU-Statistics-Tool-Setup-v1.0.0.exe`**.
3. Run the installer — completely self-contained (no Python or Node.js required) with Start Menu & Desktop shortcuts and clean Windows uninstallation.

### Run from Source
```powershell
# 1. Create Python virtual environment & install backend dependencies
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 2. Build frontend (if modifying UI)
cd frontend
npm install
npm run build
cd ..

# 3. Launch native desktop app
python desktop_app.py
```

### Run Verification Tests
```powershell
pytest
```

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
