"""
CareerSaathi — Student Performance Prediction ML Model.
Trains a scikit-learn RandomForest classifier to predict academic risk category
from tabular student features. Falls back to a deterministic rule-based scorer
when no training data is available.
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix
from sklearn.preprocessing import LabelEncoder

MODEL_PATH = os.path.join(os.path.dirname(__file__), "performance_model.joblib")
META_PATH = os.path.join(os.path.dirname(__file__), "model_meta.json")

FEATURES = [
    "attendance",
    "previous_marks",
    "internal_avg",
    "assignment_completion",
    "recent_trend",
]

CATEGORIES = ["on-track", "moderate-risk", "needs-attention"]


def _rule_based_score(inputs):
    att = float(inputs.get("attendance", 75) or 75)
    prev = float(inputs.get("previous_marks", 70) or 70)
    internal = float(inputs.get("internal_avg", 70) or 70)
    assign = float(inputs.get("assignment_completion", 75) or 75)
    trend = float(inputs.get("recent_trend", 0) or 0)
    score = round(att * 0.25 + prev * 0.25 + internal * 0.25 + assign * 0.15 + (50 + trend / 2) * 0.10)
    if score >= 75:
        category = "on-track"
    elif score >= 55:
        category = "moderate-risk"
    else:
        category = "needs-attention"
    factors = []
    if att < 75: factors.append("Attendance below 75%")
    if prev < 60: factors.append("Previous marks below 60%")
    if internal < 60: factors.append("Internal average below 60%")
    if assign < 70: factors.append("Assignment completion below 70%")
    if trend < -10: factors.append("Declining recent trend")
    interventions = ["Faculty review", "Subject revision plan"] if factors else ["Continue current plan"]
    return {
        "score": score,
        "category": category,
        "confidence": min(90, 60 + abs(trend) / 2),
        "factors": factors,
        "interventions": interventions,
        "model": "rule-based-baseline-v1",
    }


def _make_synthetic_data(n=400):
    """Generate labelled synthetic data for demonstration when no real data exists."""
    rng = np.random.default_rng(42)
    rows = []
    for _ in range(n):
        att = rng.integers(40, 100)
        prev = rng.integers(30, 100)
        internal = rng.integers(30, 100)
        assign = rng.integers(20, 100)
        trend = rng.integers(-30, 30)
        score = att * 0.25 + prev * 0.25 + internal * 0.25 + assign * 0.15 + (50 + trend / 2) * 0.10
        if score >= 75:
            cat = "on-track"
        elif score >= 55:
            cat = "moderate-risk"
        else:
            cat = "needs-attention"
        rows.append([att, prev, internal, assign, trend, cat])
    df = pd.DataFrame(rows, columns=FEATURES + ["category"])
    return df


class PerformanceModel:
    def __init__(self):
        self.model = None
        self.meta = {"trained": False, "algorithm": "rule-based-fallback", "samples": 0}

    def train(self, df=None):
        if df is None or len(df) < 10:
            df = _make_synthetic_data()
            self.meta["algorithm"] = "random-forest-synthetic"
            self.meta["note"] = "Trained on synthetic demonstration data"
        else:
            self.meta["algorithm"] = "random-forest-real"
        X = df[FEATURES].apply(pd.to_numeric, errors="coerce").fillna(df[FEATURES].median())
        y = df["category"]
        le = LabelEncoder()
        y_enc = le.fit_transform(y)
        X_train, X_test, y_train, y_test = train_test_split(X, y_enc, test_size=0.2, random_state=42, stratify=y_enc if len(set(y_enc)) > 1 else None)
        clf = RandomForestClassifier(n_estimators=100, max_depth=8, random_state=42, class_weight="balanced")
        clf.fit(X_train, y_train)
        pred = clf.predict(X_test)
        acc = accuracy_score(y_test, pred)
        pr, rc, f1, _ = precision_recall_fscore_support(y_test, pred, average="weighted", zero_division=0)
        self.model = clf
        self.meta = {
            "trained": True,
            "algorithm": "random-forest",
            "samples": len(df),
            "accuracy": round(float(acc), 4),
            "precision": round(float(pr), 4),
            "recall": round(float(rc), 4),
            "f1": round(float(f1), 4),
            "confusion_matrix": confusion_matrix(y_test, pred).tolist(),
            "classes": le.classes_.tolist(),
            "features": FEATURES,
        }
        joblib.dump(clf, MODEL_PATH)
        with open(META_PATH, "w") as f:
            json.dump(self.meta, f, indent=2)
        return self.meta

    def load(self):
        if os.path.exists(MODEL_PATH):
            self.model = joblib.load(MODEL_PATH)
        if os.path.exists(META_PATH):
            with open(META_PATH) as f:
                self.meta = json.load(f)
        return self.meta

    def predict(self, inputs):
        if self.model is None:
            self.load()
        if self.model is not None:
            x = pd.DataFrame([[inputs.get(f, 50) for f in FEATURES]], columns=FEATURES)
            pred = int(self.model.predict(x)[0])
            proba = self.model.predict_proba(x)[0]
            conf = round(float(max(proba)) * 100, 1)
            category = CATEGORIES[pred] if pred < len(CATEGORIES) else "moderate-risk"
            factors = []
            if float(inputs.get("attendance", 75) or 75) < 75: factors.append("Attendance below 75%")
            if float(inputs.get("previous_marks", 70) or 70) < 60: factors.append("Previous marks below 60%")
            if float(inputs.get("internal_avg", 70) or 70) < 60: factors.append("Internal average below 60%")
            if float(inputs.get("assignment_completion", 75) or 75) < 70: factors.append("Assignment completion below 70%")
            if float(inputs.get("recent_trend", 0) or 0) < -10: factors.append("Declining recent trend")
            interventions = ["Faculty review", "Subject revision plan"] if factors else ["Continue current plan"]
            return {
                "score": round(float(np.clip(np.mean([inputs.get(f, 50) for f in FEATURES]), 0, 100))),
                "category": category,
                "confidence": conf,
                "factors": factors,
                "interventions": interventions,
                "model": self.meta.get("algorithm", "ml-model"),
            }
        return _rule_based_score(inputs)


model = PerformanceModel()


def train_model(df=None):
    return model.train(df)


def get_model():
    return model


if __name__ == "__main__":
    meta = model.train()
    print(json.dumps(meta, indent=2))
