"""Load the app-compatible Random Forest and score request items."""

import os
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

from config import MODELS_DIR
from features import build_features_v2

MODEL_VERSION = "rf_tuned_app"
MODEL_FILENAME = "model.joblib"


class Predictor:
    def __init__(self, model: Any | None, model_path: Path) -> None:
        self.model = model
        self.model_path = model_path

    @classmethod
    def load(cls, model_dir: Path | None = None) -> "Predictor":
        if model_dir is None:
            configured_dir = os.environ.get("MODEL_DIR")
            model_dir = Path(configured_dir).expanduser() if configured_dir else (
                MODELS_DIR / MODEL_VERSION
            )

        model_path = model_dir / MODEL_FILENAME
        if not model_path.is_file():
            return cls(model=None, model_path=model_path)

        model = joblib.load(model_path)
        if not callable(getattr(model, "predict_proba", None)):
            raise TypeError(f"Model at {model_path} does not provide predict_proba.")
        return cls(model=model, model_path=model_path)

    @property
    def loaded(self) -> bool:
        return self.model is not None

    def predict(self, items: list[dict[str, Any]]) -> list[float]:
        if self.model is None:
            raise RuntimeError("The prediction model is not loaded.")
        if not items:
            return []

        features = build_features_v2(pd.DataFrame.from_records(items))
        classes = np.asarray(self.model.classes_)
        positive_indices = np.flatnonzero(classes == 1)
        if len(positive_indices) != 1:
            raise ValueError("The loaded model must have exactly one positive class (1).")

        probabilities = np.asarray(self.model.predict_proba(features), dtype="float64")
        if probabilities.shape != (len(items), len(classes)):
            raise ValueError("The model returned an unexpected probability matrix shape.")

        positive_probabilities = probabilities[:, positive_indices[0]]
        if (
            not np.isfinite(positive_probabilities).all()
            or (positive_probabilities < 0).any()
            or (positive_probabilities > 1).any()
        ):
            raise ValueError("The model returned probabilities outside [0, 1].")
        return positive_probabilities.tolist()
