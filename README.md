# Mined2026

This repository is the **project root** for Mined2026. The main deliverable is the **SmartContainer Risk Engine** dashboard, located in the `smartcontainer-risk-engine/` folder.

---
You can try our product using `https://mined2026.vercel.app`

# SmartContainer Risk Engine Dashboard

## Project Overview

The **SmartContainer Risk Engine** is a full-stack dashboard that helps customs officers and analysts **identify high-risk container shipments** efficiently. The system uses **AI/ML** to detect risky containers by combining **risk scoring**, **anomaly detection**, and **explainability** in one place.

- **Goal:** Reduce manual screening effort and focus inspection on containers that are most likely to pose a risk (e.g. weight/value mismatch, suspicious routes, or other red flags).
- **AI/ML role:** Trained models predict a **risk score** and **risk level** (Critical, Low Risk, Clear) for each container. Anomalies (e.g. declared vs measured weight) are used as features, and **explanation summaries** highlight which factors drove each prediction.
- **Dashboard role:** The UI visualizes predictions produced by these models: summary metrics, risk distribution, country-level analytics, weight discrepancy analysis, and per-container risk explanations. No ML logic runs in the frontend; it only displays and filters data from the backend.
- **Outcomes:** Customs officers get **risk scoring**, **anomaly detection**, and **explainability** in a single workflow, so they can prioritize inspections and understand why a container was flagged.

---

## System Architecture

The application follows a **three-layer architecture**:

```
User
  ↓
Frontend Dashboard (React)
  ↓
Backend API Gateway (FastAPI)
  ↓
ML Prediction System (integrated in backend)
```

- **Frontend (React):** Provides the analytics dashboard: charts, container table, filters, risk distribution, country heatmap, weight/value visualizations, and an inspection-priority panel. It talks only to the backend API.
- **Backend (FastAPI):** Acts as the **gateway** and **orchestrator**. It handles dataset uploads, validates and normalizes data, calls the ML prediction system, and exposes REST endpoints for summary, containers, and predictions.
- **ML Prediction System:** Runs inside the backend process. It performs **risk prediction** (XGBoost-based classifier), **anomaly-aware feature engineering** (e.g. weight/value discrepancies), and **explainability** (per-container explanation summaries). Predictions are returned to the backend, which then serves them to the frontend.

This separation keeps the UI decoupled from the model implementation and allows the ML component to be replaced or upgraded without changing the dashboard.

---

## Project Structure

The **SmartContainer Risk Engine** lives under the `smartcontainer-risk-engine/` directory. The layout is:

```
Mined2026/                          # Project root (this repository)
├── README.md                       # This file
├── models/                         # ML model source and notebooks (see below)
└── smartcontainer-risk-engine/     # SmartContainer Risk Engine application
    ├── frontend/                   # React dashboard application
    ├── backend/                    # FastAPI gateway + ML prediction system
    ├── README.md                   # Project-specific notes (optional)
    └── .gitignore
```

### Frontend (`smartcontainer-risk-engine/frontend/`)

Contains the **React** dashboard application:

- **Pages:** Upload (dataset upload) and Dashboard (analytics and container table).
- **Components:** Summary cards, risk distribution chart, risk percent histogram, weight discrepancy histogram, value-to-weight scatter, top risky countries chart, origin map, inspection priority panel, container table with expandable rows, export button, navbar, sidebar.
- **Services:** API client (Axios) for backend endpoints.
- **Styling:** TailwindCSS for layout and theming.

The frontend is built with **Vite** and uses **Recharts** for visualizations and **TanStack Table** for the container table (sorting, filtering, pagination).

### Backend (`smartcontainer-risk-engine/backend/`)

Contains the **FastAPI** application and the **ML prediction system**:

- **API:** `main.py` — routes for health, upload, containers, predictions, summary; CORS and file validation.
- **ML predictor:** `ml_predictor.py` — loads the trained model, runs feature engineering, and returns risk scores, risk levels, and explanation summaries.
- **Feature engineering:** `Feature_Engineer.py` — transforms raw container data into model features (e.g. weight discrepancy, value/weight ratios, route, importer/exporter stats).
- **Model package:** `SmartContainer/` — model and feature-engineering classes used by the predictor.
- **Artifacts:** `trained_model.pkl` — serialized model and label encoders used at runtime.

The backend both serves the API and runs the ML pipeline so that a single deployment provides the full “gateway + ML” stack.

---

## The `/models` Directory (Mined2026/models)

The **`/models`** directory exists at **`Mined2026/models`** (i.e. `models/` in the project root). It contains the source implementations and notebooks for the ML models used in the SmartContainer Risk Engine.

### Path

```
Mined2026/models/
```

### Contents

The **`models/`** directory holds the model-related work that supports:

- **Risk prediction** — Model training and experimentation (e.g. XGBoost and related classifiers) for container risk scoring.
- **Anomaly detection** — Explorations and feature design for weight/value anomalies and other red flags.
- **Explainability analysis** — Work related to interpreting model outputs (e.g. factor importance, SHAP-style explanations).

Representative contents include:

| Item | Description |
|------|--------------|
| **EDA.ipynb** | Exploratory data analysis on container/shipment data. |
| **XGBoost.ipynb** | XGBoost model development, training, and evaluation for risk prediction. |
| **GNN.ipynb** | Graph neural network experiments (e.g. for structure-aware risk or anomaly detection). |

These notebooks and scripts are **modular** and kept in **`models/`** for transparency and reproducibility. The same model logic (or trained artifacts produced from this directory) is integrated into **`smartcontainer-risk-engine/backend/`** for inference: the backend loads the trained model (e.g. `trained_model.pkl`), uses feature engineering consistent with the work in **`models/`**, and serves predictions and explanation summaries to the dashboard. The **`models/`** directory can also be packaged or published as a separate reusable library for use in other systems.

---

## Installation Instructions

### 1. Clone the repository

```bash
git clone https://github.com/Rey-J-Sh/Mined2026
```


### 2. Install backend dependencies

```bash
cd smartcontainer-risk-engine/backend
pip install -r requirements.txt
```

Using a virtual environment is recommended:

```bash
cd smartcontainer-risk-engine/backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
```

### 3. Install frontend dependencies

```bash
cd ../frontend
npm install
```

---

## Dependencies

### Frontend (`smartcontainer-risk-engine/frontend/`)

| Dependency        | Purpose                                  |
|-------------------|------------------------------------------|
| React             | UI components and pages                  |
| TailwindCSS       | Styling and layout                       |
| Recharts          | Charts and maps                          |
| TanStack Table    | Container table (sort, filter, paginate) |
| Axios             | HTTP client for backend API              |
| React Dropzone    | File upload (CSV/Excel)                  |
| React Toastify    | Notifications                            |
| React Router DOM  | Routing                                  |
| Vite              | Build and dev server                     |

See `smartcontainer-risk-engine/frontend/package.json` for the full list.

### Backend (`smartcontainer-risk-engine/backend/`)

| Dependency       | Purpose                         |
|------------------|---------------------------------|
| FastAPI          | REST API and request handling   |
| Pandas           | Data processing and CSV/Excel   |
| Uvicorn          | ASGI server                     |
| python-multipart | File upload parsing             |
| openpyxl / xlrd  | Excel file support              |

### Machine Learning (backend)

| Dependency   | Purpose                          |
|-------------|-----------------------------------|
| scikit-learn| Preprocessing and label encoding  |
| XGBoost     | Risk prediction model            |

See `smartcontainer-risk-engine/backend/requirements.txt` for the full list.

---

## Running the Application

Run **both** the backend and the frontend. The frontend connects to the backend API for predictions and analytics.

### Start the backend (FastAPI)

From the **Mined2026** project root:

```bash
cd smartcontainer-risk-engine/backend
uvicorn main:app --reload --port 8000
```

If using a virtual environment, activate it first (e.g. `.venv\Scripts\activate` on Windows).

The API will be available at `http://localhost:8000`.

### Start the frontend (Vite)

In a **separate terminal**, from the **Mined2026** project root:

```bash
cd smartcontainer-risk-engine/frontend
npm run dev
```

The dashboard will typically be at `http://localhost:5173`. Open this URL in the browser; the app will call the backend for uploads, summary, containers, and predictions.

**Optional:** Set `VITE_API_BASE_URL` in the frontend if the backend runs on a different host or port.

---

## Usage Workflow

1. **Upload a dataset**  
   On the Upload page, drag and drop (or select) a **CSV or Excel** file with container shipment data (e.g. container ID, origin, destination, declared/measured weight, declared value).

2. **Processing**  
   The backend validates the file, runs the ML prediction system (risk score, risk level, explanation summary), and returns the results. The UI shows progress and then updates or redirects to the dashboard.

3. **Dashboard**  
   View **summary cards** (total, critical, low-risk, average risk percent), **risk distribution** (pie chart), **risk percent histogram**, **weight discrepancy** and **value-to-weight** charts, **top risky countries**, and **inspection priority** panel.

4. **Container table**  
   Search, filter (risk level, origin, destination), sort (e.g. by risk percent), and paginate. **Double-click a row** to expand and see container details and the **risk explanation** (summary of factors).

5. **Export**  
   Use **Export Predictions (CSV)** to download container ID, risk percent, risk level, and explanation summary.

---

## Dashboard Features

- **Risk scoring for containers** — Each container gets a risk score (shown as **risk percent**, 0–100%) and a category: **Critical**, **Low Risk**, or **Clear**.
- **Risk categorization** — Summary cards and charts by risk level.
- **Weight discrepancy analysis** — Histogram of declared vs measured weight differences.
- **Value-to-weight anomaly detection** — Scatter plot of declared value vs measured weight.
- **Risk distribution analytics** — Pie chart and risk-percent histogram (e.g. 0–20%, 20–40%, …).
- **Top risky countries** — Horizontal bar chart of top origin countries by risky container count.
- **Country / origin visualization** — Origin-based heatmap or map (if enabled).
- **Container detail inspection panel** — Double-click a row to expand and view full container fields and the **risk explanation** in a formatted block.
- **Export prediction results** — Download predictions as CSV.

---

## Explainability

The system provides **model explainability** so analysts can understand why a container was scored as high or low risk:

- The ML pipeline produces **per-container explanation summaries** (e.g. key factors such as weight mismatch, origin, value/weight ratio). These are stored in `Explanation_Summary` and returned by the backend.
- In the dashboard, **double-clicking a table row** opens an expanded section that shows the **risk explanation** in a structured way (e.g. bullet points when the summary is semicolon- or newline-separated).

This supports trust and auditability for customs officers.

---

## Integration and Extensibility

- **API-first:** All data access goes through the FastAPI backend, so other tools (BI, reporting, customs systems) can use the same endpoints.
- **Replaceable ML:** The predictor and feature engineering live in the backend as a clear module and can be swapped or upgraded without changing the frontend.
- **Reusable models:** The same model and feature code can be packaged as a library and reused in other services or repositories.

SmartContainer library for backend operations is available at this repository `https://github.com/ParthGupta24/SmartContainer`
---

