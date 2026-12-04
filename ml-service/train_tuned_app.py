"""Fit E3 parameters with app-compatible E2 features, without language columns."""

import json
import os
import subprocess
import sys
import time
from importlib.metadata import version
from pathlib import Path
from typing import Any

if __name__ == "__main__":
    for variable in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
        os.environ[variable] = "1"

import numpy as np
import pandas as pd
import sklearn

from config import (
    BASE_DIR,
    MODELS_DIR,
    RECALL_THRESHOLD,
    RESULTS_DIR,
    SEED,
    SPLITS_DIR,
)
from data import create_labels, load_duolingo, split_by_user
from evaluate import (
    _save_confusion_matrix,
    calculate_metrics,
    evaluate,
)
from features import FORBIDDEN_COLUMNS, build_features_v2
from tracking import save_run
from train_baseline import _overfit_comment

VERSION = "rf_tuned_app"
THRESHOLD = 0.5
LANGUAGE_COLUMNS = ("learning_language", "ui_language")
APP_COMPATIBLE_FEATURES = (
    "delta",
    "history_seen",
    "history_correct",
    "isFirstSeen",
    "log_delta",
    "historical_accuracy",
    "history_wrong",
    "delta_x_historical_accuracy",
)


def build_app_compatible_features(frame: pd.DataFrame) -> pd.DataFrame:
    """Keep E2 history features while excluding Duolingo-only language fields."""
    features = build_features_v2(frame).drop(
        columns=list(LANGUAGE_COLUMNS), errors="ignore"
    )
    if tuple(features.columns) != APP_COMPATIBLE_FEATURES:
        raise ValueError("E3b feature columns do not match the app-compatible E2 set.")
    if set(features.columns) & FORBIDDEN_COLUMNS:
        raise RuntimeError("E3b features contain a forbidden leakage column.")
    return features


def _read_e3_config() -> dict[str, Any]:
    path = RESULTS_DIR / "rf_tuned" / "config.json"
    if not path.is_file():
        raise FileNotFoundError(f"Missing E3 config: {path}")
    config = json.loads(path.read_text(encoding="utf-8"))
    if (
        config.get("version") != "rf_tuned"
        or config.get("source") != "duolingo"
        or config.get("mock") is not False
        or config.get("feature_version") != "E2"
    ):
        raise ValueError("E3 config is not the expected real Duolingo E2 run.")
    return config


def _validate_new_output_paths() -> None:
    result_dir = RESULTS_DIR / VERSION
    model_path = MODELS_DIR / VERSION / "model.joblib"
    if result_dir.exists() or model_path.exists():
        raise FileExistsError(
            f"Refusing to overwrite existing E3b artifacts: {result_dir} or {model_path}"
        )

    experiments_path = RESULTS_DIR / "experiments.csv"
    if experiments_path.is_file():
        experiments = pd.read_csv(experiments_path)
        if "version" in experiments and experiments["version"].eq(VERSION).any():
            raise FileExistsError(f"An E3b experiment is already tracked in {experiments_path}")


def _validate_e3_dataset(
    frame: pd.DataFrame,
    snapshot: Path,
    split_metadata: dict[str, Any],
    e3_config: dict[str, Any],
) -> None:
    if len(frame) != e3_config.get("rows"):
        raise ValueError("E3b sample row count does not match E3.")
    if Path(str(snapshot)).resolve() != Path(str(e3_config["snapshot"])).resolve():
        raise ValueError("E3b snapshot does not match E3.")
    if frame["user_id"].nunique() != e3_config.get("users"):
        raise ValueError("E3b sample users do not match E3.")
    train_users = set(split_metadata["train_user_ids"])
    train_rows = int(frame["user_id"].astype(str).isin(train_users).sum())
    test_rows = len(frame) - train_rows
    if (
        len(split_metadata["train_user_ids"]) != e3_config.get("train_users")
        or len(split_metadata["test_user_ids"]) != e3_config.get("test_users")
        or train_rows != e3_config.get("train_rows")
        or test_rows != e3_config.get("test_rows")
    ):
        raise ValueError("E3b split does not match E3.")


def _e3_parameters(e3_config: dict[str, Any]) -> dict[str, Any]:
    tuning = e3_config.get("tuning", {})
    best = tuning.get("grid_search", {}).get("best_params")
    recorded = tuning.get("final_model_parameters")
    if not isinstance(best, dict) or not isinstance(recorded, dict):
        raise ValueError("E3 config is missing its selected final parameters.")
    best_params = {
        key.removeprefix("classifier__"): value for key, value in best.items()
    }
    for key, value in best_params.items():
        if recorded.get(key) != value:
            raise ValueError(f"E3 final parameter {key} does not match grid-search best.")
    if recorded.get("random_state") != SEED or recorded.get("n_estimators") != 100:
        raise ValueError("E3 fixed Random Forest parameters do not match.")
    return {
        **best_params,
        "random_state": SEED,
        "n_estimators": 100,
        "n_jobs": 1,
    }


def train() -> Path:
    """Train once with E3's saved parameters and the frozen E1 user split."""
    _validate_new_output_paths()
    e3_config = _read_e3_config()
    parameters = _e3_parameters(e3_config)

    frame = load_duolingo()
    snapshot = Path(frame.attrs["snapshot"])
    frame = create_labels(frame, source="duolingo")
    train_frame, test_frame, split_metadata = split_by_user(
        frame,
        source="duolingo",
        splits_dir=SPLITS_DIR,
    )
    _validate_e3_dataset(frame, snapshot, split_metadata, e3_config)

    X_train = build_app_compatible_features(train_frame)
    X_test = build_app_compatible_features(test_frame)
    y_train = train_frame["label"].astype("int8")
    y_test = test_frame["label"].astype("int8")
    if y_train.nunique() < 2:
        raise ValueError("E3b training data contains only one class.")

    from train_baseline import _create_estimator

    model = _create_estimator(X_train)
    model.set_params(
        **{f"classifier__{key}": value for key, value in parameters.items()}
    )
    started = time.perf_counter()
    model.fit(X_train, y_train)
    training_seconds = time.perf_counter() - started

    figures_dir = RESULTS_DIR / VERSION / "figures"
    metrics = evaluate(
        model,
        X_train,
        y_train,
        X_test,
        y_test,
        name="duolingo",
        figures_dir=figures_dir,
    )
    train_probabilities = model.predict_proba(X_train)[
        :, list(model.classes_).index(1)
    ]
    test_probabilities = model.predict_proba(X_test)[
        :, list(model.classes_).index(1)
    ]
    train_predictions = (train_probabilities >= THRESHOLD).astype("int8")
    test_predictions = (test_probabilities >= THRESHOLD).astype("int8")
    metrics["train"] = calculate_metrics(
        y_train.to_numpy(dtype="int8"), train_predictions, train_probabilities
    )
    metrics["test"] = calculate_metrics(
        y_test.to_numpy(dtype="int8"), test_predictions, test_probabilities
    )
    _save_confusion_matrix(
        y_train.to_numpy(dtype="int8"),
        train_predictions,
        "train",
        "duolingo",
        figures_dir,
    )
    _save_confusion_matrix(
        y_test.to_numpy(dtype="int8"),
        test_predictions,
        "test",
        "duolingo",
        figures_dir,
    )
    metrics["training_seconds"] = training_seconds
    metrics["threshold"] = THRESHOLD
    metrics["threshold_rule"] = "positive if y_proba >= 0.5"
    metrics["class_balance_note"] = (
        "Mất cân bằng lớp đáng chú ý: lớp thiểu số dưới 20%."
        if min(y_train.mean(), 1 - y_train.mean()) < 0.2
        else "Không có lớp nào dưới 20% trong train."
    )
    metrics["overfit_note"] = _overfit_comment(metrics["train"], metrics["test"])
    metrics["mock"] = False

    e3_run_dir = RESULTS_DIR / "rf_tuned" / "runs" / str(e3_config["run_id"])
    e3_predictions_path = e3_run_dir / "predictions_test.csv"
    if not e3_predictions_path.is_file():
        raise FileNotFoundError(f"Missing frozen E3 test predictions: {e3_predictions_path}")
    e3_predictions = pd.read_csv(
        e3_predictions_path, dtype={"user_id": "string", "source": "string"}
    )
    if (
        not e3_predictions["user_id"].equals(
            pd.Series(test_frame["user_id"].astype(str).to_numpy(), dtype="string")
        )
        or not np.array_equal(e3_predictions["y_true"].to_numpy(), y_test.to_numpy())
    ):
        raise ValueError("E3b test row order or labels do not match saved E3 predictions.")

    git_result = subprocess.run(
        ["git", "rev-parse", "HEAD"],
        cwd=BASE_DIR.parent,
        capture_output=True,
        check=False,
        text=True,
    )
    config = {
        "version": VERSION,
        "source": "duolingo",
        "mock": False,
        "app_compatible": True,
        "feature_version": "E2 without language features",
        "seed": SEED,
        "recall_threshold": RECALL_THRESHOLD,
        "prediction_threshold": THRESHOLD,
        "prediction_threshold_rule": "positive if y_proba >= 0.5",
        "sample_size": len(frame),
        "rows": len(frame),
        "users": int(frame["user_id"].nunique()),
        "train_rows": len(train_frame),
        "test_rows": len(test_frame),
        "train_users": len(split_metadata["train_user_ids"]),
        "test_users": len(split_metadata["test_user_ids"]),
        "snapshot": str(snapshot),
        "split_file": "splits/duolingo.json",
        "e3_run_id": e3_config["run_id"],
        "model_parameters": parameters,
        "training_seconds": training_seconds,
        "git_commit": git_result.stdout.strip() if git_result.returncode == 0 else None,
        "library_versions": {
            "python": sys.version.split()[0],
            "numpy": version("numpy"),
            "pandas": version("pandas"),
            "scikit-learn": sklearn.__version__,
            "matplotlib": version("matplotlib"),
            "pyarrow": version("pyarrow"),
        },
    }
    feature_spec = {
        "feature_version": "E2 without language features",
        "features": list(X_train.columns),
        "categorical_features": [],
        "numeric_missing_value": 0,
        "forbidden_features": sorted(FORBIDDEN_COLUMNS),
    }
    predictions = pd.DataFrame(
        {
            "user_id": test_frame["user_id"].astype(str).to_numpy(),
            "source": test_frame["source"].astype(str).to_numpy(),
            "y_true": y_test.to_numpy(dtype="int8"),
            "y_proba": test_probabilities,
            "y_pred": test_predictions,
        }
    )
    importance = pd.DataFrame(metrics["feature_importance"])
    run_dir = save_run(
        version=VERSION,
        model_version=VERSION,
        source="duolingo",
        result=metrics,
        config=config,
        features=feature_spec,
        feature_importance=importance,
        predictions=predictions,
        model=model,
        figures_dir=figures_dir,
        results_dir=RESULTS_DIR,
        models_dir=MODELS_DIR,
    )
    print(f"E3 parameters: {json.dumps(parameters, ensure_ascii=False)}")
    print(f"Threshold >= {THRESHOLD}; test metrics: {metrics['test']}")
    print(f"Training seconds: {training_seconds:.2f}")
    print(f"Artifacts: {run_dir}")
    return run_dir


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    train()
