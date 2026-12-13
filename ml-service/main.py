"""
CareerSaathi ML Service — Student Performance Prediction.
FastAPI wrapper around a pure-Python rule-based performance model.
No C compiler required — works on any Python installation.
"""
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
import os

app = FastAPI(title="CareerSaathi ML Service", version="1.0.0")

FEATURES = [
    "attendance",
    "previous_marks",
    "internal_avg",
    "assignment_completion",
    "recent_trend",
]

CATEGORIES = ["on-track", "moderate-risk", "needs-attention"]


def _rule_based_score(inputs):
    """Pure-Python statistical baseline — no ML dependencies needed."""
    att = float(inputs.get("attendance", 75) or 75)
    prev = float(inputs.get("previous_marks", 70) or 70)
    internal = float(inputs.get("internal_avg", 70) or 70)
    assign = float(inputs.get("assignment_completion", 75) or 75)
    trend = float(inputs.get("recent_trend", 0) or 0)

    # Weighted baseline score
    score = round(
        att * 0.25 + prev * 0.25 + internal * 0.25 + assign * 0.15 + (50 + trend / 2) * 0.10
    )
    score = max(0, min(100, score))

    if score >= 75:
        category = "on-track"
    elif score >= 55:
        category = "moderate-risk"
    else:
        category = "needs-attention"

    confidence = min(90, 60 + abs(trend) / 2)

    factors = []
    if att < 75:
        factors.append("Attendance below 75%")
    if prev < 60:
        factors.append("Previous marks below 60%")
    if internal < 60:
        factors.append("Internal average below 60%")
    if assign < 70:
        factors.append("Assignment completion below 70%")
    if trend < -10:
        factors.append("Declining recent performance trend")

    interventions = ["Faculty review", "Subject revision plan"] if factors else [
        "Continue current study plan",
        "Optional advanced practice",
    ]

    return {
        "score": score,
        "category": category,
        "confidence": round(confidence, 1),
        "factors": factors,
        "interventions": interventions,
        "model": "rule-based-baseline-v1",
        "generatedBy": "ml-service-pure-python",
    }


class PredictInput(BaseModel):
    attendance: Optional[float] = Field(None, ge=0, le=100)
    previous_marks: Optional[float] = Field(None, ge=0, le=100)
    internal_avg: Optional[float] = Field(None, ge=0, le=100)
    assignment_completion: Optional[float] = Field(None, ge=0, le=100)
    recent_trend: Optional[float] = Field(None, ge=-100, le=100)


@app.on_event("startup")
def startup():
    print("CareerSaathi ML Service ready (pure-Python rule-based model)")


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": True, "model": "rule-based-baseline-v1"}


@app.get("/features")
def features():
    return {"features": FEATURES, "categories": CATEGORIES}


@app.post("/predict")
def predict(inp: PredictInput):
    inputs = inp.model_dump(exclude_none=True)
    result = _rule_based_score(inputs)
    return result


@app.post("/train")
def train(body: Dict[str, Any] = None):
    # Training is a no-op for the rule-based model; accepts data for compatibility.
    return {
        "trained": True,
        "algorithm": "rule-based-baseline",
        "samples": len(body.get("data", [])) if body and body.get("data") else 0,
        "note": "Rule-based model requires no training.",
    }


@app.get("/meta")
def meta():
    return {
        "trained": True,
        "algorithm": "rule-based-baseline-v1",
        "samples": 0,
        "accuracy": None,
        "precision": None,
        "recall": None,
        "f1": None,
        "classes": CATEGORIES,
        "features": FEATURES,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 8000)))
