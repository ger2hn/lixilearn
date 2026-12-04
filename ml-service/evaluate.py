"""Đánh giá mô hình và lưu biểu đồ cho một tập dữ liệu."""

from pathlib import Path
from typing import Any

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import (
    average_precision_score,
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)

from config import RESULTS_DIR


def _positive_probability(model: Any, features: pd.DataFrame) -> np.ndarray:
    probabilities = model.predict_proba(features)
    classes = list(model.classes_)
    if 1 not in classes:
        return np.zeros(len(features), dtype="float64")
    return probabilities[:, classes.index(1)]


def calculate_metrics(
    y_true: pd.Series | np.ndarray,
    y_pred: np.ndarray,
    y_proba: np.ndarray,
) -> dict[str, Any]:
    """Tính các chỉ số phân loại nhị phân."""
    truth = np.asarray(y_true, dtype="int8")
    prediction = np.asarray(y_pred, dtype="int8")
    probabilities = np.asarray(y_proba, dtype="float64")
    auc = (
        float(roc_auc_score(truth, probabilities))
        if np.unique(truth).size == 2
        else None
    )
    pr_auc = (
        float(average_precision_score(truth, probabilities))
        if np.unique(truth).size == 2
        else None
    )
    counts = pd.Series(truth).value_counts().sort_index()
    return {
        "accuracy": float(accuracy_score(truth, prediction)),
        "precision": float(precision_score(truth, prediction, zero_division=0)),
        "recall": float(recall_score(truth, prediction, zero_division=0)),
        "f1": float(f1_score(truth, prediction, zero_division=0)),
        "f1_negative": float(
            f1_score(truth, prediction, pos_label=0, zero_division=0)
        ),
        "roc_auc": auc,
        "pr_auc": pr_auc,
        "rows": int(len(truth)),
        "class_distribution": {
            str(label): int(count) for label, count in counts.items()
        },
        "roc_auc_note": (
            None if auc is not None else "ROC-AUC không xác định khi chỉ có một lớp."
        ),
        "pr_auc_note": (
            None if pr_auc is not None else "PR-AUC không xác định khi chỉ có một lớp."
        ),
    }


def _save_confusion_matrix(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    name: str,
    title_prefix: str,
    figures_dir: Path,
) -> None:
    matrix = confusion_matrix(y_true, y_pred, labels=[0, 1])
    figure, axis = plt.subplots(figsize=(5, 4))
    image = axis.imshow(matrix, cmap="Blues")
    figure.colorbar(image, ax=axis)
    axis.set(
        title=f"{title_prefix} confusion matrix - {name}",
        xlabel="Dự đoán",
        ylabel="Thực tế",
        xticks=[0, 1],
        yticks=[0, 1],
        xticklabels=["0", "1"],
        yticklabels=["0", "1"],
    )
    for row in range(2):
        for column in range(2):
            axis.text(column, row, str(matrix[row, column]), ha="center", va="center")
    figure.tight_layout()
    figure.savefig(figures_dir / f"confusion_matrix_{name}.png", dpi=150)
    plt.close(figure)


def _save_roc_curve(
    y_true: np.ndarray,
    y_proba: np.ndarray,
    title_prefix: str,
    figures_dir: Path,
) -> None:
    false_positive_rate, true_positive_rate, _ = roc_curve(y_true, y_proba)
    auc = roc_auc_score(y_true, y_proba)
    figure, axis = plt.subplots(figsize=(5, 4))
    axis.plot(false_positive_rate, true_positive_rate, label=f"AUC = {auc:.3f}")
    axis.plot([0, 1], [0, 1], linestyle="--", color="gray")
    axis.set(
        title=f"{title_prefix} ROC curve - test",
        xlabel="False Positive Rate",
        ylabel="True Positive Rate",
        xlim=(0, 1),
        ylim=(0, 1),
    )
    axis.legend(loc="lower right")
    figure.tight_layout()
    figure.savefig(figures_dir / "roc_curve_test.png", dpi=150)
    plt.close(figure)


def _feature_importance_frame(model: Any) -> pd.DataFrame:
    """Lấy độ quan trọng từ cây hoặc trị tuyệt đối hệ số tuyến tính."""
    classifier = model.named_steps["classifier"]
    preprocessor = model.named_steps["preprocessor"]
    names = preprocessor.get_feature_names_out()
    if hasattr(classifier, "feature_importances_"):
        values = np.asarray(classifier.feature_importances_, dtype="float64")
    elif hasattr(classifier, "coef_"):
        values = np.abs(np.asarray(classifier.coef_, dtype="float64"))
        if values.ndim == 2:
            values = values.mean(axis=0)
    else:
        raise TypeError(
            f"{type(classifier).__name__} không cung cấp feature importance hoặc coef_."
        )
    if len(names) != len(values):
        raise ValueError("Số feature sau tiền xử lý không khớp trọng số mô hình.")
    return pd.DataFrame(
        {"feature": names, "importance": values}
    ).sort_values("importance", ascending=False, ignore_index=True)


def _save_feature_importance(model: Any, figures_dir: Path) -> pd.DataFrame:
    """Tạo bảng và biểu đồ độ quan trọng sau bước tiền xử lý."""
    importance = _feature_importance_frame(model)

    figure, axis = plt.subplots(figsize=(8, max(4, min(8, len(importance) * 0.35))))
    top = importance.head(20).sort_values("importance")
    axis.barh(top["feature"], top["importance"])
    axis.set(title="Feature importance", xlabel="Importance / |coefficient|")
    figure.tight_layout()
    figure.savefig(figures_dir / "feature_importance.png", dpi=150)
    plt.close(figure)
    return importance


def evaluate(
    model: Any,
    X_train: pd.DataFrame,
    y_train: pd.Series,
    X_test: pd.DataFrame,
    y_test: pd.Series,
    name: str,
    figures_dir: Path | None = None,
) -> dict[str, Any]:
    """Đánh giá train/test, lưu confusion matrix và biểu đồ phù hợp."""
    if figures_dir is None:
        figures_dir = RESULTS_DIR / "baseline" / "figures"
    figures_dir.mkdir(parents=True, exist_ok=True)
    train_true = np.asarray(y_train, dtype="int8")
    train_pred = model.predict(X_train).astype("int8")
    train_proba = _positive_probability(model, X_train)
    test_true = np.asarray(y_test, dtype="int8")
    test_pred = model.predict(X_test).astype("int8")
    test_proba = _positive_probability(model, X_test)

    _save_confusion_matrix(
        train_true, train_pred, "train", name, figures_dir
    )
    _save_confusion_matrix(test_true, test_pred, "test", name, figures_dir)
    test_metrics = calculate_metrics(test_true, test_pred, test_proba)
    importance = _save_feature_importance(model, figures_dir)
    if np.unique(test_true).size == 2:
        _save_roc_curve(test_true, test_proba, name, figures_dir)
    return {
        "train": calculate_metrics(train_true, train_pred, train_proba),
        "test": test_metrics,
        "feature_importance": importance.to_dict(orient="records"),
    }
