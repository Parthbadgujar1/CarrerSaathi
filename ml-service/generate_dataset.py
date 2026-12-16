"""
Synthetic student-performance dataset generator (reproducible, seed = 2026).

WHY SYNTHETIC: real student records are personal data and cannot be published. This generator produces 3,000 students
from an explicit *causal story* so the data behaves like a real campus: a hidden academic ability and a hidden
conscientiousness drive attendance, assignment completion, study hours, earlier marks and backlogs; the final exam score
is then a noisy function of those observable signals. The risk label is derived from the FINAL SCORE (the outcome),
never from a rule applied to the input columns, so a model cannot "cheat" by re-learning a formula — it has to predict
a noisy outcome, and its accuracy is honestly below 100%.

Replace data/student_performance.csv with an institution's own anonymised export (same columns) and run `python train.py`.
"""
import numpy as np
import pandas as pd

N = 3000
rng = np.random.default_rng(2026)

ability = rng.normal(0, 1, N)          # hidden
conscient = rng.normal(0, 1, N)        # hidden

attendance = np.clip(78 + 9 * conscient + 4 * ability + rng.normal(0, 7, N), 35, 100)
assignment = np.clip(75 + 11 * conscient + 3 * ability + rng.normal(0, 9, N), 10, 100)
study_hours = np.clip(11 + 3.5 * conscient + 1.5 * ability + rng.normal(0, 3, N), 0, 40)
previous = np.clip(62 + 12 * ability + 2 * conscient + rng.normal(0, 6, N), 20, 98)
internal = np.clip(60 + 10 * ability + 3 * conscient + rng.normal(0, 6, N), 15, 98)
backlogs = np.clip(rng.poisson(np.clip(0.9 - 0.6 * ability - 0.3 * conscient, 0.05, 3)), 0, 6)
trend = np.clip(rng.normal(0, 10, N) + 3 * conscient - 2 * backlogs, -40, 40)

final = (
    20 + 0.30 * previous + 0.25 * internal + 0.12 * attendance + 0.08 * assignment
    + 0.45 * study_hours + 0.25 * trend - 2.5 * backlogs
    - 0.4 * np.clip(65 - attendance, 0, None)          # heavy absence hurts non-linearly
    + rng.normal(0, 5.5, N)                             # exam-day noise
)
final = np.clip(final, 0, 100)
risk = np.where(final >= 70, "on-track", np.where(final >= 50, "moderate-risk", "needs-attention"))

df = pd.DataFrame({
    "attendance": attendance.round(1), "previous_marks": previous.round(1), "internal_avg": internal.round(1),
    "assignment_completion": assignment.round(1), "recent_trend": trend.round(1),
    "study_hours_per_week": study_hours.round(1), "backlogs": backlogs.astype(int),
    "final_score": final.round(1), "risk_category": risk,
})
df.to_csv("data/student_performance.csv", index=False)
print(df.describe().round(1).T[["mean", "std", "min", "max"]])
print(df["risk_category"].value_counts(normalize=True).round(3))
