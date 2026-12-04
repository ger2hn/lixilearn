"""Huấn luyện Logistic Regression và XGBoost trên dữ liệu E2 đã cố định."""

import json
import subprocess
import sys
import time
from importlib.metadata import version
from pathlib import Path
from typing import Any

import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from threadpoolctl import threadpool_limits
from xgboost import XGBClassifier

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
from train_baseline import _overfit_comment

MODEL_CONFIGS: dict[str, dict[str, Any]] = {
    "logistic_regression": {
        "C": 1.0,
        "max_iter": 1000,
        "solver": "lbfgs",
        "random_state": SEED,
        "class_weight": None,
    },
    "xgboost": {
        "n_estimators": 100,
        "max_depth": 6,
        "learning_rate": 0.1,
        "subsample": 0.8,
        "colsample_bytree": 0.8,
        "reg_lambda": 1.0,
        "objective": "binary:logistic",
        "eval_metric": "logloss",
        "tree_method": "hist",
        "random_state": SEED,
        "n_jobs": 1,
        "verbosity": 0,
    },
}


def _latest_valid_run(results_dir: Path, version_name: str) -> tuple[dict, Path]:
    """Chọn run Duolingo thật mới nhất, bỏ qua mock và nguồn khác."""
    runs_dir = results_dir / version_name / "runs"
    if not runs_dir.is_dir():
        raise FileNotFoundError(f"Không tìm thấy thư mục runs: {runs_dir}")

    candidates: list[tuple[str, dict, Path]] = []
    for run_dir in runs_dir.iterdir():
        if not run_dir.is_dir():
            continue
        config_path = run_dir / "config.json"
        metrics_path = run_dir / "metrics.json"
        if not config_path.is_file() or not metrics_path.is_file():
            continue
        config = json.loads(config_path.read_text(encoding="utf-8"))
        if config.get("source") != "duolingo" or config.get("mock") is not False:
            continue
        if config.get("run_id") != run_dir.name:
            raise ValueError(f"run_id không khớp tên thư mục: {run_dir}")
        started_at = config.get("started_at")
        if not isinstance(started_at, str):
            raise ValueError(f"Thiếu started_at trong {config_path}")
        candidates.append((started_at, config, run_dir))

    if not candidates:
        raise FileNotFoundError(
            f"Không có run source=duolingo, mock=false tại {runs_dir}"
        )
    _, config, run_dir = max(candidates, key=lambda row: row[0])
    return config, run_dir


def _validate_provenance(configs: dict[str, dict]) -> None:
    """Đảm bảo E1, E2, E3 cùng mẫu, split, nhãn và nguồn dữ liệu."""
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
    for version_name, config in configs.items():
        for field in fields:
            if config.get(field) != reference.get(field):
                raise ValueError(
                    f"Provenance {version_name}.{field} không khớp E1: "
                    f"{config.get(field)!r} != {reference.get(field)!r}"
                )
        if Path(config["snapshot"]).resolve() != Path(
            reference["snapshot"]
        ).resolve():
            raise ValueError(f"Snapshot {version_name} không khớp E1.")
        split_file = str(config.get("split_file", "")).replace("\\", "/")
        if split_file != "splits/duolingo.json":
            raise ValueError(
                f"Split {version_name} không trỏ đến splits/duolingo.json."
            )
    if reference.get("source") != "duolingo" or reference.get("mock") is not False:
        raise ValueError("Chỉ chấp nhận artifacts source=duolingo, mock=false.")
    if reference.get("seed") != SEED:
        raise ValueError("Seed hiện tại khác E1; không được đổi mẫu/split.")
    if reference.get("recall_threshold") != RECALL_THRESHOLD:
        raise ValueError("Ngưỡng nhãn hiện tại khác E1.")


def _build_estimator(model_name: str, features: pd.DataFrame) -> Pipeline:
    """Tạo pipeline cố định; chỉ chuẩn hóa numeric cho Logistic Regression."""
    if model_name not in MODEL_CONFIGS:
        raise ValueError(f"Mô hình không được hỗ trợ: {model_name}")
    categorical = categorical_feature_names(features)
    numeric = [column for column in features.columns if column not in categorical]
    numeric_transformer: Any = (
        StandardScaler() if model_name == "logistic_regression" else "passthrough"
    )
    transformers: list[tuple[str, Any, list[str]]] = [
        ("numeric", numeric_transformer, numeric)
    ]
    if categorical:
        transformers.append(
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore"),
                categorical,
            )
        )
    preprocessor = ColumnTransformer(
        transformers=transformers,
        remainder="drop",
        verbose_feature_names_out=True,
    )

    parameters = MODEL_CONFIGS[model_name]
    if model_name == "logistic_regression":
        classifier = LogisticRegression(**parameters)
    else:
        classifier = XGBClassifier(**parameters)
    return Pipeline(
        [("preprocessor", preprocessor), ("classifier", classifier)]
    )


def _reference_runs() -> tuple[dict[str, dict], dict[str, Path]]:
    configs: dict[str, dict] = {}
    directories: dict[str, Path] = {}
    for version_name in ("baseline", "rf_feature_engineering", "rf_tuned"):
        config, run_dir = _latest_valid_run(RESULTS_DIR, version_name)
        configs[version_name] = config
        directories[version_name] = run_dir
    _validate_provenance(configs)

    e2_features_path = directories["rf_feature_engineering"] / "features.json"
    e2_features = json.loads(e2_features_path.read_text(encoding="utf-8"))
    if e2_features.get("feature_version") != "v2":
        raise ValueError(f"E2 run không dùng feature_version=v2: {e2_features_path}")
    return configs, directories


def _feature_spec(features: pd.DataFrame) -> dict[str, Any]:
    """Ghi lại đặc trưng E2 và lý do không dùng trường rò rỉ."""
    return {
        "feature_version": "v2",
        "features": list(features.columns),
        "categorical_features": categorical_feature_names(features),
        "numeric_missing_value": 0,
        "derived_features": {
            "log_delta": "log1p(delta), chỉ từ khoảng cách đã có trước lượt.",
            "historical_accuracy": (
                "history_correct / history_seen; bằng 0 nếu history_seen = 0."
            ),
            "history_wrong": "history_seen - history_correct trước lượt hiện tại.",
            "delta_x_historical_accuracy": (
                "delta nhân historical_accuracy trước lượt hiện tại."
            ),
        },
        "forbidden_features": {
            feature: (
                "Là nhãn, outcome của lượt hiện tại hoặc tín hiệu tương lai; "
                "không được dùng làm đặc trưng."
            )
            for feature in sorted(FORBIDDEN_COLUMNS)
        },
    }


def _train_one(
    model_name: str,
    X_train: pd.DataFrame,
    y_train: pd.Series,
    X_test: pd.DataFrame,
    y_test: pd.Series,
    train_frame: pd.DataFrame,
    test_frame: pd.DataFrame,
    frame: pd.DataFrame,
    provenance: dict[str, dict],
) -> Path:
    """Huấn luyện và lưu một mô hình, giới hạn luồng tính toán để tiết kiệm RAM."""
    model = _build_estimator(model_name, X_train)
    started = time.perf_counter()
    with threadpool_limits(limits=1):
        model.fit(X_train, y_train)
    training_seconds = time.perf_counter() - started

    version_name = model_name
    figures_dir = RESULTS_DIR / version_name / "figures"
    with threadpool_limits(limits=1):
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
    probabilities = model.predict_proba(X_test)[
        :, list(model.classes_).index(1)
    ]
    predictions = pd.DataFrame(
        {
            "user_id": test_frame["user_id"].astype(str).to_numpy(),
            "source": test_frame["source"].astype(str).to_numpy(),
            "y_true": y_test.to_numpy(dtype="int8"),
            "y_proba": probabilities,
            "y_pred": model.predict(X_test).astype("int8"),
            "train_positive_rate": float(y_train.mean()),
        }
    )
    config = {
        "version": version_name,
        "model": model_name,
        "source": "duolingo",
        "mock": False,
        "seed": SEED,
        "recall_threshold": RECALL_THRESHOLD,
        "rows": len(frame),
        "users": int(frame["user_id"].nunique()),
        "train_rows": len(train_frame),
        "test_rows": len(test_frame),
        "train_positive_rate": float(y_train.mean()),
        "train_users": provenance["baseline"]["train_users"],
        "test_users": provenance["baseline"]["test_users"],
        "snapshot": provenance["baseline"]["snapshot"],
        "split_file": "splits/duolingo.json",
        "feature_version": "v2",
        "reference_run_ids": {
            version_key: value["run_id"]
            for version_key, value in provenance.items()
        },
        "model_parameters": MODEL_CONFIGS[model_name],
        "tuning": {
            "performed": False,
            "reason": "So sánh mô hình với tham số cố định, không tuning.",
        },
        "fit_execution": {
            "threadpool_limit": 1,
            "n_jobs": 1 if model_name == "xgboost" else None,
            "reason": "Giới hạn tài nguyên do máy có RAM thấp.",
        },
        "training_seconds": training_seconds,
        "git_commit": git_result.stdout.strip() if git_result.returncode == 0 else None,
        "library_versions": {
            "python": sys.version.split()[0],
            "numpy": version("numpy"),
            "pandas": version("pandas"),
            "scikit-learn": sklearn.__version__,
            "xgboost": version("xgboost"),
            "matplotlib": version("matplotlib"),
            "pyarrow": version("pyarrow"),
        },
    }
    feature_importance = pd.DataFrame(metrics["feature_importance"])
    run_dir = save_run(
        version=version_name,
        model_version=version_name,
        source="duolingo",
        result=metrics,
        config=config,
        features=_feature_spec(X_train),
        feature_importance=feature_importance,
        predictions=predictions,
        model=model,
        figures_dir=figures_dir,
        results_dir=RESULTS_DIR,
        models_dir=MODELS_DIR,
    )
    print(
        f"{model_name}: train={metrics['train']}, test={metrics['test']}, "
        f"fit={training_seconds:.2f}s"
    )
    print(f"{model_name} overfit: {metrics['overfit_note']}")
    print(f"{model_name} artifacts: {run_dir}")
    return run_dir


def train() -> list[Path]:
    """Huấn luyện hai mô hình trên cùng mẫu và split E1."""
    provenance, _ = _reference_runs()
    split_path = SPLITS_DIR / "duolingo.json"
    if not split_path.is_file():
        raise FileNotFoundError(
            f"Thiếu split đã đóng băng {split_path}; không tạo split mới."
        )

    frame = load_duolingo(seed=SEED)
    baseline = provenance["baseline"]
    if len(frame) != baseline["rows"]:
        raise ValueError("Số dòng mẫu hiện tại không khớp E1.")
    if Path(frame.attrs["snapshot"]).resolve() != Path(
        baseline["snapshot"]
    ).resolve():
        raise ValueError("Snapshot hiện tại không khớp E1.")
    if int(frame["user_id"].nunique()) != baseline["users"]:
        raise ValueError("Tập user hiện tại không khớp E1.")

    labeled = create_labels(frame, source="duolingo")
    train_frame, test_frame, split_metadata = split_by_user(
        labeled,
        source="duolingo",
        splits_dir=SPLITS_DIR,
    )
    if len(train_frame) != baseline["train_rows"] or len(test_frame) != baseline[
        "test_rows"
    ]:
        raise ValueError("Số dòng train/test khác E1; dừng để tránh split sai.")
    if len(split_metadata["train_user_ids"]) != baseline["train_users"]:
        raise ValueError("Số user train khác E1.")
    if len(split_metadata["test_user_ids"]) != baseline["test_users"]:
        raise ValueError("Số user test khác E1.")

    X_train = build_features_v2(train_frame)
    X_test = build_features_v2(test_frame)
    if set(X_train.columns) & FORBIDDEN_COLUMNS:
        raise ValueError("E2 features chứa trường bị cấm.")
    y_train = train_frame["label"].astype("int8")
    y_test = test_frame["label"].astype("int8")
    if y_train.nunique() != 2 or y_test.nunique() != 2:
        raise ValueError("Cả hai tập train và test phải chứa đủ hai lớp.")

    positive_rate = float(y_train.mean())
    print(
        f"Split cố định: train={len(train_frame):,}, test={len(test_frame):,}; "
        f"tỉ lệ lớp dương train={positive_rate:.4f}, test={y_test.mean():.4f}"
    )

    return [
        _train_one(
            model_name=model_name,
            X_train=X_train,
            y_train=y_train,
            X_test=X_test,
            y_test=y_test,
            train_frame=train_frame,
            test_frame=test_frame,
            frame=frame,
            provenance=provenance,
        )
        for model_name in ("logistic_regression", "xgboost")
    ]


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    train()
