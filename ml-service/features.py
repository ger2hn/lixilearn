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


def build_features_v2(frame: pd.DataFrame) -> pd.DataFrame:
    """Giữ đặc trưng E1 và thêm biến dẫn xuất chỉ từ lịch sử trước lượt."""
    features = build_features(frame)
    delta = features["delta"]
    history_seen = features["history_seen"]
    history_correct = features["history_correct"]
    if (delta < 0).any():
        raise ValueError("delta phải không âm để tính log1p(delta).")

    # Log nén độ lệch thời gian lớn nhưng vẫn chỉ dùng khoảng cách đã biết trước.
    features["log_delta"] = np.log1p(delta)
    # Tỉ lệ dựa trên số lần đúng trước lượt; lần đầu được đặt về 0 để tránh chia 0.
    features["historical_accuracy"] = history_correct.div(
        history_seen.where(history_seen.ne(0), np.nan)
    ).fillna(0.0)
    # Số sai là chênh lệch hai bộ đếm lịch sử đã có trước câu trả lời hiện tại.
    features["history_wrong"] = history_seen - history_correct
    # Tương tác giữa độ trễ và độ chính xác lịch sử, không chứa outcome lượt hiện tại.
    features["delta_x_historical_accuracy"] = (
        delta * features["historical_accuracy"]
    )
    return features


def categorical_feature_names(features: pd.DataFrame) -> list[str]:
    """Trả về các cột categorical cần mã hóa cho Random Forest."""
    return [
        column
        for column in ("learning_language", "ui_language")
        if column in features
    ]
