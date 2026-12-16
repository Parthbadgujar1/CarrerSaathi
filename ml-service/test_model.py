"""pytest ml-service/test_model.py — sanity checks on the trained models."""
from model import model

model.load()


def test_strong_student_is_on_track():
    r = model.predict({"attendance": 95, "previous_marks": 85, "internal_avg": 82, "assignment_completion": 95, "recent_trend": 8, "study_hours_per_week": 16, "backlogs": 0})
    assert r["category"] == "on-track" and r["score"] >= 75


def test_struggling_student_is_flagged_with_reasons():
    r = model.predict({"attendance": 52, "previous_marks": 38, "internal_avg": 40, "assignment_completion": 35, "recent_trend": -20, "study_hours_per_week": 3, "backlogs": 4})
    assert r["category"] == "needs-attention" and len(r["factors"]) >= 2 and r["interventions"]


def test_more_attendance_never_lowers_the_score():
    lo = model.predict({"attendance": 55})["predicted_final_score"]
    hi = model.predict({"attendance": 90})["predicted_final_score"]
    assert hi >= lo


def test_missing_inputs_use_typical_values():
    assert 0 <= model.predict({})["score"] <= 100
