"""Huấn luyện và đánh giá Random Forest baseline (E1)."""

import argparse
import json
import subprocess
import sys
import time
from importlib.metadata import version
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from config import (
    BASE_DIR,
    GROUP_K_FOLDS,
    MOCK_DIR,
    MODELS_DIR,
    RECALL_THRESHOLD,
    RESULTS_DIR,
    SEED,
    SPLITS_DIR,
)
from data import create_labels, load_dataset, split_by_user
from evaluate import calculate_metrics, evaluate
from features import FORBIDDEN_COLUMNS, build_features, categorical_feature_names
from tracking import save_run


def _create_estimator(features: pd.DataFrame) -> Pipeline:
    """Tạo RF mặc định, mã hóa duy nhất các trường ngôn ngữ categorical."""
    categorical = categorical_feature_names(features)
    numeric = [column for column in features.columns if column not in categorical]
    transformers: list[tuple[str, Any, list[str]]] = [
        ("numeric", "passthrough", numeric)
    ]
    if categorical:
        transformers.append(
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                categorical,
            )
        )
    preprocessor = ColumnTransformer(
        transformers=transformers,
        remainder="drop",
        verbose_feature_names_out=True,
    )
    classifier = RandomForestClassifier(random_state=SEED, n_jobs=-1)
    return Pipeline(
        [("preprocessor", preprocessor), ("classifier", classifier)]
    )


def _label_by_source(frame: pd.DataFrame, source: str) -> pd.DataFrame:
    if source != "both":
        return create_labels(frame, source=source)
    labeled = []
    for source_name, source_frame in frame.groupby("source", sort=True):
        if source_name not in {"app", "duolingo"}:
            raise ValueError(f"Nguồn dữ liệu không hợp lệ: {source_name}")
        labeled.append(create_labels(source_frame, source=source_name))
    return pd.concat(labeled, ignore_index=True, sort=False)


def _print_label_summary(frame: pd.DataFrame) -> dict[str, Any]:
    counts = frame["label"].value_counts().sort_index()
    ratios = (counts / len(frame)).to_dict()
    summary = {
        "counts": {str(key): int(value) for key, value in counts.items()},
        "ratios": {str(key): float(value) for key, value in ratios.items()},
    }
    print(f"Tỉ lệ nhãn: {json.dumps(summary, ensure_ascii=False)}")

    if "p_recall" in frame:
        p_recall_rows = frame
        if "source" in frame:
            p_recall_rows = frame.loc[frame["source"].eq("duolingo")]
        probabilities = pd.to_numeric(p_recall_rows["p_recall"], errors="coerce")
        quantiles = probabilities.quantile([0, 0.1, 0.25, 0.5, 0.75, 0.9, 1])
        distribution = {str(key): float(value) for key, value in quantiles.items()}
        rates = {
            str(threshold): float(probabilities.ge(threshold).mean())
            for threshold in (0.7, RECALL_THRESHOLD, 0.9)
        }
        summary["p_recall_quantiles"] = distribution
        summary["threshold_positive_rates"] = rates
        summary["threshold_recommendation"] = (
            "Giữ ngưỡng 0.8 cho E1 để cố định nhãn theo cấu hình HLR; "
            f"p_recall có median {distribution['0.5']:.2f} và ngưỡng 0.9 chỉ "
            f"giảm tỉ lệ dương {rates[str(RECALL_THRESHOLD)] - rates['0.9']:.1%} "
            "so với 0.8, nên đổi ngưỡng không giải quyết đáng kể mất cân bằng."
        )
        print(f"Phân bố p_recall (quantile): {distribution}")
        print(f"Tỉ lệ dương ở các ngưỡng 0.7/0.8/0.9: {rates}")
        print(f"Đề xuất ngưỡng: {summary['threshold_recommendation']}")
    return summary


def _group_kfold_app(app_frame: pd.DataFrame) -> dict[str, Any]:
    """Đánh giá thêm app bằng GroupKFold khi có đủ nhóm user."""
    users = app_frame["user_id"].astype(str)
    number_of_users = users.nunique()
    if number_of_users < 2:
        return {
            "available": False,
            "reason": "Cần ít nhất 2 user để chạy GroupKFold.",
        }
    folds = min(GROUP_K_FOLDS, number_of_users)
    splitter = GroupKFold(n_splits=folds)
    labels = app_frame["label"].to_numpy(dtype="int8")
    out_of_fold_predictions = np.empty(len(app_frame), dtype="int8")
    out_of_fold_probabilities = np.empty(len(app_frame), dtype="float64")
    features = build_features(app_frame)

    for train_indices, test_indices in splitter.split(
        features, labels, groups=users
    ):
        fold_features = features.iloc[train_indices]
        fold_labels = labels[train_indices]
        if np.unique(fold_labels).size < 2:
            return {
                "available": False,
                "reason": "Một fold train chỉ có một lớp; không thể fit RF.",
                "folds": folds,
            }
        estimator = _create_estimator(fold_features)
        estimator.fit(fold_features, fold_labels)
        heldout = features.iloc[test_indices]
        out_of_fold_predictions[test_indices] = estimator.predict(heldout)
        probabilities = estimator.predict_proba(heldout)
        out_of_fold_probabilities[test_indices] = probabilities[
            :,
            list(estimator.classes_).index(1)
        ]

    metrics = calculate_metrics(
        labels, out_of_fold_predictions, out_of_fold_probabilities
    )
    return {"available": True, "folds": folds, **metrics}


def _overfit_comment(train: dict[str, Any], test: dict[str, Any]) -> str:
    accuracy_gap = train["accuracy"] - test["accuracy"]
    f1_gap = train["f1"] - test["f1"]
    if max(accuracy_gap, f1_gap) >= 0.1:
        return (
            "Có dấu hiệu overfit: chênh lệch train-test ở accuracy hoặc F1 "
            f"đạt ít nhất 0.10 (accuracy={accuracy_gap:.3f}, F1={f1_gap:.3f})."
        )
    return (
        "Chưa thấy chênh lệch train-test lớn theo ngưỡng 0.10 "
        f"(accuracy={accuracy_gap:.3f}, F1={f1_gap:.3f}); "
        "không đồng nghĩa mô hình không overfit."
    )


def _source_metrics(
    model: Pipeline,
    test_frame: pd.DataFrame,
    test_features: pd.DataFrame,
) -> dict[str, Any]:
    reports = {}
    for source_name, indices in test_frame.groupby("source").groups.items():
        positions = test_frame.index.get_indexer(indices)
        subset = test_features.iloc[positions]
        truth = test_frame.loc[indices, "label"].to_numpy(dtype="int8")
        predictions = model.predict(subset).astype("int8")
        probabilities = model.predict_proba(subset)[
            :, list(model.classes_).index(1)
        ]
        reports[str(source_name)] = calculate_metrics(
            truth, predictions, probabilities
        )
    return reports


def train(source: str) -> Path:
    """Chạy toàn bộ pipeline baseline cho nguồn đã chọn."""
    frame, input_metadata = load_dataset(source)
    frame = _label_by_source(frame, source)
    if frame["label"].nunique() < 2:
        raise ValueError("Dữ liệu cần có cả hai lớp để huấn luyện Random Forest.")

    label_summary = _print_label_summary(frame)
    split_dir = MOCK_DIR / "splits" if input_metadata.get("mock") else SPLITS_DIR
    train_frame, test_frame, split_metadata = split_by_user(
        frame,
        source=source,
        splits_dir=split_dir,
    )
    X_train = build_features(train_frame)
    X_test = build_features(test_frame)
    y_train = train_frame["label"].astype("int8")
    y_test = test_frame["label"].astype("int8")
    if y_train.nunique() < 2:
        raise ValueError("Tập train chỉ có một lớp; không thể fit Random Forest.")

    model = _create_estimator(X_train)
    started = time.perf_counter()
    model.fit(X_train, y_train)
    training_seconds = time.perf_counter() - started

    figures_dir = RESULTS_DIR / "baseline" / "figures"
    score = evaluate(
        model,
        X_train,
        y_train,
        X_test,
        y_test,
        name=source,
        figures_dir=figures_dir,
    )
    score["training_seconds"] = training_seconds
    score["class_balance_note"] = (
        "Mất cân bằng lớp đáng chú ý: lớp thiểu số dưới 20%."
        if min(y_train.mean(), 1 - y_train.mean()) < 0.2
        else "Không có lớp nào dưới 20% trong train."
    )
    score["overfit_note"] = _overfit_comment(score["train"], score["test"])
    score["label_summary"] = label_summary
    score["mock"] = bool(input_metadata.get("mock", False))
    score["source_metrics_test"] = _source_metrics(model, test_frame, X_test)

    app_frame = frame.loc[frame["source"].eq("app")].copy()
    if not app_frame.empty:
        score["app_group_kfold"] = _group_kfold_app(app_frame)

    git_result = subprocess.run(
        ["git", "rev-parse", "HEAD"],
        cwd=BASE_DIR.parent,
        capture_output=True,
        check=False,
        text=True,
    )
    parameters = {"random_state": SEED, "n_jobs": -1}
    config = {
        "version": "baseline",
        "model_path": "models/rf_baseline/model.joblib",
        "source": source,
        "mock": bool(input_metadata.get("mock", False)),
        "seed": SEED,
        "recall_threshold": RECALL_THRESHOLD,
        "sample_size": input_metadata.get("duolingo_sample_rows"),
        "rows": len(frame),
        "users": int(frame["user_id"].nunique()),
        "train_rows": len(train_frame),
        "test_rows": len(test_frame),
        "train_users": len(split_metadata["train_user_ids"]),
        "test_users": len(split_metadata["test_user_ids"]),
        "snapshot": input_metadata.get("snapshot"),
        "split_file": str((split_dir / f"{source}.json").relative_to(BASE_DIR)),
        "rows_scanned": input_metadata.get("rows_scanned"),
        "model_parameters": parameters,
        "preprocessing": {
            "numeric_missing_value": 0,
            "categorical_encoder": "OneHotEncoder(handle_unknown='ignore')",
        },
        "training_seconds": training_seconds,
        "git_commit": git_result.stdout.strip() if git_result.returncode == 0 else None,
        "library_versions": {
            "python": __import__("sys").version.split()[0],
            "numpy": version("numpy"),
            "pandas": version("pandas"),
            "scikit-learn": sklearn.__version__,
            "matplotlib": version("matplotlib"),
            "pyarrow": version("pyarrow"),
        },
    }
    feature_spec = {
        "raw_features": list(X_train.columns),
        "categorical_features": categorical_feature_names(X_train),
        "numeric_missing_value": 0,
        "isFirstSeen": (
            "1 nếu lần đầu hoặc delta thiếu; nếu không có cờ app thì suy ra "
            "từ delta thiếu hoặc history_seen bằng 0."
        ),
        "forbidden_features": {
            "p_recall": "Dùng tạo nhãn Duolingo; chứa trực tiếp kết quả mô hình HLR.",
            "session_seen": "Thông tin trong phiên, có thể chứa tín hiệu sau lượt dự đoán.",
            "session_correct": "Kết quả đúng/sai trong phiên gây rò rỉ nhãn.",
            "correct": "Nhãn của chính lượt app đang dự đoán.",
            "quality": "Đánh giá sau khi trả lời, rò rỉ nhãn app.",
            "responseTimeMs": "Đo sau khi trả lời, không có trước lúc dự đoán.",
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
    importance = pd.DataFrame(score["feature_importance"])
    run_dir = save_run(
        version="baseline",
        model_version="rf_baseline",
        source=source,
        result=score,
        config=config,
        features=feature_spec,
        feature_importance=importance,
        predictions=predictions,
        model=model,
        figures_dir=figures_dir,
        results_dir=RESULTS_DIR,
        models_dir=MODELS_DIR,
    )

    print(f"\nTrain metrics: {json.dumps(score['train'], ensure_ascii=False)}")
    print(f"Test metrics: {json.dumps(score['test'], ensure_ascii=False)}")
    print(f"Overfit: {score['overfit_note']}")
    if "app_group_kfold" in score:
        print(f"App GroupKFold: {score['app_group_kfold']}")
    if score["mock"]:
        print("CẢNH BÁO: kết quả này là dữ liệu giả, không dùng báo cáo.")
    print(f"Artifacts: {run_dir}")
    return run_dir


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, choices=["duolingo", "app", "both"])
    args = parser.parse_args()
    train(args.source)


if __name__ == "__main__":
    main()
