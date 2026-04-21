from fastapi import APIRouter, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
import pandas as pd
import io
import json
from pathlib import Path
from app.services.analytics import compute_analytics

router = APIRouter()

@router.post("/analyze")
async def analyze_csv(file: UploadFile = File(...)):
    """
    Accepts a CSV file of processed comments and returns analytics.
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")
    
    try:
        content = await file.read()
        df = pd.read_csv(io.BytesIO(content))
        results = compute_analytics(df)
        return JSONResponse(content=results)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/sample-data")
async def get_sample_data():
    """
    Returns pre-computed analytics for demonstration purposes.
    """
    sample_path = Path(__file__).parent.parent.parent / "data" / "sample_data.json"
    try:
        with open(sample_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return JSONResponse(content=data)
    except FileNotFoundError:
        # Fallback to an empty schema if file not found
        return JSONResponse(content={
            "total_comments": 0,
            "unique_orders": 0,
            "negative_percentage": 0,
            "sentiment_distribution": {},
            "top_categories": [],
            "top_sub_categories": [],
            "samples": []
        })
