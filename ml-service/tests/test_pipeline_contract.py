import json

import numpy as np
import pandas as pd
import pytest
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from xgboost import XGBClassifier

from data import create_labels, split_by_user
from compare import (
    _experiment_for_run,
    _latest_run,
    _train_positive_rate,
    bootstrap_user_auc_difference,
    bootstrap_user_auc_intervals,
    calculate_threshold_metrics,
)
from evaluate import _feature_importance_frame, calculate_metrics
from features import FORBIDDEN_COLUMNS, build_features, build_features_v2
from train_classical_models import (
    _build_estimator,
    _latest_valid_run,
    _validate_provenance,
)
from train_tuned import _fold_indices, build_refined_grid, select_feature_version
from train_tuned_app import _e3_parameters, build_app_compatible_features


def test_duolingo_labels_use_configured_recall_threshold():
    rows = pd.DataFrame({"p_recall": [0.79, 0.8, 0.91]})

    labeled = create_labels(rows, source="duolingo", threshold=0.8)

    assert labeled["label"].tolist() == [0, 1, 1]
    assert "label" not in rows.columns


def test_app_labels_use_correct_without_thresholding():
    rows = pd.DataFrame({"correct": [True, False, 1, 0]})

    labeled = create_labels(rows, source="app", threshold=0.8)

    assert labeled["label"].tolist() == [1, 0, 1, 0]


def test_split_keeps_users_disjoint_and_reuses_saved_assignment(tmp_path):
    rows = pd.DataFrame(
        {
            "user_id": [f"user-{index}" for index in range(10) for _ in range(2)],
            "label": [index % 2 for index in range(10) for _ in range(2)],
        }
    )

    train, test, metadata = split_by_user(rows, source="app", splits_dir=tmp_path)
    train_again, test_again, metadata_again = split_by_user(
        rows.sample(frac=1, random_state=3), source="app", splits_dir=tmp_path
    )

    assert set(train["user_id"]).isdisjoint(test["user_id"])
    assert set(train["user_id"]) == set(train_again["user_id"])
    assert set(test["user_id"]) == set(test_again["user_id"])
    assert metadata == metadata_again


def test_split_fails_when_user_set_changes(tmp_path):
    rows = pd.DataFrame({"user_id": [f"user-{i}" for i in range(5)]})
    split_by_user(rows, source="app", splits_dir=tmp_path)

    with pytest.raises(ValueError, match="user_id"):
        split_by_user(
            pd.concat([rows, pd.DataFrame({"user_id": ["new-user"]})]),
            source="app",
            splits_dir=tmp_path,
        )


def test_features_normalize_app_aliases_and_exclude_leakage_fields():
    rows = pd.DataFrame(
        {
            "deltaSeconds": [None, 12.5],
            "itemSeenBefore": [0, 3],
            "itemCorrectBefore": [0, 2],
            "isFirstSeen": [True, False],
            "correct": [False, True],
            "quality": [1, 4],
            "responseTimeMs": [800, 900],
            "p_recall": [0.1, 0.9],
            "session_seen": [0, 1],
            "session_correct": [0, 1],
        }
    )

    features = build_features(rows)

    assert features["delta"].tolist() == [0.0, 12.5]
    assert features["history_seen"].tolist() == [0.0, 3.0]
    assert features["history_correct"].tolist() == [0.0, 2.0]
    assert features["isFirstSeen"].tolist() == [1, 0]
    assert set(features.columns).isdisjoint(FORBIDDEN_COLUMNS)
    assert not (set(FORBIDDEN_COLUMNS) & set(features.columns))


def test_v2_features_add_only_pre_response_history_derivations():
    rows = pd.DataFrame(
        {
            "delta": [None, 0.0, 9.0],
            "history_seen": [0, 0, 3],
            "history_correct": [0, 0, 2],
            "learning_language": ["en", "en", "fr"],
            "ui_language": ["en", "en", "en"],
            "p_recall": [0.2, 0.9, 0.8],
            "session_seen": [0, 1, 2],
            "session_correct": [0, 1, 1],
        }
    )
    rows["source"] = "duolingo"

    baseline = build_features(rows)
    version_two = build_features_v2(rows)

    assert version_two[baseline.columns].equals(baseline)
    assert version_two["log_delta"].tolist() == pytest.approx(
        [0.0, 0.0, np.log1p(9.0)]
    )
    assert version_two["historical_accuracy"].tolist() == pytest.approx(
        [0.0, 0.0, 2 / 3]
    )
    assert version_two["history_wrong"].tolist() == [0.0, 0.0, 1.0]
    assert version_two["delta_x_historical_accuracy"].tolist() == pytest.approx(
        [0.0, 0.0, 6.0]
    )
    assert set(version_two.columns).isdisjoint(FORBIDDEN_COLUMNS)


def test_v2_features_work_with_app_aliases_and_zero_history():
    rows = pd.DataFrame(
        {
            "deltaSeconds": [None, 30.0],
            "itemSeenBefore": [0, 2],
            "itemCorrectBefore": [0, 2],
            "isFirstSeen": [True, False],
            "source": ["app", "app"],
            "correct": [False, True],
            "quality": [1, 4],
            "responseTimeMs": [800, 900],
        }
    )

    features = build_features_v2(rows)

    assert features["historical_accuracy"].tolist() == pytest.approx([0.0, 1.0])
    assert features["history_wrong"].tolist() == [0.0, 0.0]
    assert features["delta_x_historical_accuracy"].tolist() == [0.0, 30.0]
    assert set(features.columns).isdisjoint(FORBIDDEN_COLUMNS)


def test_e3b_features_keep_e2_history_without_language_columns():
    rows = pd.DataFrame(
        {
            "delta": [None, 12.0],
            "history_seen": [0, 3],
            "history_correct": [0, 2],
            "isFirstSeen": [True, False],
            "learning_language": ["en", "fr"],
            "ui_language": ["en", "en"],
            "source": ["duolingo", "duolingo"],
            "correct": [False, True],
            "quality": [1, 4],
            "responseTimeMs": [500, 700],
        }
    )

    features = build_app_compatible_features(rows)

    assert tuple(features.columns) == (
        "delta",
        "history_seen",
        "history_correct",
        "isFirstSeen",
        "log_delta",
        "historical_accuracy",
        "history_wrong",
        "delta_x_historical_accuracy",
    )
    assert features["historical_accuracy"].tolist() == pytest.approx([0.0, 2 / 3])
    assert features["history_wrong"].tolist() == [0.0, 1.0]
    assert set(features.columns).isdisjoint({"learning_language", "ui_language"})
    assert set(features.columns).isdisjoint(FORBIDDEN_COLUMNS)


def test_e3b_reuses_saved_e3_parameters_and_limits_fit_workers():
    config = {
        "tuning": {
            "grid_search": {
                "best_params": {
                    "classifier__max_depth": 10,
                    "classifier__min_samples_leaf": 4,
                    "classifier__max_features": "log2",
                    "classifier__class_weight": None,
                }
            },
            "final_model_parameters": {
                "max_depth": 10,
                "min_samples_leaf": 4,
                "max_features": "log2",
                "class_weight": None,
                "random_state": 42,
                "n_estimators": 100,
                "n_jobs": -1,
            },
        }
    }

    assert _e3_parameters(config) == {
        "max_depth": 10,
        "min_samples_leaf": 4,
        "max_features": "log2",
        "class_weight": None,
        "random_state": 42,
        "n_estimators": 100,
        "n_jobs": 1,
    }


def test_metrics_include_pr_auc_and_negative_class_f1():
    metrics = calculate_metrics(
        y_true=np.array([0, 0, 1, 1]),
        y_pred=np.array([0, 1, 1, 1]),
        y_proba=np.array([0.1, 0.6, 0.7, 0.9]),
    )

    assert metrics["pr_auc"] is not None
    assert metrics["f1_negative"] == pytest.approx(2 / 3)


def test_comparison_metrics_recompute_predictions_at_each_threshold():
    truth = np.array([0, 0, 1, 1])
    probabilities = np.array([0.1, 0.7, 0.5, 0.9])

    default = calculate_threshold_metrics(truth, probabilities, threshold=0.5)
    train_rate = calculate_threshold_metrics(truth, probabilities, threshold=0.8)

    assert default["accuracy"] == pytest.approx(0.75)
    assert default["f1_positive"] == pytest.approx(0.8)
    assert default["f1_negative"] == pytest.approx(2 / 3)
    assert default["balanced_accuracy"] == pytest.approx(0.75)
    assert default["roc_auc"] == pytest.approx(0.75)
    assert train_rate["recall"] == pytest.approx(0.5)
    assert train_rate["precision"] == pytest.approx(1.0)


def test_train_positive_rate_uses_saved_class_distribution():
    metrics = {"train": {"class_distribution": {"0": 65, "1": 35}}}

    assert _train_positive_rate({}, metrics) == pytest.approx(0.35)
    assert _train_positive_rate({"train_positive_rate": 0.42}, metrics) == pytest.approx(
        0.42
    )


def test_comparison_run_selection_and_experiment_lookup_use_exact_run_id(tmp_path):
    runs_dir = tmp_path / "baseline" / "runs"
    records = [
        ("20260101T000000Z_duolingo", "duolingo", False),
        ("20260102T000000Z_duolingo", "duolingo", False),
        ("20260103T000000Z_duolingo", "duolingo", True),
        ("20260104T000000Z_app", "app", False),
    ]
    for run_id, source, mock in records:
        run_dir = runs_dir / run_id
        run_dir.mkdir(parents=True)
        (run_dir / "config.json").write_text(
            json.dumps(
                {
                    "run_id": run_id,
                    "source": source,
                    "mock": mock,
                    "started_at": run_id[:16],
                }
            ),
            encoding="utf-8",
        )
        (run_dir / "metrics.json").write_text("{}", encoding="utf-8")
        pd.DataFrame(
            {
                "user_id": ["u1"],
                "source": ["duolingo"],
                "y_true": [1],
                "y_proba": [0.8],
                "y_pred": [1],
            }
        ).to_csv(run_dir / "predictions_test.csv", index=False)

    run_id, run_dir, config = _latest_run(tmp_path, "baseline")
    experiment = _experiment_for_run(
        [
            {
                "run_id": "20260101T000000Z_duolingo",
                "version": "baseline",
                "source": "duolingo",
                "mock": "False",
            },
            {
                "run_id": "20260102T000000Z_duolingo",
                "version": "baseline",
                "source": "duolingo",
                "mock": "False",
            },
        ],
        run_id,
        "baseline",
    )

    assert run_id == "20260102T000000Z_duolingo"
    assert run_dir.name == run_id
    assert config["mock"] is False
    assert experiment["run_id"] == run_id


def test_user_bootstrap_auc_intervals_are_reproducible():
    users = np.repeat(["a", "b", "c", "d"], 2)
    truth = np.array([0, 0, 0, 1, 1, 1, 1, 0])
    probabilities = np.array([0.1, 0.2, 0.4, 0.6, 0.8, 0.9, 0.3, 0.7])

    first = bootstrap_user_auc_intervals(
        users, truth, {"model": probabilities}, n_resamples=25, seed=42
    )
    second = bootstrap_user_auc_intervals(
        users, truth, {"model": probabilities}, n_resamples=25, seed=42
    )

    assert first == second
    assert 0.0 <= first["model"]["roc_auc"][0] <= first["model"]["roc_auc"][1] <= 1.0
    assert 0.0 <= first["model"]["pr_auc"][0] <= first["model"]["pr_auc"][1] <= 1.0


def test_paired_user_bootstrap_auc_difference_is_reproducible():
    users = np.repeat(["a", "b", "c", "d"], 2)
    truth = np.array([0, 1, 0, 1, 0, 1, 0, 1])
    probabilities_a = np.array([0.1, 0.9, 0.2, 0.8, 0.3, 0.7, 0.4, 0.6])
    probabilities_b = np.array([0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6])

    first = bootstrap_user_auc_difference(
        users, truth, probabilities_a, probabilities_b, n_resamples=25, seed=42
    )
    second = bootstrap_user_auc_difference(
        users, truth, probabilities_a, probabilities_b, n_resamples=25, seed=42
    )

    assert first == second
    assert first["roc_auc"]["observed_difference"] > 0
    assert first["pr_auc"]["observed_difference"] > 0
    assert first["roc_auc"]["valid_resamples"] > 0


@pytest.mark.parametrize(
    ("classifier", "expected"),
    [
        (type("Forest", (), {"feature_importances_": np.array([0.2, 0.8])})(), [0.2, 0.8]),
        (type("Linear", (), {"coef_": np.array([[-2.0, 3.0]])})(), [2.0, 3.0]),
    ],
)
def test_feature_importance_supports_tree_and_linear_models(classifier, expected):
    class Preprocessor:
        def get_feature_names_out(self):
            return np.array(["feature_a", "feature_b"])

    model = type(
        "Model",
        (),
        {"named_steps": {"classifier": classifier, "preprocessor": Preprocessor()}},
    )()

    importance = _feature_importance_frame(model)

    assert importance["feature"].tolist() == ["feature_b", "feature_a"]
    assert importance["importance"].tolist() == sorted(expected, reverse=True)


def test_additional_estimators_use_e2_preprocessing_and_single_worker():
    features = pd.DataFrame(
        {
            "delta": [0.0, 1.0],
            "historical_accuracy": [0.0, 1.0],
            "learning_language": ["en", "fr"],
            "ui_language": ["en", "en"],
        }
    )

    logistic = _build_estimator("logistic_regression", features)
    xgboost = _build_estimator("xgboost", features)

    assert isinstance(logistic, Pipeline)
    assert isinstance(
        {
            name: transformer
            for name, transformer, _ in logistic.named_steps[
                "preprocessor"
            ].transformers
        }["numeric"],
        StandardScaler,
    )
    assert isinstance(
        {
            name: transformer
            for name, transformer, _ in logistic.named_steps[
                "preprocessor"
            ].transformers
        }["categorical"],
        OneHotEncoder,
    )
    assert isinstance(logistic.named_steps["classifier"], LogisticRegression)
    assert isinstance(xgboost.named_steps["classifier"], XGBClassifier)
    assert xgboost.named_steps["classifier"].n_jobs == 1


def test_latest_valid_run_ignores_mock_and_other_sources(tmp_path):
    runs_dir = tmp_path / "baseline" / "runs"
    candidates = [
        ("20260101T000000Z_duolingo", "duolingo", False),
        ("20260102T000000Z_duolingo", "duolingo", False),
        ("20260103T000000Z_duolingo", "duolingo", True),
        ("20260104T000000Z_app", "app", False),
    ]
    for run_id, source, mock in candidates:
        run_dir = runs_dir / run_id
        run_dir.mkdir(parents=True)
        (run_dir / "config.json").write_text(
            json.dumps(
                {
                    "run_id": run_id,
                    "source": source,
                    "mock": mock,
                    "started_at": run_id[:16],
                }
            ),
            encoding="utf-8",
        )
        (run_dir / "metrics.json").write_text("{}", encoding="utf-8")

    config, run_dir = _latest_valid_run(tmp_path, "baseline")

    assert config["run_id"] == "20260102T000000Z_duolingo"
    assert run_dir.name == config["run_id"]


def test_provenance_accepts_windows_and_posix_split_paths(tmp_path):
    configs = {
        version: {
            "source": "duolingo",
            "mock": False,
            "rows": 500_000,
            "users": 75_521,
            "seed": 42,
            "recall_threshold": 0.8,
            "train_rows": 400_000,
            "test_rows": 100_000,
            "train_users": 60_000,
            "test_users": 15_521,
            "snapshot": str(tmp_path / "reviews.csv.gz"),
            "split_file": split_file,
        }
        for version, split_file in (
            ("baseline", "splits\\duolingo.json"),
            ("rf_feature_engineering", "splits/duolingo.json"),
            ("rf_tuned", "splits/duolingo.json"),
        )
    }

    _validate_provenance(configs)


def test_e3_feature_selection_uses_cv_scores_and_prefers_e1_on_tie():
    assert select_feature_version({"E1": 0.81, "E2": 0.83}) == "E2"
    assert select_feature_version({"E1": 0.83, "E2": 0.81}) == "E1"
    assert select_feature_version({"E1": 0.83, "E2": 0.83}) == "E1"


def test_e3_refined_grid_stays_near_random_search_best_params():
    best = {
        "classifier__max_depth": 20,
        "classifier__min_samples_leaf": 2,
        "classifier__max_features": "sqrt",
        "classifier__class_weight": "balanced",
    }

    grid = build_refined_grid(best)

    assert len(grid) == 5
    assert grid[0] == {key: [value] for key, value in best.items()}
    assert all(set(candidate) == set(best) for candidate in grid)
    assert all(len(values) == 1 for candidate in grid for values in candidate.values())


def test_e3_group_kfold_keeps_users_disjoint():
    groups = pd.Series(["a", "a", "b", "c", "c", "d", "e", "f"])

    folds = _fold_indices(groups)

    for train_indices, validation_indices in folds:
        assert set(groups.iloc[train_indices]).isdisjoint(
            set(groups.iloc[validation_indices])
        )
