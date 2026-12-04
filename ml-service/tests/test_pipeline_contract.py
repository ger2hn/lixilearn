import pandas as pd
import pytest

from data import create_labels, split_by_user
from features import FORBIDDEN_COLUMNS, build_features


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
