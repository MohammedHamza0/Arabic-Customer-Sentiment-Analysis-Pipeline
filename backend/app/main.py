from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.routers import analysis
from pathlib import Path
import os

app = FastAPI(
    title="Arabic Customer Sentiment Analysis API",
    description="Backend API for customer sentiment and category analysis"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(analysis.router, prefix="/api", tags=["analysis"])

# Mount frontend
frontend_dir = Path(__file__).parent.parent.parent / "frontend"
if os.path.exists(frontend_dir):
    app.mount("/", StaticFiles(directory=str(frontend_dir), html=True), name="frontend")
