"""CareerSaathi ML service — student performance prediction (FastAPI)."""
from contextlib import asynccontextmanager
from typing import Optional

import uvicorn
from fastapi import FastAPI
from pydantic import BaseModel, Field

from model import FEATURES, model


@asynccontextmanager
async def lifespan(_app: FastAPI):
    model.load()
    yield


app = FastAPI(title="CareerSaathi ML Service", version="2.0.0", lifespan=lifespan)


class PredictInput(BaseModel):
    """Every field is optional: missing values default to the typical (median) student."""
    attendance: Optional[float] = Field(None, ge=0, le=100)
    previous_marks: Optional[float] = Field(None, ge=0, le=100)
    internal_avg: Optional[float] = Field(None, ge=0, le=100)
    assignment_completion: Optional[float] = Field(None, ge=0, le=100)
    recent_trend: Optional[float] = Field(None, ge=-100, le=100)
    study_hours_per_week: Optional[float] = Field(None, ge=0, le=80)
    backlogs: Optional[int] = Field(None, ge=0, le=30)


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model.clf is not None}


@app.get("/features")
def features():
    return {"features": FEATURES, "categories": ["on-track", "moderate-risk", "needs-attention"]}


@app.post("/predict")
def predict(inp: PredictInput):
    return model.predict(inp.model_dump(exclude_none=True))


@app.get("/meta")
def meta():
    """Training/evaluation report (dataset, cross-validation, held-out metrics, feature importance)."""
    return model.meta


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000)
