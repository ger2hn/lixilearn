import joblib
import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from features import build_features_v2


class FixtureModel:
    classes_ = np.array([0, 1])

    def predict_proba(self, features):
        positive = (
            features["historical_accuracy"].to_numpy() * 0.5
            + np.minimum(features["delta"].to_numpy(), 200) / 1000
            + features["isFirstSeen"].to_numpy() * 0.05
        )
        return np.column_stack((1 - positive, positive))


@pytest.fixture
def model_dir(tmp_path):
    model_dir = tmp_path / "model"
    model_dir.mkdir()
    joblib.dump(FixtureModel(), model_dir / "model.joblib")
    return model_dir


@pytest.fixture
def client(model_dir):
    with TestClient(create_app(model_dir)) as test_client:
        yield test_client


def _item(
    item_id="word_a",
    delta_seconds=60,
    seen=2,
    correct=1,
):
    return {
        "itemId": item_id,
        "deltaSeconds": delta_seconds,
        "itemSeenBefore": seen,
        "itemCorrectBefore": correct,
    }


def test_health_reports_loaded_model(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "modelVersion": "rf_tuned_app",
        "modelLoaded": True,
    }


def test_predict_accepts_valid_items_and_returns_probabilities(client):
    response = client.post("/predict", json={"items": [_item()]})

    assert response.status_code == 200
    body = response.json()
    assert body["modelVersion"] == "rf_tuned_app"
    assert body["predictions"][0]["itemId"] == "word_a"
    assert 0 <= body["predictions"][0]["probability"] <= 1


def test_predict_accepts_null_delta_for_first_seen_item(client):
    response = client.post(
        "/predict",
        json={
            "items": [
                _item(
                    item_id="first_seen",
                    delta_seconds=None,
                    seen=0,
                    correct=0,
                )
            ]
        },
    )

    assert response.status_code == 200
    assert response.json()["predictions"][0]["itemId"] == "first_seen"
    assert response.json()["predictions"][0]["probability"] == pytest.approx(0.05)


def test_predict_preserves_input_order(client):
    items = [
        _item(item_id="first", delta_seconds=None, seen=0, correct=0),
        _item(item_id="second", delta_seconds=20, seen=1, correct=1),
        _item(item_id="third", delta_seconds=100, seen=4, correct=1),
    ]

    response = client.post("/predict", json={"items": items})

    assert response.status_code == 200
    assert [
        item["itemId"] for item in response.json()["predictions"]
    ] == ["first", "second", "third"]


@pytest.mark.parametrize(
    "item",
    [
        _item(delta_seconds=-1),
        _item(seen=-1, correct=0),
        _item(seen=1, correct=2),
    ],
)
def test_predict_rejects_invalid_history_values(client, item):
    response = client.post("/predict", json={"items": [item]})

    assert response.status_code == 422


def test_predict_rejects_more_than_200_items(client):
    response = client.post(
        "/predict",
        json={"items": [_item(item_id=f"word_{index}") for index in range(201)]},
    )

    assert response.status_code == 422


def test_health_and_predict_report_missing_model(tmp_path):
    missing_model_dir = tmp_path / "missing"
    with TestClient(create_app(missing_model_dir)) as client:
        health = client.get("/health")
        prediction = client.post("/predict", json={"items": [_item()]})

    assert health.status_code == 200
    assert health.json()["modelLoaded"] is False
    assert health.json()["status"] == "model_unavailable"
    assert prediction.status_code == 503
    assert "python train_tuned_app.py" in prediction.json()["detail"]


def test_api_probability_matches_shared_feature_pipeline(client):
    items = [
        _item(item_id="first", delta_seconds=None, seen=0, correct=0),
        _item(item_id="seen", delta_seconds=60, seen=3, correct=2),
        _item(item_id="reviewed", delta_seconds=180, seen=5, correct=4),
    ]
    features = build_features_v2(pd.DataFrame.from_records(items))
    expected = FixtureModel().predict_proba(features)[:, 1]

    response = client.post("/predict", json={"items": items})
    actual = np.array(
        [item["probability"] for item in response.json()["predictions"]]
    )

    assert response.status_code == 200
    assert np.max(np.abs(actual - expected)) < 1e-9
