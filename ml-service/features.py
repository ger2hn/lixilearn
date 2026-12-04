"""Đặc trưng thô dùng chung cho huấn luyện và dự đoán."""

import numpy as np
import pandas as pd

# Các trường của lượt hiện tại hoặc tín hiệu tương lai làm rò rỉ nhãn.
FORBIDDEN_COLUMNS = frozenset(
    {
        "p_recall",
        "session_seen",
        "session_correct",
        "correct",
        "quality",
        "responseTimeMs",
    }
)


def _first_available(frame: pd.DataFrame, names: tuple[str, ...]) -> pd.Series:
    candidates = [frame[name] for name in names if name in frame]
    if not candidates:
        return pd.Series(np.nan, index=frame.index, dtype="float64")
    values = candidates[0].copy()
    for candidate in candidates[1:]:
        values = values.where(values.notna(), candidate)
    return values


def _numeric(frame: pd.DataFrame, names: tuple[str, ...]) -> pd.Series:
    return pd.to_numeric(_first_available(frame, names), errors="coerce")


def build_features(frame: pd.DataFrame) -> pd.DataFrame:
    """Chuẩn hóa trường HLR và attempts thành các đặc trưng baseline."""
    if frame.empty:
        raise ValueError("Không thể tạo đặc trưng từ DataFrame rỗng.")

    delta_raw = _numeric(frame, ("delta", "deltaSeconds"))
    seen = _numeric(frame, ("history_seen", "itemSeenBefore"))
    history_correct = _numeric(frame, ("history_correct", "itemCorrectBefore"))
    first_seen = delta_raw.isna() | seen.fillna(0).eq(0)
    if "isFirstSeen" in frame:
        explicit_first_seen = frame["isFirstSeen"].fillna(False).astype(bool)
        first_seen = first_seen | explicit_first_seen

    features = pd.DataFrame(index=frame.index)
    features["delta"] = delta_raw.fillna(0).astype("float64")
    features["history_seen"] = seen.fillna(0).astype("float64")
    features["history_correct"] = history_correct.fillna(0).astype("float64")
    features["isFirstSeen"] = first_seen.astype("int8")

    sources = set(frame["source"].dropna().astype(str)) if "source" in frame else set()
    if sources == {"duolingo"}:
        for column in ("learning_language", "ui_language"):
            if column not in frame:
                raise ValueError(f"Dữ liệu Duolingo thiếu cột {column}.")
            features[column] = (
                frame[column].fillna("__missing__").astype(str)
            )

    if set(features.columns) & FORBIDDEN_COLUMNS:
        raise RuntimeError("Đặc trưng chứa trường bị cấm.")
    return features


def categorical_feature_names(features: pd.DataFrame) -> list[str]:
    """Trả về các cột categorical cần mã hóa cho Random Forest."""
    return [
        column
        for column in ("learning_language", "ui_language")
        if column in features
    ]
