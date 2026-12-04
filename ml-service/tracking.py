"""Lưu artifacts và nhật ký thí nghiệm mà không xóa các lần chạy trước."""

import csv
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import pandas as pd


def _write_json(path: Path, value: Any) -> None:
    path.write_text(
        json.dumps(value, indent=2, ensure_ascii=False, default=str) + "\n",
        encoding="utf-8",
    )


def save_run(
    version: str,
    model_version: str,
    source: str,
    result: dict[str, Any],
    config: dict[str, Any],
    features: dict[str, Any],
    feature_importance: pd.DataFrame,
    predictions: pd.DataFrame,
    model: Any,
    figures_dir: Path,
    results_dir: Path,
    models_dir: Path,
) -> Path:
    """Lưu lần chạy có định danh riêng và cập nhật bản mới nhất."""
    started_at = datetime.now(timezone.utc)
    run_id = f"{started_at.strftime('%Y%m%dT%H%M%S%fZ')}_{source}"
    version_dir = results_dir / version
    run_dir = version_dir / "runs" / run_id
    run_figures = run_dir / "figures"
    latest_figures = version_dir / "figures"
    run_figures.mkdir(parents=True, exist_ok=False)
    latest_figures.mkdir(parents=True, exist_ok=True)

    metrics = dict(result)
    metrics["run_id"] = run_id
    config = {**config, "run_id": run_id, "started_at": started_at.isoformat()}

    for figure in figures_dir.glob("*.png"):
        run_target = run_figures / figure.name
        if figure.resolve() != run_target.resolve():
            shutil.copy2(figure, run_target)
        latest_target = latest_figures / figure.name
        if figure.resolve() != latest_target.resolve():
            shutil.copy2(figure, latest_target)

    for directory in (run_dir, version_dir):
        _write_json(directory / "metrics.json", metrics)
        _write_json(directory / "config.json", config)
        _write_json(directory / "features.json", features)
        feature_importance.to_csv(
            directory / "feature_importance.csv", index=False
        )
        predictions.to_csv(directory / "predictions_test.csv", index=False)

    model_dir = models_dir / model_version
    model_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, model_dir / "model.joblib")

    experiments_path = results_dir / "experiments.csv"
    experiments_path.parent.mkdir(parents=True, exist_ok=True)
    experiment_row = {
        "run_id": run_id,
        "started_at": started_at.isoformat(),
        "version": version,
        "source": source,
        "mock": config.get("mock", False),
        "rows": config.get("rows"),
        "users": config.get("users"),
        "training_seconds": config.get("training_seconds"),
        "test_accuracy": metrics.get("test", {}).get("accuracy"),
        "test_f1": metrics.get("test", {}).get("f1"),
        "test_roc_auc": metrics.get("test", {}).get("roc_auc"),
    }
    columns = list(experiment_row)
    write_header = not experiments_path.exists()
    with experiments_path.open("a", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=columns)
        if write_header:
            writer.writeheader()
        writer.writerow(experiment_row)

    return run_dir
