"""
Student-performance model used by the API: loads the trained artefacts (or trains them on first start) and returns
a prediction with a plain-language explanation.

  * risk category + confidence      <- risk_classifier.joblib (logistic regression, trained by train.py)
  * predicted final score (0-100)   <- score_regressor.joblib (ridge regression)
  * "why"                           <- local attribution: how many points the score would change if each feature were
                                       at the typical (median) student's value — model-agnostic and easy to read.
"""
import json
import os
import subprocess
import sys

import joblib
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
FEATURES = ["attendance", "previous_marks", "internal_avg", "assignment_completion", "recent_trend", "study_hours_per_week", "backlogs"]
LABELS = {
    "attendance": "Attendance", "previous_marks": "Previous marks", "internal_avg": "Internal assessments",
    "assignment_completion": "Assignment completion", "recent_trend": "Recent trend",
    "study_hours_per_week": "Weekly study hours", "backlogs": "Backlogs",
}
UNITS = {"attendance": "%", "previous_marks": "%", "internal_avg": "%", "assignment_completion": "%", "recent_trend": " pts", "study_hours_per_week": " h", "backlogs": ""}
ACTIONS = {
    "attendance": "Attendance follow-up and a catch-up plan for missed classes",
    "previous_marks": "Foundation revision for weak subjects",
    "internal_avg": "Targeted practice before the next internal test",
    "assignment_completion": "Weekly assignment check-ins with a mentor",
    "recent_trend": "Early conversation with a mentor about what changed recently",
    "study_hours_per_week": "A realistic weekly study timetable (start with +3 hours)",
    "backlogs": "Backlog clearing plan with exam dates",
}


class PerformanceModel:
    def __init__(self):
        self.clf = None
        self.reg = None
        self.meta = {}

    def load(self):
        paths = [os.path.join(HERE, "models", f) for f in ("risk_classifier.joblib", "score_regressor.joblib", "metrics.json")]
        if not all(os.path.exists(p) for p in paths):
            # First start without artefacts: train (takes a few seconds).
            subprocess.run([sys.executable, "train.py"], cwd=HERE, check=True)
        self.clf = joblib.load(paths[0])
        self.reg = joblib.load(paths[1])
        with open(paths[2]) as f:
            self.meta = json.load(f)
        return self

    def _row(self, inputs):
        med = self.meta["medians"]
        return {f: float(inputs[f]) if inputs.get(f) is not None else float(med[f]) for f in FEATURES}

    def predict(self, inputs):
        row = self._row(inputs)
        x = pd.DataFrame([row], columns=FEATURES)
        proba = dict(zip(self.clf.classes_, self.clf.predict_proba(x)[0]))
        category = max(proba, key=proba.get)
        score = float(min(100, max(0, self.reg.predict(x)[0])))

        # Local attribution: score change versus the typical student, feature by feature.
        med = self.meta["medians"]
        effects = []
        for f in FEATURES:
            typical = pd.DataFrame([{**row, f: med[f]}], columns=FEATURES)
            delta = score - float(self.reg.predict(typical)[0])
            effects.append((f, delta))
        effects.sort(key=lambda t: t[1])
        factors, strengths = [], []
        for f, d in effects:
            text = f"{LABELS[f]} {row[f]:.0f}{UNITS[f]} (typical {med[f]:.0f}{UNITS[f]}) — {'costs' if d < 0 else 'adds'} about {abs(d):.1f} points"
            if d <= -1.0 and len(factors) < 3:
                factors.append(text)
            elif d >= 1.0:
                strengths.append(text)
        interventions = [ACTIONS[f] for f, d in effects if d <= -1.0][:3]
        if category == "needs-attention":
            interventions.insert(0, "Faculty review meeting this week")
        if not interventions:
            interventions = ["Continue the current study plan", "Try one stretch goal (advanced practice or a project)"]
        return {
            "score": round(score),
            "predicted_final_score": round(score, 1),
            "category": category,
            "confidence": round(float(proba[category]) * 100, 1),
            "probabilities": {k: round(float(v), 3) for k, v in proba.items()},
            "factors": factors,
            "strengths": strengths[:2],
            "interventions": interventions[:4],
            "model": f"{self.meta['classifier']['selected']}+{self.meta['regressor']['selected']} (trained on {self.meta['dataset']['rows']} records)",
            "generatedBy": "python-ml",
        }


model = PerformanceModel()
