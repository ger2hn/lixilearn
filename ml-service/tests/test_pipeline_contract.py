import numpy as np
import pandas as pd
import pytest

from data import create_labels, split_by_user
from evaluate import calculate_metrics
from features import FORBIDDEN_COLUMNS, build_features, build_features_v2
from train_tuned import _fold_indices, build_refined_grid, select_feature_version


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


def test_metrics_include_pr_auc_and_negative_class_f1():
    metrics = calculate_metrics(
        y_true=np.array([0, 0, 1, 1]),
        y_pred=np.array([0, 1, 1, 1]),
        y_proba=np.array([0.1, 0.6, 0.7, 0.9]),
    )

    assert metrics["pr_auc"] is not None
    assert metrics["f1_negative"] == pytest.approx(2 / 3)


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
