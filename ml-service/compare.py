"""So sánh artifacts đã lưu mà không huấn luyện lại mô hình."""

import argparse
import csv
import json
import sys
from pathlib import Path
from typing import Any

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    balanced_accuracy_score,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)

from config import RECALL_THRESHOLD, RESULTS_DIR, SEED, SPLITS_DIR

MODELS = (
    ("baseline", "Random Forest (E1)"),
    ("rf_feature_engineering", "Random Forest (E2)"),
    ("rf_tuned", "Random Forest (E3)"),
    ("logistic_regression", "Logistic Regression"),
    ("xgboost", "XGBoost"),
)
BOOTSTRAP_RESAMPLES = 200
BOOTSTRAP_SEED = 42
PREDICTION_COLUMNS = {"user_id", "source", "y_true", "y_proba", "y_pred"}


def _latest_run(results_dir: Path, version: str) -> tuple[str, Path, dict]:
    """Chọn run Duolingo thật mới nhất có đủ artifacts cần thiết."""
    runs_dir = results_dir / version / "runs"
    if not runs_dir.is_dir():
        raise FileNotFoundError(f"Không tìm thấy thư mục runs: {runs_dir}")

    candidates: list[tuple[str, str, Path, dict]] = []
    for run_dir in runs_dir.iterdir():
        if not run_dir.is_dir():
            continue
        config_path = run_dir / "config.json"
        required_files = (
            config_path,
            run_dir / "metrics.json",
            run_dir / "predictions_test.csv",
        )
        if not all(path.is_file() for path in required_files):
            continue
        config = json.loads(config_path.read_text(encoding="utf-8"))
        if config.get("source") != "duolingo" or config.get("mock") is not False:
            continue
        run_id = config.get("run_id")
        started_at = config.get("started_at")
        if run_id != run_dir.name or not isinstance(started_at, str):
            raise ValueError(f"Thông tin run không hợp lệ trong {config_path}")
        candidates.append((started_at, run_id, run_dir, config))

    if not candidates:
        raise FileNotFoundError(
            f"Không có run source=duolingo, mock=false tại {runs_dir}"
        )
    _, run_id, run_dir, config = max(candidates, key=lambda row: row[0])
    return run_id, run_dir, config


def _experiment_for_run(
    experiments: list[dict[str, str]], run_id: str, version: str
) -> dict[str, str]:
    """Lấy đúng dòng tracking theo run_id, không dùng bản ghi mới nhất mơ hồ."""
    matches = [row for row in experiments if row.get("run_id") == run_id]
    if len(matches) != 1:
        raise ValueError(
            f"Expected đúng một dòng experiments.csv cho {run_id}, nhận {len(matches)}."
        )
    experiment = matches[0]
    if experiment.get("version") != version:
        raise ValueError(f"Version của run {run_id} không khớp experiments.csv.")
    if experiment.get("source") != "duolingo" or str(
        experiment.get("mock", "")
    ).strip().lower() not in {"false", "0"}:
        raise ValueError(f"Run {run_id} trong experiments.csv không phải dữ liệu thật.")
    return experiment


def _train_positive_rate(config: dict, metrics: dict) -> float | None:
    """Lấy tỉ lệ lớp dương đã lưu trong config hoặc phân bố nhãn train."""
    value = config.get("train_positive_rate", metrics.get("train_positive_rate"))
    if value is not None:
        rate = float(value)
        if not np.isfinite(rate) or not 0 <= rate <= 1:
            raise ValueError("train_positive_rate phải nằm trong [0, 1].")
        return rate

    distribution = metrics.get("train", {}).get("class_distribution")
    if not isinstance(distribution, dict):
        return None
    positive = distribution.get("1", distribution.get(1))
    negative = distribution.get("0", distribution.get(0))
    if positive is None or negative is None:
        return None
    positive_count = int(positive)
    total = positive_count + int(negative)
    if total < 1:
        raise ValueError("Phân bố nhãn train rỗng.")
    return positive_count / total


def _train_positive_rate_from_frozen_data(
    expected_snapshot: str, expected_rows: int
) -> float:
    """Tính nhãn train từ mẫu cố định và split đã lưu; không fit model."""
    from data import create_labels, load_duolingo

    split_path = SPLITS_DIR / "duolingo.json"
    if not split_path.is_file():
        raise FileNotFoundError(f"Thiếu split đã đóng băng: {split_path}")
    split = json.loads(split_path.read_text(encoding="utf-8"))
    sampled_frame = load_duolingo()
    if len(sampled_frame) != expected_rows:
        raise ValueError("Số dòng mẫu hiện tại không khớp artifacts đã chọn.")
    if Path(sampled_frame.attrs["snapshot"]).resolve() != Path(
        expected_snapshot
    ).resolve():
        raise ValueError("Snapshot mẫu hiện tại không khớp artifacts đã chọn.")
    if split.get("source") != "duolingo" or split.get("seed") != SEED:
        raise ValueError("File split không phải split Duolingo đã đóng băng.")
    frame = create_labels(
        sampled_frame, "duolingo", threshold=RECALL_THRESHOLD
    )
    users = set(frame["user_id"].astype(str))
    train_users = set(split["train_user_ids"])
    test_users = set(split["test_user_ids"])
    if users != train_users | test_users or train_users & test_users:
        raise ValueError("Mẫu dữ liệu không khớp split Duolingo đã lưu.")
    train_labels = frame.loc[
        frame["user_id"].astype(str).isin(train_users), "label"
    ]
    if train_labels.empty:
        raise ValueError("Không có nhãn train trong mẫu dữ liệu cố định.")
    return float(train_labels.mean())


def _validate_config_provenance(configs: dict[str, dict]) -> None:
    """Từ chối so sánh artifacts khác mẫu, nhãn hoặc split."""
    reference = configs["baseline"]
    fields = (
        "source",
        "mock",
        "rows",
        "users",
        "seed",
        "recall_threshold",
        "train_rows",
        "test_rows",
        "train_users",
        "test_users",
    )
    reference_snapshot = Path(reference["snapshot"]).resolve()
    for version, config in configs.items():
        for field in fields:
            if config.get(field) != reference.get(field):
                raise ValueError(
                    f"{version}.{field} không khớp run E1 đã chọn."
                )
        if Path(config["snapshot"]).resolve() != reference_snapshot:
            raise ValueError(f"Snapshot của {version} khác E1.")
        split_file = str(config.get("split_file", "")).replace("\\", "/")
        if split_file != "splits/duolingo.json":
            raise ValueError(f"Split của {version} không phải split Duolingo đã lưu.")
    if reference.get("source") != "duolingo" or reference.get("mock") is not False:
        raise ValueError("Chỉ so sánh source=duolingo, mock=false.")
    if reference.get("seed") != SEED:
        raise ValueError("Seed của artifacts khác cấu hình đã chốt.")
    if reference.get("recall_threshold") != RECALL_THRESHOLD:
        raise ValueError("Ngưỡng nhãn của artifacts khác cấu hình đã chốt.")


def _load_predictions(path: Path, metrics: dict) -> pd.DataFrame:
    """Đọc và kiểm tra prediction test; không dùng y_pred cũ để đổi ngưỡng."""
    frame = pd.read_csv(path, dtype={"user_id": "string", "source": "string"})
    missing = PREDICTION_COLUMNS - set(frame.columns)
    if missing:
        raise ValueError(f"{path} thiếu cột: {sorted(missing)}")
    if frame["user_id"].isna().any() or frame["source"].isna().any():
        raise ValueError(f"{path} có user_id/source rỗng.")
    if set(frame["source"].astype(str)) != {"duolingo"}:
        raise ValueError(f"{path} không chứa riêng source=duolingo.")

    for column in ("y_true", "y_pred"):
        values = pd.to_numeric(frame[column], errors="coerce")
        if values.isna().any() or not values.isin([0, 1]).all():
            raise ValueError(f"{path}: {column} phải chỉ chứa 0/1.")
        frame[column] = values.astype("int8")
    probabilities = pd.to_numeric(frame["y_proba"], errors="coerce")
    if (
        probabilities.isna().any()
        or not np.isfinite(probabilities.to_numpy()).all()
        or not probabilities.between(0, 1).all()
    ):
        raise ValueError(f"{path}: y_proba phải hữu hạn và nằm trong [0, 1].")
    frame["y_proba"] = probabilities.astype("float64")

    expected_rows = metrics.get("test", {}).get("rows")
    if expected_rows is not None and int(expected_rows) != len(frame):
        raise ValueError(f"Số dòng prediction không khớp metrics tại {path}.")
    if frame["y_true"].nunique() != 2:
        raise ValueError(f"{path} cần có cả hai lớp để tính ROC-AUC/PR-AUC.")
    return frame


def calculate_threshold_metrics(
    y_true: np.ndarray, y_proba: np.ndarray, threshold: float
) -> dict[str, float]:
    """Tính lại các chỉ số test từ xác suất tại một ngưỡng cố định."""
    truth = np.asarray(y_true, dtype="int8")
    probabilities = np.asarray(y_proba, dtype="float64")
    if len(truth) != len(probabilities) or not 0 <= threshold <= 1:
        raise ValueError("Dữ liệu hoặc threshold không hợp lệ.")
    if np.unique(truth).size != 2:
        raise ValueError("Cần có cả hai lớp để tính metrics.")
    predicted = (probabilities >= threshold).astype("int8")
    return {
        "accuracy": float(accuracy_score(truth, predicted)),
        "precision": float(precision_score(truth, predicted, zero_division=0)),
        "recall": float(recall_score(truth, predicted, zero_division=0)),
        "f1_positive": float(f1_score(truth, predicted, zero_division=0)),
        "f1_negative": float(
            f1_score(truth, predicted, pos_label=0, zero_division=0)
        ),
        "balanced_accuracy": float(balanced_accuracy_score(truth, predicted)),
        "roc_auc": float(roc_auc_score(truth, probabilities)),
        "pr_auc": float(average_precision_score(truth, probabilities)),
    }


def bootstrap_user_auc_intervals(
    user_ids: np.ndarray,
    y_true: np.ndarray,
    probabilities_by_model: dict[str, np.ndarray],
    n_resamples: int = BOOTSTRAP_RESAMPLES,
    seed: int = BOOTSTRAP_SEED,
) -> dict[str, dict[str, tuple[float, float] | int]]:
    """Tính CI percentile 95% bằng bootstrap user theo cùng resample cho mọi model."""
    users = np.asarray(user_ids).astype(str)
    truth = np.asarray(y_true, dtype="int8")
    if len(users) != len(truth) or n_resamples < 1:
        raise ValueError("user_ids, y_true hoặc n_resamples không hợp lệ.")
    if len(np.unique(users)) < 2:
        raise ValueError("Bootstrap theo user cần ít nhất hai user.")

    for model_name, probabilities in probabilities_by_model.items():
        if len(probabilities) != len(truth):
            raise ValueError(f"Prediction độ dài khác y_true: {model_name}")

    grouped_indices = pd.Series(np.arange(len(users))).groupby(
        pd.Series(users), sort=False
    ).indices
    unique_users = np.asarray(list(grouped_indices), dtype=str)
    generator = np.random.default_rng(seed)
    scores: dict[str, dict[str, list[float]]] = {
        model_name: {"roc_auc": [], "pr_auc": []}
        for model_name in probabilities_by_model
    }

    for _ in range(n_resamples):
        sampled_users = generator.choice(
            unique_users, size=len(unique_users), replace=True
        )
        indices = np.concatenate([grouped_indices[user] for user in sampled_users])
        sampled_truth = truth[indices]
        if np.unique(sampled_truth).size != 2:
            continue
        for model_name, probabilities in probabilities_by_model.items():
            sampled_probability = np.asarray(probabilities, dtype="float64")[indices]
            scores[model_name]["roc_auc"].append(
                float(roc_auc_score(sampled_truth, sampled_probability))
            )
            scores[model_name]["pr_auc"].append(
                float(average_precision_score(sampled_truth, sampled_probability))
            )

    intervals: dict[str, dict[str, tuple[float, float] | int]] = {}
    for model_name, metric_scores in scores.items():
        valid = len(metric_scores["roc_auc"])
        if valid == 0:
            raise ValueError(f"Không có bootstrap sample hợp lệ cho {model_name}.")
        intervals[model_name] = {"valid_resamples": valid}
        for metric, values in metric_scores.items():
            lower, upper = np.percentile(values, [2.5, 97.5])
            intervals[model_name][metric] = (float(lower), float(upper))
    return intervals


def bootstrap_user_auc_difference(
    user_ids: np.ndarray,
    y_true: np.ndarray,
    probabilities_a: np.ndarray,
    probabilities_b: np.ndarray,
    n_resamples: int = BOOTSTRAP_RESAMPLES,
    seed: int = BOOTSTRAP_SEED,
) -> dict[str, dict[str, float | bool | int]]:
    """Paired percentile CI for A-minus-B ROC-AUC and PR-AUC by user."""
    users = np.asarray(user_ids).astype(str)
    truth = np.asarray(y_true, dtype="int8")
    probability_a = np.asarray(probabilities_a, dtype="float64")
    probability_b = np.asarray(probabilities_b, dtype="float64")
    if (
        len(users) != len(truth)
        or len(probability_a) != len(truth)
        or len(probability_b) != len(truth)
        or n_resamples < 1
    ):
        raise ValueError("Paired bootstrap inputs have incompatible lengths.")
    if len(np.unique(users)) < 2 or np.unique(truth).size != 2:
        raise ValueError("Paired bootstrap needs at least two users and both labels.")
    if (
        not np.isfinite(probability_a).all()
        or not np.isfinite(probability_b).all()
        or not np.logical_and(
            np.logical_and(probability_a >= 0, probability_a <= 1),
            np.logical_and(probability_b >= 0, probability_b <= 1),
        ).all()
    ):
        raise ValueError("Paired bootstrap probabilities must be finite and in [0, 1].")

    grouped_indices = pd.Series(np.arange(len(users))).groupby(
        pd.Series(users), sort=False
    ).indices
    unique_users = np.asarray(list(grouped_indices), dtype=str)
    generator = np.random.default_rng(seed)
    differences: dict[str, list[float]] = {"roc_auc": [], "pr_auc": []}

    for _ in range(n_resamples):
        sampled_users = generator.choice(
            unique_users, size=len(unique_users), replace=True
        )
        indices = np.concatenate([grouped_indices[user] for user in sampled_users])
        sampled_truth = truth[indices]
        if np.unique(sampled_truth).size != 2:
            continue
        for metric, scorer in (
            ("roc_auc", roc_auc_score),
            ("pr_auc", average_precision_score),
        ):
            differences[metric].append(
                float(
                    scorer(sampled_truth, probability_a[indices])
                    - scorer(sampled_truth, probability_b[indices])
                )
            )

    if not differences["roc_auc"]:
        raise ValueError("No valid paired bootstrap samples were produced.")
    output: dict[str, dict[str, float | bool | int]] = {}
    observed = {
        "roc_auc": float(
            roc_auc_score(truth, probability_a)
            - roc_auc_score(truth, probability_b)
        ),
        "pr_auc": float(
            average_precision_score(truth, probability_a)
            - average_precision_score(truth, probability_b)
        ),
    }
    for metric, values in differences.items():
        lower, upper = np.percentile(values, [2.5, 97.5])
        output[metric] = {
            "mean_difference": float(np.mean(values)),
            "observed_difference": observed[metric],
            "ci95_lower": float(lower),
            "ci95_upper": float(upper),
            "ci95_excludes_zero": bool(lower > 0 or upper < 0),
            "valid_resamples": len(values),
        }
    return output


def compare_e3_app_pair(
    results_dir: Path = RESULTS_DIR,
    n_bootstrap: int = BOOTSTRAP_RESAMPLES,
    seed: int = BOOTSTRAP_SEED,
) -> dict[str, Any]:
    """Append the E3-vs-E3b paired bootstrap row without rewriting old results."""
    experiments_path = results_dir / "experiments.csv"
    if not experiments_path.is_file():
        raise FileNotFoundError(f"Missing tracking file: {experiments_path}")
    with experiments_path.open(encoding="utf-8", newline="") as file:
        experiments = list(csv.DictReader(file))

    loaded: dict[str, tuple[str, dict, dict, pd.DataFrame]] = {}
    for version in ("rf_tuned", "rf_tuned_app"):
        run_id, run_dir, config = _latest_run(results_dir, version)
        metrics = json.loads((run_dir / "metrics.json").read_text(encoding="utf-8"))
        if metrics.get("run_id") != run_id:
            raise ValueError(f"run_id in metrics does not match {run_id}.")
        _experiment_for_run(experiments, run_id, version)
        predictions = _load_predictions(
            run_dir / "predictions_test.csv", metrics
        )
        loaded[version] = (run_id, config, metrics, predictions)

    e3_id, e3_config, _, e3_predictions = loaded["rf_tuned"]
    app_id, app_config, _, app_predictions = loaded["rf_tuned_app"]
    for field in (
        "source",
        "mock",
        "rows",
        "users",
        "seed",
        "recall_threshold",
        "train_rows",
        "test_rows",
        "train_users",
        "test_users",
    ):
        if e3_config.get(field) != app_config.get(field):
            raise ValueError(f"E3b.{field} does not match E3.")
    if Path(e3_config["snapshot"]).resolve() != Path(app_config["snapshot"]).resolve():
        raise ValueError("E3b snapshot does not match E3.")
    if not e3_config.get("split_file", "").replace("\\", "/").endswith(
        "splits/duolingo.json"
    ) or not app_config.get("split_file", "").replace("\\", "/").endswith(
        "splits/duolingo.json"
    ):
        raise ValueError("E3 and E3b must use the frozen Duolingo split.")
    if not e3_predictions["user_id"].reset_index(drop=True).equals(
        app_predictions["user_id"].reset_index(drop=True)
    ) or not np.array_equal(e3_predictions["y_true"], app_predictions["y_true"]):
        raise ValueError("E3 and E3b test predictions are not row-aligned.")

    difference = bootstrap_user_auc_difference(
        e3_predictions["user_id"].astype(str).to_numpy(),
        e3_predictions["y_true"].to_numpy(dtype="int8"),
        e3_predictions["y_proba"].to_numpy(dtype="float64"),
        app_predictions["y_proba"].to_numpy(dtype="float64"),
        n_resamples=n_bootstrap,
        seed=seed,
    )
    row: dict[str, Any] = {
        "pair": "E3-E3b",
        "model_a": "rf_tuned",
        "run_id_a": e3_id,
        "model_b": "rf_tuned_app",
        "run_id_b": app_id,
        "bootstrap_resamples": n_bootstrap,
        "valid_resamples": difference["roc_auc"]["valid_resamples"],
        "seed": seed,
    }
    for metric in ("roc_auc", "pr_auc"):
        result = difference[metric]
        row.update(
            {
                f"{metric}_mean_difference": result["mean_difference"],
                f"{metric}_observed_difference": result["observed_difference"],
                f"{metric}_ci95_lower": result["ci95_lower"],
                f"{metric}_ci95_upper": result["ci95_upper"],
                f"{metric}_ci95_excludes_zero": result["ci95_excludes_zero"],
            }
        )

    pairs_path = results_dir / "comparison_pairs.csv"
    columns = [
        "pair",
        "model_a",
        "run_id_a",
        "model_b",
        "run_id_b",
        "bootstrap_resamples",
        "valid_resamples",
        "seed",
        "roc_auc_mean_difference",
        "roc_auc_observed_difference",
        "roc_auc_ci95_lower",
        "roc_auc_ci95_upper",
        "roc_auc_ci95_excludes_zero",
        "pr_auc_mean_difference",
        "pr_auc_observed_difference",
        "pr_auc_ci95_lower",
        "pr_auc_ci95_upper",
        "pr_auc_ci95_excludes_zero",
    ]
    if pairs_path.is_file():
        with pairs_path.open(encoding="utf-8", newline="") as file:
            reader = csv.DictReader(file)
            existing = list(reader)
            existing_columns = reader.fieldnames
        if existing_columns != columns:
            raise ValueError(f"Unexpected comparison pair schema in {pairs_path}.")
        if any(existing_row.get("pair") == row["pair"] for existing_row in existing):
            raise FileExistsError(
                f"Refusing to replace existing E3-E3b row in {pairs_path}."
            )
    else:
        raise FileNotFoundError(
            f"Existing comparison pairs are required to preserve previous results: {pairs_path}"
        )
    with pairs_path.open("a", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=columns)
        writer.writerow(row)
    return row


def _read_model_runs(results_dir: Path) -> list[dict[str, Any]]:
    experiments_path = results_dir / "experiments.csv"
    if not experiments_path.is_file():
        raise FileNotFoundError(f"Thiếu tracking file: {experiments_path}")
    with experiments_path.open(encoding="utf-8", newline="") as file:
        experiments = list(csv.DictReader(file))
    runs: list[dict[str, Any]] = []
    for version, display_name in MODELS:
        run_id, run_dir, config = _latest_run(results_dir, version)
        metrics = json.loads((run_dir / "metrics.json").read_text(encoding="utf-8"))
        if metrics.get("run_id") != run_id:
            raise ValueError(f"run_id trong metrics không khớp {run_id}.")
        experiment = _experiment_for_run(experiments, run_id, version)
        experiment_seconds = float(experiment["training_seconds"])
        metric_seconds = float(metrics["training_seconds"])
        if not np.isfinite(experiment_seconds) or experiment_seconds < 0:
            raise ValueError(f"training_seconds không hợp lệ cho {run_id}.")
        if not np.isclose(experiment_seconds, metric_seconds, rtol=1e-9, atol=1e-9):
            raise ValueError(f"Thời gian tracking không khớp metrics cho {run_id}.")
        predictions = _load_predictions(
            run_dir / "predictions_test.csv", metrics
        )
        runs.append(
            {
                "version": version,
                "display_name": display_name,
                "run_id": run_id,
                "run_dir": run_dir,
                "config": config,
                "metrics": metrics,
                "experiment": experiment,
                "training_seconds": experiment_seconds,
                "predictions": predictions,
            }
        )
    _validate_config_provenance({run["version"]: run["config"] for run in runs})

    reference = runs[0]["predictions"]
    for run in runs[1:]:
        current = run["predictions"]
        if not reference["user_id"].reset_index(drop=True).equals(
            current["user_id"].reset_index(drop=True)
        ) or not np.array_equal(reference["y_true"], current["y_true"]):
            raise ValueError(
                f"Test rows/user ordering differs for model {run['version']}."
            )
    return runs


def _shared_train_rate(runs: list[dict[str, Any]]) -> tuple[float, dict[str, str]]:
    """Lấy cùng tỉ lệ train từ artifacts hoặc tính từ mẫu/split nếu thiếu."""
    saved_rates: dict[str, float | None] = {}
    rate_sources: dict[str, str] = {}
    for run in runs:
        config = run["config"]
        metrics = run["metrics"]
        rate = _train_positive_rate(config, metrics)
        saved_rates[run["version"]] = rate
        if config.get("train_positive_rate") is not None:
            rate_sources[run["version"]] = "config.train_positive_rate"
        elif metrics.get("train_positive_rate") is not None:
            rate_sources[run["version"]] = "metrics.train_positive_rate"
        elif rate is not None:
            rate_sources[run["version"]] = (
                "metrics.train.class_distribution"
            )

    if any(rate is None for rate in saved_rates.values()):
        shared_rate = _train_positive_rate_from_frozen_data(
            runs[0]["config"]["snapshot"], runs[0]["config"]["rows"]
        )
        for version, saved_rate in saved_rates.items():
            if saved_rate is not None and not np.isclose(
                saved_rate, shared_rate, rtol=0, atol=1e-12
            ):
                raise ValueError(
                    f"Train positive rate của {version} không khớp mẫu/split."
                )
            rate_sources[version] = "frozen_sample_and_splits/duolingo.json"
        return shared_rate, rate_sources

    rates = [float(rate) for rate in saved_rates.values() if rate is not None]
    shared_rate = rates[0]
    if any(not np.isclose(rate, shared_rate, rtol=0, atol=1e-12) for rate in rates):
        raise ValueError("Các mô hình không có chung train positive rate.")
    return shared_rate, rate_sources


def _save_curves(runs: list[dict[str, Any]], results_dir: Path) -> None:
    """Vẽ ROC và PR curves trên cùng test set."""
    roc_figure, roc_axis = plt.subplots(figsize=(7, 5))
    pr_figure, pr_axis = plt.subplots(figsize=(7, 5))
    test_truth = runs[0]["predictions"]["y_true"].to_numpy(dtype="int8")
    test_positive_rate = float(test_truth.mean())

    for run in runs:
        prediction = run["predictions"]
        truth = prediction["y_true"].to_numpy(dtype="int8")
        probabilities = prediction["y_proba"].to_numpy(dtype="float64")
        roc_fpr, roc_tpr, _ = roc_curve(truth, probabilities)
        precision, recall, _ = precision_recall_curve(truth, probabilities)
        roc_auc = roc_auc_score(truth, probabilities)
        pr_auc = average_precision_score(truth, probabilities)
        label = run["display_name"]
        roc_axis.plot(roc_fpr, roc_tpr, label=f"{label} (AUC={roc_auc:.3f})")
        pr_axis.plot(recall, precision, label=f"{label} (AP={pr_auc:.3f})")

    roc_axis.plot([0, 1], [0, 1], linestyle="--", color="gray", label="Ngẫu nhiên")
    roc_axis.set(
        title="ROC curves - test",
        xlabel="False Positive Rate",
        ylabel="True Positive Rate",
        xlim=(0, 1),
        ylim=(0, 1),
    )
    roc_axis.legend(loc="lower right")
    roc_figure.tight_layout()
    roc_figure.savefig(results_dir / "comparison_roc.png", dpi=150)
    plt.close(roc_figure)

    pr_axis.axhline(
        test_positive_rate,
        linestyle="--",
        color="gray",
        label=f"Ngẫu nhiên (positive rate={test_positive_rate:.3f})",
    )
    pr_axis.set(
        title="Precision-recall curves - test",
        xlabel="Recall",
        ylabel="Precision",
        xlim=(0, 1),
        ylim=(0, 1),
    )
    pr_axis.legend(loc="lower left")
    pr_figure.tight_layout()
    pr_figure.savefig(results_dir / "comparison_pr.png", dpi=150)
    plt.close(pr_figure)


def _save_auc_bars(
    rows: list[dict[str, Any]],
    intervals: dict[str, dict[str, tuple[float, float] | int]],
    results_dir: Path,
) -> None:
    """Vẽ ROC-AUC/PR-AUC và CI percentile bootstrap theo user."""
    figure, axes = plt.subplots(1, 2, figsize=(12, 5))
    for axis, metric, title in (
        (axes[0], "roc_auc", "ROC-AUC"),
        (axes[1], "pr_auc", "PR-AUC"),
    ):
        models = [version for version, _ in MODELS]
        labels = [display_name for _, display_name in MODELS]
        scores = [
            next(row[metric] for row in rows if row["version"] == version)
            for version in models
        ]
        lower = [intervals[version][metric][0] for version in models]
        upper = [intervals[version][metric][1] for version in models]
        errors = np.array(
            [
                np.maximum(np.asarray(scores) - np.asarray(lower), 0),
                np.maximum(np.asarray(upper) - np.asarray(scores), 0),
            ]
        )
        axis.bar(labels, scores, yerr=errors, capsize=4, color="#4C78A8")
        axis.set(title=f"{title} test (95% CI theo user)", ylabel=title, ylim=(0, 1))
        axis.tick_params(axis="x", labelrotation=25)
        axis.grid(axis="y", alpha=0.25)
    figure.tight_layout()
    figure.savefig(results_dir / "comparison_auc.png", dpi=150)
    plt.close(figure)


def run_comparison(
    results_dir: Path = RESULTS_DIR,
    n_bootstrap: int = BOOTSTRAP_RESAMPLES,
    seed: int = BOOTSTRAP_SEED,
) -> pd.DataFrame:
    """Tạo CSV và biểu đồ so sánh từ artifacts có sẵn; không fit model."""
    runs = _read_model_runs(results_dir)
    train_positive_rate, rate_sources = _shared_train_rate(runs)
    bootstrap_intervals = bootstrap_user_auc_intervals(
        runs[0]["predictions"]["user_id"].astype(str).to_numpy(),
        runs[0]["predictions"]["y_true"].to_numpy(dtype="int8"),
        {
            run["version"]: run["predictions"]["y_proba"].to_numpy(dtype="float64")
            for run in runs
        },
        n_resamples=n_bootstrap,
        seed=seed,
    )
    test_positive_rate = float(
        runs[0]["predictions"]["y_true"].astype("int8").mean()
    )
    rows: list[dict[str, Any]] = []
    for run in runs:
        metrics = run["metrics"]
        training_metrics = metrics["train"]
        truth = run["predictions"]["y_true"].to_numpy(dtype="int8")
        probabilities = run["predictions"]["y_proba"].to_numpy(dtype="float64")
        default_test_metrics = calculate_threshold_metrics(
            truth, probabilities, threshold=0.5
        )
        interval = bootstrap_intervals[run["version"]]
        for threshold, threshold_name in (
            (0.5, "fixed_0.5"),
            (train_positive_rate, "train_positive_rate"),
        ):
            test_metrics = calculate_threshold_metrics(
                truth, probabilities, threshold
            )
            rows.append(
                {
                    "version": run["version"],
                    "model": run["display_name"],
                    "run_id": run["run_id"],
                    "threshold_name": threshold_name,
                    "threshold": threshold,
                    "train_positive_rate": train_positive_rate,
                    "train_positive_rate_source": rate_sources[run["version"]],
                    **test_metrics,
                    "roc_auc_ci95_lower": interval["roc_auc"][0],
                    "roc_auc_ci95_upper": interval["roc_auc"][1],
                    "pr_auc_ci95_lower": interval["pr_auc"][0],
                    "pr_auc_ci95_upper": interval["pr_auc"][1],
                    "bootstrap_valid_resamples": interval["valid_resamples"],
                    "always_positive_accuracy": test_positive_rate,
                    "random_pr_auc": test_positive_rate,
                    "train_accuracy": training_metrics["accuracy"],
                    "train_precision": training_metrics.get("precision"),
                    "train_recall": training_metrics.get("recall"),
                    "train_f1_positive": training_metrics["f1"],
                    "train_f1_negative": training_metrics.get("f1_negative"),
                    "train_roc_auc": training_metrics.get("roc_auc"),
                    "train_pr_auc": training_metrics.get("pr_auc"),
                    "training_seconds": run["training_seconds"],
                    "accuracy_train_test_gap_at_0_5": (
                        training_metrics["accuracy"]
                        - default_test_metrics["accuracy"]
                    ),
                    "f1_train_test_gap_at_0_5": (
                        training_metrics["f1"]
                        - default_test_metrics["f1_positive"]
                    ),
                    "test_rows": len(truth),
                    "test_users": int(run["predictions"]["user_id"].nunique()),
                }
            )

    comparison = pd.DataFrame(rows)
    results_dir.mkdir(parents=True, exist_ok=True)
    comparison.to_csv(results_dir / "comparison.csv", index=False)
    _save_curves(runs, results_dir)
    _save_auc_bars(rows, bootstrap_intervals, results_dir)
    return comparison


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--bootstrap",
        type=int,
        default=BOOTSTRAP_RESAMPLES,
        help="Số lần bootstrap theo user (mặc định 200).",
    )
    parser.add_argument(
        "--e3-app-pair",
        action="store_true",
        help="Chỉ thêm paired bootstrap E3–E3b vào comparison_pairs.csv.",
    )
    args = parser.parse_args()
    if args.e3_app_pair:
        row = compare_e3_app_pair(n_bootstrap=args.bootstrap)
        print(json.dumps(row, ensure_ascii=False, indent=2))
        return
    comparison = run_comparison(n_bootstrap=args.bootstrap)
    print(comparison[["version", "run_id", "threshold_name", "roc_auc", "pr_auc"]])
    print(f"Đã lưu comparison.csv và biểu đồ tại {RESULTS_DIR}")


if __name__ == "__main__":
    main()
