# SmartContainer Risk Engine Dashboard

## Project Overview

The **SmartContainer Risk Engine** is a full-stack dashboard that helps customs officers and analysts **identify high-risk container shipments** efficiently. The system uses **AI/ML** to detect risky containers by combining **risk scoring**, **anomaly detection**, and **explainability** in one place.

- **Goal:** Reduce manual screening effort and focus inspection on containers that are most likely to pose a risk (e.g. weight/value mismatch, suspicious routes, or other red flags).
- **AI/ML role:** Trained models predict a **risk score** and **risk level** (Critical, Low Risk, Clear) for each container. Anomalies (e.g. declared vs measured weight) are used as features, and **SHAP-based explanations** highlight which factors drove each prediction.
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
- **Backend (FastAPI):** Acts as the **gateway** and **orchestrator**. It handles dataset uploads, validates and normalizes data, calls the ML prediction system, and exposes REST endpoints for summary, containers, and predictions. It does not implement ML algorithms itself; it delegates to the integrated ML module.
- **ML Prediction System:** Runs inside the backend process. It performs **risk prediction** (e.g. XGBoost-based classifier), **anomaly-aware feature engineering** (e.g. weight/value discrepancies), and **explainability** (e.g. SHAP). Predictions and explanation summaries are returned to the backend, which then serves them to the frontend.

This separation keeps the UI decoupled from the model implementation and allows the ML component to be replaced or upgraded without changing the dashboard.

---

## Project Structure

The repository is organized as follows:

```
smartcontainer-risk-engine/
├── frontend/          # React dashboard application
├── backend/           # FastAPI gateway + integrated ML prediction system
├── README.md
└── .gitignore
```

### Frontend (`frontend/`)

Contains the **React** dashboard application:

- **Pages:** Upload (dataset upload) and Dashboard (analytics and container table).
- **Components:** Summary cards, risk distribution chart, risk percent histogram, weight discrepancy histogram, value-to-weight scatter, top risky countries chart, origin map, inspection priority panel, container table with expandable rows, export button, navbar, sidebar.
- **Services:** API client (Axios) for backend endpoints.
- **Styling:** TailwindCSS for layout and theming.

The frontend is built with **Vite** and uses **Recharts** for visualizations and **TanStack Table** for the container table (sorting, filtering, pagination).

### Backend (`backend/`)

Contains the **FastAPI** application and the **ML prediction system**:

- **API:** `main.py` — routes for health, upload, containers, predictions, summary; CORS and file validation.
- **ML gateway / predictor:** `ml_predictor.py` — loads the trained model, runs feature engineering, and returns risk scores, risk levels, and explanation summaries.
- **Feature engineering:** `Feature_Engineer.py` — transforms raw container data into model features (e.g. weight discrepancy, value/weight ratios).
- **Model definitions / utilities:** `SmartContainer/` — model-related code and utilities used by the predictor.
- **Artifacts:** `trained_model.pkl` (or similar) — serialized model and encoders used at runtime.

The backend both serves the API and runs the ML pipeline so that a single deployment provides the full “gateway + ML” stack.

### Models / ML component (inside `backend/`)

The **source code for risk prediction, anomaly-aware features, and explainability** lives in the backend:

- **Risk prediction:** Trained classifier (e.g. XGBoost) that outputs risk score and risk level (Critical, Low Risk, Clear).
- **Anomaly detection:** Encoded in the feature set (e.g. declared vs measured weight, value/weight ratios) and in derived charts (weight discrepancy, value-to-weight scatter).
- **Explainability:** SHAP (or equivalent) is used to produce per-container explanation summaries shown in the dashboard.

This code is **modular**: the predictor and feature engineering can be reused or extracted into a separate library repository for plug-and-play use in other systems (e.g. other APIs or batch jobs). The dashboard does not depend on a specific ML framework beyond the API contract (risk score, risk level, explanation summary).

---

## Models Directory Explanation

The project does not use a separate top-level **`/models`** folder. Instead, the **model implementation and related logic** are part of the **backend** for simplicity and single-repo deployment:

- **Location:** `backend/ml_predictor.py`, `backend/Feature_Engineer.py`, `backend/SmartContainer/` (and any other model utilities).
- **Responsibilities:**
  - **Risk prediction:** Load the trained model, run feature engineering, and output risk score and risk level per container.
  - **Anomaly detection:** Compute and use features that capture anomalies (e.g. weight discrepancy, value/weight outliers).
  - **Explainability analysis:** Generate per-container explanation summaries (e.g. via SHAP) so analysts can see which factors drove the score.

The same logic is designed to be **modular and reusable**. It can be packaged as a separate library or service (e.g. in another repository) for use in other applications while this repo keeps an integrated backend for the dashboard.

---

## Installation Instructions

### 1. Clone the repository

```bash
git clone <repository_url>
cd smartcontainer-risk-engine
```

Replace `<repository_url>` with the actual Git URL (e.g. `https://github.com/your-org/smartcontainer-risk-engine.git`).

### 2. Install backend dependencies

```bash
cd backend
pip install -r requirements.txt
```

Using a virtual environment is recommended:

```bash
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

### Frontend

| Dependency        | Purpose                          |
|-------------------|----------------------------------|
| React             | UI components and pages          |
| TailwindCSS       | Styling and layout               |
| Recharts          | Charts and maps                  |
| TanStack Table    | Container table (sort, filter, paginate) |
| Axios             | HTTP client for backend API      |
| React Dropzone    | File upload (CSV/Excel)          |
| React Toastify    | Notifications                    |
| React Router DOM  | Routing                          |
| Vite              | Build and dev server             |

Additional dependencies are listed in `frontend/package.json`.

### Backend

| Dependency      | Purpose                    |
|-----------------|----------------------------|
| FastAPI         | REST API and request handling |
| Pandas          | Data processing and CSV/Excel |
| Uvicorn         | ASGI server                |
| python-multipart| File upload parsing        |
| openpyxl / xlrd | Excel file support         |

### Machine Learning (backend)

| Dependency   | Purpose                    |
|-------------|----------------------------|
| scikit-learn | Preprocessing / utilities  |
| XGBoost     | Trained risk prediction model |

Explainability (e.g. SHAP) may be used in the model training or inference pipeline; see `backend/` and the model package for exact dependencies.

Additional backend dependencies are listed in `backend/requirements.txt`.

---

## Running the Application

The frontend connects to the backend API for predictions and analytics. Run **both** the backend and the frontend.

### Start the backend (FastAPI)

From the project root:

```bash
cd backend
uvicorn main:app --reload --port 8000
```

Or, if using a virtual environment:

```bash
cd backend
.venv\Scripts\activate   # Windows
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`. Optional: set `VITE_API_BASE_URL` (or the backend URL used by the frontend) if you use a different host or port.

### Start the frontend (Vite)

In a **separate terminal**:

```bash
cd frontend
npm run dev
```

The dashboard will typically be at `http://localhost:5173` (or the port shown in the terminal). Use this URL in the browser; the app will call the backend for uploads, summary, containers, and predictions.

---

## Usage Workflow

1. **Upload a dataset**  
   On the Upload page, drag and drop (or select) a **CSV or Excel** file containing container shipment data (e.g. container ID, origin, destination, declared/measured weight, declared value).

2. **Processing**  
   The backend validates the file, runs the ML prediction system (risk score, risk level, explanation summary), and returns the results. The UI shows progress and then redirects or updates the dashboard.

3. **Dashboard**  
   View **summary cards** (total, critical, low-risk, average risk percent), **risk distribution** (e.g. pie chart), **risk percent histogram**, **weight discrepancy** and **value-to-weight** charts, **top risky countries**, and (if present) **origin map** and **inspection priority** panel.

4. **Container table**  
   Search, filter (risk level, origin, destination), sort (e.g. by risk percent), and paginate. **Double-click a row** to expand and see container details and the **risk explanation** (SHAP-style summary).

5. **Export**  
   Use **Export Predictions (CSV)** to download container ID, risk percent, risk level, and explanation summary for offline use.

---

## Dashboard Features

- **Risk scoring for containers** — Each container gets a risk score (shown as **risk percent**, 0–100%) and a category: **Critical**, **Low Risk**, or **Clear**.
- **Risk categorization** — Summary cards and charts show counts and distribution by risk level (e.g. critical vs low risk vs clear).
- **Weight discrepancy analysis** — Histogram (or similar) of declared vs measured weight differences to spot weight-related anomalies.
- **Value-to-weight anomaly detection** — Scatter plot of declared value vs measured weight to highlight outliers.
- **Risk distribution analytics** — Pie chart and risk-percent histogram (e.g. 0–20%, 20–40%, …) to see how many containers fall in each band.
- **Top risky countries** — Horizontal bar chart of top origin countries by risky container count (low risk + critical).
- **Country / origin visualization** — Origin-based heatmap or map (if enabled) for geographic risk overview.
- **Container detail inspection panel** — Double-click a row to expand and view full container fields and the **risk explanation** (SHAP summary) in a clear, formatted block.
- **Export prediction results** — Download predictions as CSV (container ID, risk percent, risk level, explanation summary).

---

## Explainability

The system provides **model explainability** so analysts can understand why a container was scored as high or low risk:

- **SHAP (or equivalent):** The ML pipeline produces **per-container explanation summaries** that describe the main factors contributing to the risk score (e.g. weight mismatch, origin, value/weight ratio). These are stored in a field such as `Explanation_Summary`.
- **Dashboard:** In the container table, **double-clicking a row** opens an expanded section that shows the **risk explanation** in a structured way (e.g. bullet points when the summary is semicolon- or newline-separated). No separate “AI-generated” interpretation is required; the dashboard focuses on presenting the model’s own explanation clearly.

This helps customs officers quickly see which factors drove each prediction and supports both trust and auditability.

---

## Integration and Extensibility

The **modular architecture** allows the SmartContainer Risk Engine to fit into existing workflows:

- **API-first:** All data access goes through the FastAPI backend, so other tools (e.g. BI, reporting, or customs systems) can consume the same endpoints.
- **Replaceable ML:** The predictor and feature engineering live in the backend as a clear module; they can be swapped (e.g. different model or SHAP implementation) without changing the frontend.
- **Reusable models:** The same model and feature code can be packaged as a library and reused in other services or repositories for plug-and-play risk prediction and explainability.

---

## License

This project is provided as-is for evaluation and use in hackathons or open-source contexts. A specific license (e.g. MIT, Apache 2.0) can be added here once chosen by the maintainers.
