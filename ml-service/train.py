"""
Train + evaluate the student-performance models and save everything the service and the documentation need.

  risk classifier : predicts on-track / moderate-risk / needs-attention
  score regressor : predicts the final score (0-100)

Each is compared against simple baselines with 5-fold cross-validation; the best is refit and evaluated on a held-out 20 %.
Outputs: models/*.joblib, models/metrics.json, figures/*.png
"""
import json
import joblib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold, KFold
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier, GradientBoostingRegressor
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix, mean_absolute_error, r2_score, classification_report
from sklearn.inspection import permutation_importance

FEATURES = ["attendance", "previous_marks", "internal_avg", "assignment_completion", "recent_trend", "study_hours_per_week", "backlogs"]
CLASSES = ["on-track", "moderate-risk", "needs-attention"]
SEED = 2026

df = pd.read_csv("data/student_performance.csv")
X, y_cls, y_reg = df[FEATURES], df["risk_category"], df["final_score"]
X_tr, X_te, yc_tr, yc_te, yr_tr, yr_te = train_test_split(X, y_cls, y_reg, test_size=0.2, random_state=SEED, stratify=y_cls)

def rule_baseline(frame):
    """The simple weighted formula a teacher might use (what the app used before ML)."""
    s = frame["attendance"] * .25 + frame["previous_marks"] * .25 + frame["internal_avg"] * .25 + frame["assignment_completion"] * .15 + (50 + frame["recent_trend"] / 2) * .10
    return np.where(s >= 75, "on-track", np.where(s >= 55, "moderate-risk", "needs-attention"))

cv_c = StratifiedKFold(5, shuffle=True, random_state=SEED)
cv_r = KFold(5, shuffle=True, random_state=SEED)
cands_c = {
    "logistic_regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)),
    "random_forest": RandomForestClassifier(n_estimators=300, max_depth=10, random_state=SEED, class_weight="balanced"),
    "gradient_boosting": GradientBoostingClassifier(random_state=SEED),
}
cands_r = {"ridge": make_pipeline(StandardScaler(), Ridge(alpha=1.0)), "gradient_boosting": GradientBoostingRegressor(random_state=SEED)}

report = {"dataset": {"rows": int(len(df)), "features": FEATURES, "synthetic": True, "seed": SEED, "class_share": y_cls.value_counts(normalize=True).round(3).to_dict()}}

cv_scores = {n: float(cross_val_score(m, X_tr, yc_tr, cv=cv_c, scoring="f1_macro").mean()) for n, m in cands_c.items()}
best_c = max(cv_scores, key=cv_scores.get)
clf = cands_c[best_c].fit(X_tr, yc_tr)
pred = clf.predict(X_te)
base = rule_baseline(X_te)
report["classifier"] = {
    "cv_macro_f1": {k: round(v, 4) for k, v in cv_scores.items()}, "selected": best_c,
    "test_accuracy": round(float(accuracy_score(yc_te, pred)), 4), "test_macro_f1": round(float(f1_score(yc_te, pred, average="macro")), 4),
    "baseline_rule_accuracy": round(float(accuracy_score(yc_te, base)), 4), "baseline_rule_macro_f1": round(float(f1_score(yc_te, base, average="macro")), 4),
    "classes": CLASSES, "confusion_matrix": confusion_matrix(yc_te, pred, labels=CLASSES).tolist(),
    "per_class": {k: {m: round(v[m], 3) for m in ("precision", "recall", "f1-score")} for k, v in classification_report(yc_te, pred, output_dict=True).items() if k in CLASSES},
}

cv_r_scores = {n: float(cross_val_score(m, X_tr, yr_tr, cv=cv_r, scoring="neg_mean_absolute_error").mean() * -1) for n, m in cands_r.items()}
best_r = min(cv_r_scores, key=cv_r_scores.get)
reg = cands_r[best_r].fit(X_tr, yr_tr)
pr = reg.predict(X_te)
mean_baseline = np.full(len(yr_te), yr_tr.mean())
report["regressor"] = {
    "cv_mae": {k: round(v, 3) for k, v in cv_r_scores.items()}, "selected": best_r,
    "test_mae": round(float(mean_absolute_error(yr_te, pr)), 3), "test_r2": round(float(r2_score(yr_te, pr)), 4),
    "baseline_mean_mae": round(float(mean_absolute_error(yr_te, mean_baseline)), 3),
}

imp = permutation_importance(reg, X_te, yr_te, n_repeats=10, random_state=SEED, scoring="neg_mean_absolute_error")
importance = dict(sorted(zip(FEATURES, imp.importances_mean.round(3).tolist()), key=lambda kv: -kv[1]))
report["feature_importance_mae_increase"] = importance
report["medians"] = {f: float(X_tr[f].median()) for f in FEATURES}

joblib.dump(clf, "models/risk_classifier.joblib")
joblib.dump(reg, "models/score_regressor.joblib")
json.dump(report, open("models/metrics.json", "w"), indent=2)

# ---- figures used by the documentation
plt.rcParams.update({"font.size": 10, "axes.spines.top": False, "axes.spines.right": False})
cm = np.array(report["classifier"]["confusion_matrix"])
fig, ax = plt.subplots(figsize=(4.6, 3.8))
ax.imshow(cm, cmap="Blues")
ax.set_xticks(range(3), ["on-track", "moderate", "needs\nattention"]); ax.set_yticks(range(3), ["on-track", "moderate", "needs\nattention"])
for i in range(3):
    for j in range(3):
        ax.text(j, i, cm[i, j], ha="center", va="center", color="white" if cm[i, j] > cm.max() / 2 else "black", fontweight="bold")
ax.set_xlabel("Predicted"); ax.set_ylabel("Actual"); ax.set_title(f"Risk classifier ({best_c})\naccuracy {report['classifier']['test_accuracy']:.1%} on held-out 20 %")
fig.tight_layout(); fig.savefig("figures/confusion_matrix.png", dpi=170); plt.close(fig)

fig, ax = plt.subplots(figsize=(5.2, 3.6))
names = list(importance)[::-1]
ax.barh(names, [importance[n] for n in names], color="#0e7c77")
ax.set_xlabel("Increase in MAE when the feature is shuffled"); ax.set_title("What drives the predicted final score")
fig.tight_layout(); fig.savefig("figures/feature_importance.png", dpi=170); plt.close(fig)

fig, ax = plt.subplots(figsize=(4.6, 3.8))
ax.scatter(yr_te, pr, s=6, alpha=.45, color="#0e7c77"); ax.plot([0, 100], [0, 100], "k--", lw=1)
ax.set_xlabel("Actual final score"); ax.set_ylabel("Predicted final score"); ax.set_title(f"Score regressor ({best_r})\nMAE {report['regressor']['test_mae']} pts, R² {report['regressor']['test_r2']}")
fig.tight_layout(); fig.savefig("figures/score_scatter.png", dpi=170); plt.close(fig)
print(json.dumps({k: report[k] for k in ("classifier", "regressor")}, indent=2)[:2500])
