"""Chọn feature set bằng CV, rồi tune RF trên dữ liệu train của E1."""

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
from sklearn.base import clone
from sklearn.model_selection import (
    GridSearchCV,
    GroupKFold,
    RandomizedSearchCV,
    cross_val_score,
)

from config import (
    BASE_DIR,
    MODELS_DIR,
    RECALL_THRESHOLD,
    RESULTS_DIR,
    SEED,
    SPLITS_DIR,
)
from data import create_labels, load_duolingo, split_by_user
from evaluate import evaluate
from features import (
    FORBIDDEN_COLUMNS,
    build_features,
    build_features_v2,
    categorical_feature_names,
)
from tracking import save_run
from train_baseline import _create_estimator, _overfit_comment
from train_feature_engineering import _read_e1_baseline

VERSION = "rf_tuned"
SEARCH_SAMPLE_SIZE = 10_000
CV_FOLDS = 3
RANDOM_SEARCH_ITERATIONS = 8
SEARCH_SCORING = "average_precision"

PARAM_DISTRIBUTIONS = {
    "classifier__max_depth": [None, 10, 20, 30, 40],
    "classifier__min_samples_leaf": [1, 2, 4, 8],
    "classifier__max_features": ["sqrt", "log2", 0.5],
    "classifier__class_weight": [None, "balanced", "balanced_subsample"],
}


def select_feature_version(cv_scores: dict[str, float]) -> str:
    """Chọn phiên bản chỉ theo train-CV; hòa thì chọn E1 gọn hơn."""
    if set(cv_scores) != {"E1", "E2"}:
        raise ValueError("Cần đúng hai CV score: E1 và E2.")
    if not all(np.isfinite(score) for score in cv_scores.values()):
        raise ValueError("CV score phải là số hữu hạn.")
    return "E2" if cv_scores["E2"] > cv_scores["E1"] else "E1"


def build_refined_grid(best_params: dict[str, Any]) -> list[dict[str, list[Any]]]:
    """Tạo lưới nhỏ quanh nghiệm randomized, thay từng tham số một."""
    required = set(PARAM_DISTRIBUTIONS)
    if set(best_params) != required:
        raise ValueError("Best params không khớp không gian tìm kiếm E3.")

    alternatives: dict[str, Any] = {}
    best_depth = best_params["classifier__max_depth"]
    if best_depth is None:
        alternatives["classifier__max_depth"] = 20
    elif best_depth <= 10:
        alternatives["classifier__max_depth"] = best_depth + 10
    else:
        alternatives["classifier__max_depth"] = max(5, best_depth - 10)

    best_leaf = best_params["classifier__min_samples_leaf"]
    alternatives["classifier__min_samples_leaf"] = (
        best_leaf * 2 if best_leaf < 8 else max(1, best_leaf // 2)
    )

    feature_values = PARAM_DISTRIBUTIONS["classifier__max_features"]
    alternatives["classifier__max_features"] = next(
        value
        for value in feature_values
        if value != best_params["classifier__max_features"]
    )
    weight_values = PARAM_DISTRIBUTIONS["classifier__class_weight"]
    alternatives["classifier__class_weight"] = next(
        value
        for value in weight_values
        if value != best_params["classifier__class_weight"]
    )

    candidates = [best_params]
    for parameter, value in alternatives.items():
        candidate = {**best_params, parameter: value}
        if candidate not in candidates:
            candidates.append(candidate)
    return [
        {parameter: [value] for parameter, value in candidate.items()}
        for candidate in candidates
    ]


def _read_e2_artifacts(
    snapshot: Path,
    rows: int,
    e1_config: dict[str, Any],
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Xác nhận E2 dùng đúng dữ liệu và lấy metric chỉ để audit."""
    config_path = RESULTS_DIR / "rf_feature_engineering" / "config.json"
    metrics_path = RESULTS_DIR / "rf_feature_engineering" / "metrics.json"
    if not config_path.is_file() or not metrics_path.is_file():
        raise FileNotFoundError(
            "Thiếu artifacts E2; E3 cần so sánh E1/E2 bằng CV trước khi chọn feature."
        )
    config = json.loads(config_path.read_text(encoding="utf-8"))
    metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    if (
        config.get("source") != "duolingo"
        or config.get("mock")
        or config.get("rows") != rows
        or config.get("snapshot") != str(snapshot)
        or config.get("seed") != SEED
        or config.get("recall_threshold") != RECALL_THRESHOLD
    ):
        raise ValueError("Artifacts E2 không khớp mẫu/nhãn E1 hiện tại.")
    if config.get("e1_run_id") != e1_config.get("run_id"):
        raise ValueError("Artifacts E2 không tham chiếu đúng lần chạy E1.")
    return config, metrics


def _fold_indices(groups: pd.Series) -> list[tuple[np.ndarray, np.ndarray]]:
    """Tạo folds sao cho một user không thể xuất hiện ở cả train và validation."""
    unique_groups = groups.nunique()
    if unique_groups < CV_FOLDS:
        raise ValueError(f"GroupKFold cần ít nhất {CV_FOLDS} user trong search sample.")
    splitter = GroupKFold(n_splits=CV_FOLDS)
    dummy_X = np.zeros((len(groups), 1))
    folds = list(splitter.split(dummy_X, groups=groups.to_numpy()))
    for train_indices, validation_indices in folds:
        train_groups = set(groups.iloc[train_indices])
        validation_groups = set(groups.iloc[validation_indices])
        if train_groups & validation_groups:
            raise RuntimeError("GroupKFold tạo user giao nhau.")
    return folds


def _cross_validate_feature_versions(
    search_frame: pd.DataFrame,
    y_search: pd.Series,
    groups: pd.Series,
    folds: list[tuple[np.ndarray, np.ndarray]],
) -> tuple[dict[str, dict[str, Any]], str]:
    """So sánh E1/E2 trên đúng các fold và search rows."""
    scores_by_version: dict[str, dict[str, Any]] = {}
    for name, builder in (
        ("E1", build_features),
        ("E2", build_features_v2),
    ):
        features = builder(search_frame)
        estimator = _create_estimator(features)
        estimator.set_params(classifier__n_jobs=1)
        scores = cross_val_score(
            estimator,
            features,
            y_search,
            cv=folds,
            scoring=SEARCH_SCORING,
            n_jobs=1,
            error_score="raise",
        )
        scores_by_version[name] = {
            "fold_scores": scores.tolist(),
            "mean_average_precision": float(scores.mean()),
        }

    selected = select_feature_version(
        {
            name: result["mean_average_precision"]
            for name, result in scores_by_version.items()
        }
    )
    return scores_by_version, selected


def _run_search(
    features: pd.DataFrame,
    labels: pd.Series,
    folds: list[tuple[np.ndarray, np.ndarray]],
) -> tuple[Any, dict[str, Any]]:
    """Chạy RandomizedSearchCV rồi GridSearchCV chỉ trên train folds."""
    estimator = _create_estimator(features)
    estimator.set_params(classifier__n_jobs=1)

    randomized = RandomizedSearchCV(
        estimator=estimator,
        param_distributions=PARAM_DISTRIBUTIONS,
        n_iter=RANDOM_SEARCH_ITERATIONS,
        scoring=SEARCH_SCORING,
        cv=folds,
        random_state=SEED,
        n_jobs=1,
        refit=True,
        return_train_score=False,
        error_score="raise",
    )
    started = time.perf_counter()
    randomized.fit(features, labels)
    randomized_seconds = time.perf_counter() - started

    refined_grid = build_refined_grid(randomized.best_params_)
    grid_search = GridSearchCV(
        estimator=randomized.best_estimator_,
        param_grid=refined_grid,
        scoring=SEARCH_SCORING,
        cv=folds,
        n_jobs=1,
        refit=True,
        return_train_score=False,
        error_score="raise",
    )
    started = time.perf_counter()
    grid_search.fit(features, labels)
    grid_seconds = time.perf_counter() - started
    details = {
        "scoring": SEARCH_SCORING,
        "cv": f"GroupKFold(n_splits={len(folds)})",
        "randomized_search": {
            "parameter_distributions": PARAM_DISTRIBUTIONS,
            "n_iter": RANDOM_SEARCH_ITERATIONS,
            "best_params": randomized.best_params_,
            "best_score": float(randomized.best_score_),
            "search_seconds": randomized_seconds,
        },
        "grid_search": {
            "parameter_grid": refined_grid,
            "best_params": grid_search.best_params_,
            "best_score": float(grid_search.best_score_),
            "search_seconds": grid_seconds,
        },
        "total_search_seconds": randomized_seconds + grid_seconds,
        "search_jobs": 1,
        "estimator_fit_jobs": 1,
    }
    return grid_search.best_estimator_, details


def train() -> Path:
    """Chọn đặc trưng theo CV, tune rồi chỉ cuối cùng chạm vào test."""
    frame = load_duolingo()
    snapshot = Path(frame.attrs["snapshot"])
    e1_config, _ = _read_e1_baseline(snapshot, len(frame))
    e2_config, _ = _read_e2_artifacts(snapshot, len(frame), e1_config)
    frame = create_labels(frame, source="duolingo")
    train_frame, test_frame, split_metadata = split_by_user(
        frame,
        source="duolingo",
        splits_dir=SPLITS_DIR,
    )
    if (
        len(split_metadata["train_user_ids"]) != e1_config["train_users"]
        or len(split_metadata["test_user_ids"]) != e1_config["test_users"]
        or len(train_frame) != e1_config["train_rows"]
        or len(test_frame) != e1_config["test_rows"]
    ):
        raise ValueError("E3 không dùng chính xác split train/test của E1.")

    search_frame = train_frame.sample(
        n=min(SEARCH_SAMPLE_SIZE, len(train_frame)),
        random_state=SEED,
    ).copy()
    y_search = search_frame["label"].astype("int8")
    groups = search_frame["user_id"].astype(str)
    folds = _fold_indices(groups)

    feature_cv_started = time.perf_counter()
    feature_cv, selected_version = _cross_validate_feature_versions(
        search_frame, y_search, groups, folds
    )
    feature_cv_seconds = time.perf_counter() - feature_cv_started
    feature_builder = build_features_v2 if selected_version == "E2" else build_features
    search_features = feature_builder(search_frame)
    best_estimator, tuning_details = _run_search(
        search_features,
        y_search,
        folds,
    )

    # Từ đây mới tạo test features; test không tham gia chọn feature hay params.
    X_train = feature_builder(train_frame)
    X_test = feature_builder(test_frame)
    y_train = train_frame["label"].astype("int8")
    y_test = test_frame["label"].astype("int8")
    final_model = clone(best_estimator)
    classifier = final_model.named_steps["classifier"]
    started = time.perf_counter()
    try:
        classifier.set_params(n_jobs=1)
        final_model.fit(X_train, y_train)
    finally:
        classifier.set_params(n_jobs=-1)
    training_seconds = time.perf_counter() - started

    figures_dir = RESULTS_DIR / VERSION / "figures"
    metrics = evaluate(
        final_model,
        X_train,
        y_train,
        X_test,
        y_test,
        name="duolingo",
        figures_dir=figures_dir,
    )
    metrics["training_seconds"] = training_seconds
    metrics["class_balance_note"] = (
        "Mất cân bằng lớp đáng chú ý: lớp thiểu số dưới 20%."
        if min(y_train.mean(), 1 - y_train.mean()) < 0.2
        else "Không có lớp nào dưới 20% trong train."
    )
    metrics["overfit_note"] = _overfit_comment(metrics["train"], metrics["test"])
    metrics["mock"] = False

    git_result = subprocess.run(
        ["git", "rev-parse", "HEAD"],
        cwd=BASE_DIR.parent,
        capture_output=True,
        check=False,
        text=True,
    )
    tuning_details["feature_selection"] = {
        "candidate_scores": feature_cv,
        "selected_version": selected_version,
        "scoring": SEARCH_SCORING,
        "cv": f"GroupKFold(n_splits={len(folds)})",
        "search_seconds": feature_cv_seconds,
    }
    tuning_details["search_subset"] = {
        "source": "train split only",
        "method": "uniform row sample without replacement",
        "seed": SEED,
        "rows": len(search_frame),
        "train_rows_available": len(train_frame),
        "users": int(groups.nunique()),
    }
    best_params = {
        key.removeprefix("classifier__"): value
        for key, value in tuning_details["grid_search"]["best_params"].items()
    }
    tuning_details["final_model_parameters"] = {
        **best_params,
        "random_state": SEED,
        "n_estimators": 100,
        "n_jobs": -1,
    }
    tuning_details["fit_execution"] = {
        "search_jobs": 1,
        "full_train_fit_n_jobs": 1,
        "saved_model_n_jobs": -1,
        "thread_limits": {
            "OPENBLAS_NUM_THREADS": 1,
            "OMP_NUM_THREADS": 1,
            "MKL_NUM_THREADS": 1,
        },
        "reason": "Giới hạn tài nguyên để tuning không nhân bản dữ liệu qua nhiều worker.",
    }
    tuning_details["full_train_fit_seconds"] = training_seconds

    config = {
        "version": VERSION,
        "source": "duolingo",
        "mock": False,
        "feature_version": selected_version,
        "seed": SEED,
        "recall_threshold": RECALL_THRESHOLD,
        "sample_size": len(frame),
        "rows": len(frame),
        "users": int(frame["user_id"].nunique()),
        "train_rows": len(train_frame),
        "test_rows": len(test_frame),
        "train_users": len(split_metadata["train_user_ids"]),
        "test_users": len(split_metadata["test_user_ids"]),
        "snapshot": str(snapshot),
        "split_file": "splits/duolingo.json",
        "e1_run_id": e1_config.get("run_id"),
        "e2_run_id": e2_config.get("run_id"),
        "tuning": tuning_details,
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
        "feature_version": selected_version,
        "features": list(X_train.columns),
        "categorical_features": categorical_feature_names(X_train),
        "numeric_missing_value": 0,
        "selection_metric": SEARCH_SCORING,
        "selection_cv_scores": feature_cv,
        "forbidden_features": sorted(FORBIDDEN_COLUMNS),
    }
    probabilities = final_model.predict_proba(X_test)[
        :, list(final_model.classes_).index(1)
    ]
    predictions = pd.DataFrame(
        {
            "user_id": test_frame["user_id"].astype(str).to_numpy(),
            "source": test_frame["source"].astype(str).to_numpy(),
            "y_true": y_test.to_numpy(dtype="int8"),
            "y_proba": probabilities,
            "y_pred": final_model.predict(X_test).astype("int8"),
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
        model=final_model,
        figures_dir=figures_dir,
        results_dir=RESULTS_DIR,
        models_dir=MODELS_DIR,
    )

    print(f"Feature CV scores: {json.dumps(feature_cv, ensure_ascii=False)}")
    print(f"Chọn feature: {selected_version} (metric={SEARCH_SCORING})")
    print(f"Randomized best: {tuning_details['randomized_search']['best_params']}")
    print(f"Grid best: {tuning_details['grid_search']['best_params']}")
    print(f"Search seconds: {tuning_details['total_search_seconds']:.2f}")
    print(f"Full train fit seconds: {training_seconds:.2f}")
    print(f"Train metrics: {metrics['train']}")
    print(f"Test metrics: {metrics['test']}")
    print(f"Overfit: {metrics['overfit_note']}")
    print(f"Artifacts: {run_dir}")
    return run_dir


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    train()
