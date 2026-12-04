"""Huấn luyện RF E2 trên cùng mẫu và split Duolingo của E1."""

import json
import subprocess
import sys
import time
from importlib.metadata import version
from pathlib import Path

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
from evaluate import evaluate
from features import FORBIDDEN_COLUMNS, build_features_v2, categorical_feature_names
from tracking import save_run
from train_baseline import (
    _create_estimator,
    _overfit_comment,
    _print_label_summary,
)

VERSION = "rf_feature_engineering"


def _read_e1_baseline(snapshot: Path, rows: int) -> tuple[dict, dict]:
    """Đọc metric/config E1 để xác nhận dữ liệu và tạo bảng so sánh."""
    baseline_dir = RESULTS_DIR / "baseline"
    config_path = baseline_dir / "config.json"
    metrics_path = baseline_dir / "metrics.json"
    if not config_path.is_file() or not metrics_path.is_file():
        raise FileNotFoundError(
            "Thiếu artifacts E1 tại results/baseline; E2 sẽ không tự huấn luyện lại E1."
        )
    baseline_config = json.loads(config_path.read_text(encoding="utf-8"))
    baseline_metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    if baseline_config.get("source") != "duolingo" or baseline_config.get("mock"):
        raise ValueError("Artifacts baseline gần nhất không phải Duolingo thật.")
    if baseline_config.get("rows") != rows:
        raise ValueError("Cỡ mẫu E1 khác dữ liệu E2; dừng để tránh so sánh sai.")
    baseline_snapshot = Path(baseline_config["snapshot"]).resolve()
    if baseline_snapshot != snapshot.resolve():
        raise ValueError("Snapshot Duolingo E1 không khớp snapshot hiện tại.")
    if baseline_config.get("seed") != SEED:
        raise ValueError("Seed E1 khác cấu hình hiện tại; không đổi split/mẫu.")
    if baseline_config.get("recall_threshold") != RECALL_THRESHOLD:
        raise ValueError("Ngưỡng nhãn E1 khác; không tự thay đổi cấu hình nhãn.")
    return baseline_config, baseline_metrics


def _print_comparison(baseline: dict, e2: dict) -> None:
    """In metric E1/E2 cạnh nhau; metric mở rộng của E1 chưa được lưu."""
    headers = ("Metric", "E1 train", "E2 train", "E1 test", "E2 test")
    print("\n" + " | ".join(headers))
    print(" | ".join(["---"] * len(headers)))
    for metric in ("accuracy", "precision", "recall", "f1", "roc_auc"):
        values = (
            metric,
            f"{baseline['train'][metric]:.4f}",
            f"{e2['train'][metric]:.4f}",
            f"{baseline['test'][metric]:.4f}",
            f"{e2['test'][metric]:.4f}",
        )
        print(" | ".join(values))
    extended_rows = (
        (
            "PR-AUC",
            "chưa lưu E1",
            f"{e2['train']['pr_auc']:.4f}",
            "chưa lưu E1",
            f"{e2['test']['pr_auc']:.4f}",
        ),
        (
            "F1 lớp âm",
            "chưa lưu E1",
            f"{e2['train']['f1_negative']:.4f}",
            "chưa lưu E1",
            f"{e2['test']['f1_negative']:.4f}",
        ),
    )
    for row in extended_rows:
        print(" | ".join(row))


def train() -> Path:
    """Chạy E2, dùng nguyên split và nhãn đã chốt cho E1."""
    frame = load_duolingo()
    snapshot = Path(frame.attrs["snapshot"])
    baseline_config, baseline_result = _read_e1_baseline(snapshot, len(frame))
    frame = create_labels(frame, source="duolingo")
    _print_label_summary(frame)

    train_frame, test_frame, split_metadata = split_by_user(
        frame,
        source="duolingo",
        splits_dir=SPLITS_DIR,
    )
    if len(split_metadata["train_user_ids"]) != baseline_config["train_users"]:
        raise ValueError("Số user train khác E1.")
    if len(split_metadata["test_user_ids"]) != baseline_config["test_users"]:
        raise ValueError("Số user test khác E1.")

    X_train = build_features_v2(train_frame)
    X_test = build_features_v2(test_frame)
    y_train = train_frame["label"].astype("int8")
    y_test = test_frame["label"].astype("int8")
    model = _create_estimator(X_train)

    started = time.perf_counter()
    classifier = model.named_steps["classifier"]
    configured_n_jobs = classifier.n_jobs
    try:
        # Giới hạn worker lúc fit để tránh nhân bản bộ dữ liệu trên máy ít RAM.
        classifier.n_jobs = 1
        model.fit(X_train, y_train)
    finally:
        classifier.n_jobs = configured_n_jobs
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
    parameters = {"random_state": SEED, "n_jobs": -1}
    config = {
        "version": VERSION,
        "source": "duolingo",
        "mock": False,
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
        "e1_run_id": baseline_config.get("run_id"),
        "model_parameters": parameters,
        "fit_execution": {
            "fit_n_jobs": 1,
            "saved_model_n_jobs": parameters["n_jobs"],
            "reason": (
                "Giới hạn worker khi fit do bộ nhớ khả dụng thấp; không đổi "
                "các siêu tham số RF, nhãn, mẫu hay split E1."
            ),
        },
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
        "feature_version": "v2",
        "features": list(X_train.columns),
        "categorical_features": categorical_feature_names(X_train),
        "numeric_missing_value": 0,
        "derived_features": {
            "log_delta": "log1p(delta); delta bị thiếu đã được E1 thay bằng 0.",
            "historical_accuracy": (
                "history_correct / history_seen; bằng 0 nếu history_seen = 0."
            ),
            "history_wrong": "history_seen - history_correct.",
            "delta_x_historical_accuracy": (
                "delta nhân historical_accuracy."
            ),
        },
        "all_derived_fields_use_pre_response_history": True,
        "forbidden_features": {
            feature: (
                "Nhãn, outcome hoặc tín hiệu không có trước lượt dự đoán; "
                "không được dùng làm đặc trưng."
            )
            for feature in sorted(FORBIDDEN_COLUMNS)
        },
    }
    prediction_probabilities = model.predict_proba(X_test)[
        :, list(model.classes_).index(1)
    ]
    predictions = pd.DataFrame(
        {
            "user_id": test_frame["user_id"].astype(str).to_numpy(),
            "source": test_frame["source"].astype(str).to_numpy(),
            "y_true": y_test.to_numpy(dtype="int8"),
            "y_proba": prediction_probabilities,
            "y_pred": model.predict(X_test).astype("int8"),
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

    _print_comparison(baseline_result, metrics)
    print(f"\nE2 overfit: {metrics['overfit_note']}")
    print(f"E2 training time: {training_seconds:.2f} seconds")
    print(f"E2 artifacts: {run_dir}")
    return run_dir


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    train()
