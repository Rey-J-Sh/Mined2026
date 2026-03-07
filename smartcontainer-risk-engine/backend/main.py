from __future__ import annotations

import io
import time
from typing import Any, Dict, List, Literal, Optional

import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

# Import the ML prediction module
from ml_predictor import initialize_predictor, predict_from_dataframe

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}
PREDICTION_COLS = ["Risk_Score", "Risk_Level", "Explanation_Summary"]


def _ext(filename: str) -> str:
    name = (filename or "").lower()
    for ext in (".xlsx", ".xls", ".csv"):
        if name.endswith(ext):
            return ext
    return ""


def _normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    # Normalize spaces and casing while keeping original readable names.
    mapping: Dict[str, str] = {}
    for c in df.columns:
        if not isinstance(c, str):
            continue
        cleaned = c.strip().replace(" ", "_")
        mapping[c] = cleaned
    df = df.rename(columns=mapping)

    # Map common variants to required names.
    lower_map = {c.lower(): c for c in df.columns if isinstance(c, str)}

    def rename_if_present(variants: List[str], target: str) -> None:
        for v in variants:
            src = lower_map.get(v)
            if src and src != target and src in df.columns and target not in df.columns:
                df.rename(columns={src: target}, inplace=True)
                lower_map[target.lower()] = target
                return

    rename_if_present(["container_id", "containerid", "container"], "Container_ID")
    rename_if_present(["origin_country", "origin"], "Origin_Country")
    rename_if_present(["destination_port", "destination", "dest_port"], "Destination_Port")
    rename_if_present(["risk_score", "risk"], "Risk_Score")
    rename_if_present(["risk_level", "risklabel", "risk_category"], "Risk_Level")
    rename_if_present(["explanation_summary", "explanation", "reason"], "Explanation_Summary")

    return df


def _read_dataset(filename: str, raw: bytes) -> pd.DataFrame:
    ext = _ext(filename)
    if ext == ".csv":
        try:
            return pd.read_csv(io.BytesIO(raw))
        except Exception:
            # fallback for UTF-8 w/ BOM, etc.
            return pd.read_csv(io.StringIO(raw.decode("utf-8", errors="replace")))
    if ext in {".xlsx", ".xls"}:
        return pd.read_excel(io.BytesIO(raw))
    raise ValueError("Unsupported file extension.")


def _risk_level_normalize(value: Any) -> Optional[str]:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return None
    s = str(value).strip().lower()
    if not s:
        return None
    if "critical" in s or s in {"high", "high_risk", "highrisk"}:
        return "Critical"
    if "low" in s:
        return "Low Risk"
    if "clear" in s:
        return "Clear"
    return str(value).strip()


def _summary_from_rows(rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    total = len(rows)
    risk_scores = []
    critical = 0
    low = 0
    clear = 0
    
    for r in rows:
        rl = _risk_level_normalize(r.get("Risk_Level"))
        if rl == "Critical":
            critical += 1
        elif rl == "Low Risk":
            low += 1
        elif rl == "Clear":
            clear += 1
            
        try:
            rs = float(r.get("Risk_Score"))
            if 0.0 <= rs <= 1.0:
                risk_scores.append(rs)
        except Exception:
            pass

    avg = sum(risk_scores) / len(risk_scores) if risk_scores else None
    return {
        "total_containers": total,
        "critical_containers": critical,
        "low_risk_containers": low,
        "clear_containers": clear,
        "average_risk_score": avg,
    }


class _State:
    last_upload_at: Optional[float] = None
    filename: Optional[str] = None
    containers: List[Dict[str, Any]] = []
    ml_meta: Dict[str, Any] = {}


STATE = _State()

app = FastAPI(title="SmartContainer Risk Engine - Integrated ML", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """
    Initialize the ML model when the FastAPI application starts.
    The model will be loaded once and reused for all predictions.
    """
    try:
        # Initialize the predictor with the path to your trained model
        # Make sure this path points to where your trained_model.pkl file is located
        initialize_predictor("trained_model.pkl")
        print("✓ ML Model loaded successfully")
    except Exception as e:
        print(f"✗ Failed to load ML model: {e}")
        print("  The backend will still run but predictions will not work.")
        print("  Make sure trained_model.pkl exists in the backend directory.")


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "ok": True,
        "has_data": bool(STATE.containers),
        "last_upload_at": STATE.last_upload_at,
        "ml_model_integrated": True,
    }


@app.post("/upload_dataset")
async def upload_dataset(file: UploadFile = File(...)) -> Dict[str, Any]:
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename.")

    ext = _ext(file.filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Only CSV and Excel files are allowed.",
        )

    # Limit size (basic protection). Adjust as needed for hackathon.
    raw = await file.read()
    if len(raw) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 25MB).")

    # Parse the uploaded file (keep original schema for the ML pipeline)
    try:
        df_raw = _read_dataset(file.filename, raw)
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Unable to read dataset file: {str(e)}"
        ) from e

    # Check if the raw dataset already has predictions (for backward compatibility)
    has_predictions = all(col in df_raw.columns for col in PREDICTION_COLS)

    if has_predictions:
        # Dataset already contains predictions, use them directly,
        # but normalize column naming for the dashboard UI.
        print("Dataset already contains predictions, using existing columns")
        df = _normalize_columns(df_raw.copy())
        rows = df.where(pd.notnull(df), None).to_dict(orient="records")
        ml_meta = {"mode": "pre_predicted"}
    else:
        # Use integrated ML model to generate predictions on the ORIGINAL schema.
        print("Generating predictions using integrated ML model...")
        try:
            # The predict_from_dataframe function returns a list of dictionaries
            # where each dictionary contains all the original columns plus predictions.
            rows = predict_from_dataframe(df_raw)
            ml_meta = {
                "mode": "ml_predicted",
                "model": "xgboost_integrated",
                "containers_processed": len(rows),
            }
            print(f"✓ Generated predictions for {len(rows)} containers")
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"ML prediction failed: {str(e)}"
            ) from e

    # Normalize Risk_Level values in the results
    for row in rows:
        if "Risk_Level" in row:
            row["Risk_Level"] = _risk_level_normalize(row["Risk_Level"])

    STATE.last_upload_at = time.time()
    STATE.filename = file.filename
    STATE.containers = rows
    STATE.ml_meta = ml_meta

    return {
        "ok": True,
        "filename": file.filename,
        "ml_integrated": True,
        "row_count": len(rows),
        "summary": _summary_from_rows(rows),
        "ml_meta": ml_meta,
        "containers": rows[:500],  # return first chunk; fetch full via /containers
    }


@app.get("/containers")
def get_containers(
    limit: int = 10000,
    offset: int = 0,
    risk_level: Optional[Literal["Critical", "Low Risk", "Clear"]] = None,
    search: Optional[str] = None,
) -> Dict[str, Any]:
    rows = STATE.containers
    if not rows:
        return {"items": [], "total": 0, "offset": offset, "limit": limit}

    filtered = rows
    if risk_level:
        filtered = [r for r in filtered if _risk_level_normalize(r.get("Risk_Level")) == risk_level]

    if search:
        q = search.strip().lower()
        if q:
            def hit(r: Dict[str, Any]) -> bool:
                for k in ("Container_ID", "Importer_ID", "Exporter_ID"):
                    v = r.get(k)
                    if v is not None and q in str(v).lower():
                        return True
                return False

            filtered = [r for r in filtered if hit(r)]

    total = len(filtered)
    sliced = filtered[offset : offset + limit]
    return {"items": sliced, "total": total, "offset": offset, "limit": limit}


@app.get("/predictions")
def get_predictions(
    limit: int = 10000,
    offset: int = 0,
) -> Dict[str, Any]:
    rows = STATE.containers
    if not rows:
        return {"items": [], "total": 0, "offset": offset, "limit": limit}

    items = []
    for r in rows[offset : offset + limit]:
        items.append(
            {
                "Container_ID": r.get("Container_ID"),
                "Risk_Score": r.get("Risk_Score"),
                "Risk_Level": _risk_level_normalize(r.get("Risk_Level")),
                "Explanation_Summary": r.get("Explanation_Summary"),
            }
        )

    return {"items": items, "total": len(rows), "offset": offset, "limit": limit}


@app.get("/summary")
def get_summary() -> Dict[str, Any]:
    return _summary_from_rows(STATE.containers)