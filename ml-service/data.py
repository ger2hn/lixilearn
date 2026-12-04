"""Đọc dữ liệu, tạo nhãn và chia tập theo người học."""

import json
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.model_selection import GroupShuffleSplit

from config import (
    CHUNK_SIZE,
    DUOLINGO_PATH,
    MOCK_DIR,
    RECALL_THRESHOLD,
    SAMPLE_SIZE,
    SEED,
    SNAPSHOTS_DIR,
    TEST_SIZE,
)

DUOLINGO_COLUMNS = [
    "p_recall",
    "delta",
    "user_id",
    "learning_language",
    "ui_language",
    "history_seen",
    "history_correct",
]


def load_duolingo(
    path: Path = DUOLINGO_PATH,
    sample_size: int = SAMPLE_SIZE,
    chunksize: int = CHUNK_SIZE,
    seed: int = SEED,
) -> pd.DataFrame:
    """Lấy mẫu ngẫu nhiên cố định bằng cách đọc từng chunk."""
    if not path.is_file():
        raise FileNotFoundError(
            f"Không tìm thấy {path}. Hãy đặt settles.acl16.learning_traces.13m.csv.gz "
            "vào ml-service/data/raw/ rồi chạy lại; không tải lại trong pipeline."
        )
    if sample_size < 1 or chunksize < 1:
        raise ValueError("sample_size và chunksize phải lớn hơn 0.")

    rng = np.random.default_rng(seed)
    sample = pd.DataFrame()
    rows_scanned = 0
    for chunk in pd.read_csv(
        path,
        compression="gzip",
        usecols=DUOLINGO_COLUMNS,
        chunksize=chunksize,
    ):
        rows_scanned += len(chunk)
        chunk = chunk.copy()
        chunk["_sample_key"] = rng.random(len(chunk))
        if not sample.empty:
            chunk = pd.concat([sample, chunk], ignore_index=True)
        if len(chunk) > sample_size:
            keep = np.argpartition(chunk["_sample_key"].to_numpy(), sample_size - 1)[
                :sample_size
            ]
            sample = chunk.iloc[keep].reset_index(drop=True)
        else:
            sample = chunk.reset_index(drop=True)

    if sample.empty:
        raise ValueError(f"Tệp Duolingo không có dòng dữ liệu: {path}")
    sample = sample.drop(columns="_sample_key")
    sample["source"] = "duolingo"
    if sample["user_id"].isna().any():
        raise ValueError("Dữ liệu Duolingo có user_id bị thiếu.")
    sample["user_id"] = sample["user_id"].astype(str)
    sample.attrs["rows_scanned"] = rows_scanned
    sample.attrs["snapshot"] = str(path)
    return sample


def load_app_data() -> tuple[pd.DataFrame, dict[str, Any]]:
    """Đọc snapshot app mới nhất, hoặc dữ liệu giả nếu chưa có snapshot."""
    snapshot_dirs = sorted(
        (path for path in SNAPSHOTS_DIR.glob("*") if path.is_dir()),
        reverse=True,
    )
    for directory in snapshot_dirs:
        parquet_path = directory / "reviews.parquet"
        manifest_path = directory / "manifest.json"
        if parquet_path.is_file():
            manifest = (
                json.loads(manifest_path.read_text(encoding="utf-8"))
                if manifest_path.is_file()
                else {}
            )
            frame = pd.read_parquet(parquet_path)
            frame["source"] = "app"
            if frame["user_id"].isna().any():
                raise ValueError(f"Snapshot app có user_id bị thiếu: {parquet_path}")
            frame["user_id"] = frame["user_id"].astype(str)
            return frame, {
                "snapshot": str(parquet_path),
                "mock": bool(manifest.get("mock", False)),
            }

    mock_path = MOCK_DIR / "attempts.parquet"
    mock_manifest = MOCK_DIR / "manifest.json"
    if mock_path.is_file() and mock_manifest.is_file():
        manifest = json.loads(mock_manifest.read_text(encoding="utf-8"))
        if manifest.get("mock") is not True:
            raise ValueError(f"Mock manifest phải ghi mock=true: {mock_manifest}")
        frame = pd.read_parquet(mock_path)
        frame["source"] = "app"
        if frame["user_id"].isna().any():
            raise ValueError(f"Logs giả có user_id bị thiếu: {mock_path}")
        frame["user_id"] = frame["user_id"].astype(str)
        return frame, {"snapshot": str(mock_path), "mock": True}

    raise FileNotFoundError(
        "Chưa có snapshot app hoặc logs giả. Chạy python generate_mock_logs.py "
        "để tạo logs thử nghiệm, hoặc thêm snapshot vào ml-service/data/snapshots/."
    )


def load_dataset(source: str) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Đọc một hoặc cả hai nguồn dữ liệu."""
    if source == "duolingo":
        frame = load_duolingo()
        return frame, {
            "snapshot": frame.attrs.get("snapshot"),
            "rows_scanned": frame.attrs.get("rows_scanned"),
            "duolingo_sample_rows": len(frame),
            "mock": False,
        }
    if source == "app":
        return load_app_data()
    if source == "both":
        duolingo = load_duolingo()
        app, app_metadata = load_app_data()
        combined = pd.concat([duolingo, app], ignore_index=True, sort=False)
        return combined, {
            "snapshot": {
                "duolingo": duolingo.attrs.get("snapshot"),
                "app": app_metadata["snapshot"],
            },
            "rows_scanned": duolingo.attrs.get("rows_scanned"),
            "duolingo_sample_rows": len(duolingo),
            "mock": app_metadata["mock"],
        }
    raise ValueError("source phải là 'duolingo', 'app' hoặc 'both'.")


def _binary_labels(values: pd.Series, column_name: str) -> pd.Series:
    """Chuyển nhãn boolean/0-1 sang số nguyên và từ chối giá trị lạ."""
    normalized = values.map(lambda value: str(value).strip().lower())
    mapped = normalized.map(
        {"true": 1, "false": 0, "1": 1, "1.0": 1, "0": 0, "0.0": 0}
    )
    if mapped.isna().any():
        raise ValueError(f"Cột {column_name} chỉ được chứa boolean hoặc 0/1.")
    return mapped.astype("int8")


def create_labels(
    frame: pd.DataFrame,
    source: str,
    threshold: float = RECALL_THRESHOLD,
) -> pd.DataFrame:
    """Tạo nhãn app từ correct hoặc nhãn Duolingo từ p_recall."""
    labeled = frame.copy()
    if source == "duolingo":
        if "p_recall" not in labeled:
            raise ValueError("Dữ liệu Duolingo cần cột p_recall.")
        probabilities = pd.to_numeric(labeled["p_recall"], errors="coerce")
        if probabilities.isna().any() or not probabilities.between(0, 1).all():
            raise ValueError("p_recall phải là số hữu hạn trong khoảng [0, 1].")
        labeled["label"] = probabilities.ge(threshold).astype("int8")
    elif source == "app":
        if "correct" not in labeled:
            raise ValueError("Dữ liệu app cần cột correct.")
        labeled["label"] = _binary_labels(labeled["correct"], "correct")
    else:
        raise ValueError("Tạo nhãn cần source='app' hoặc source='duolingo'.")
    return labeled


def split_by_user(
    frame: pd.DataFrame,
    source: str,
    splits_dir: Path,
    test_size: float = TEST_SIZE,
    seed: int = SEED,
) -> tuple[pd.DataFrame, pd.DataFrame, dict[str, Any]]:
    """Tạo hoặc đọc lại phân chia user cố định, không cho user giao nhau."""
    if "user_id" not in frame or frame["user_id"].isna().any():
        raise ValueError("Dữ liệu cần user_id không rỗng để chia theo người học.")
    users = set(frame["user_id"].astype(str))
    if len(users) < 2:
        raise ValueError("Cần ít nhất hai user_id để tạo train/test split.")

    split_path = splits_dir / f"{source}.json"
    splits_dir.mkdir(parents=True, exist_ok=True)
    if split_path.exists():
        metadata = json.loads(split_path.read_text(encoding="utf-8"))
        expected_users = set(metadata["train_user_ids"]) | set(
            metadata["test_user_ids"]
        )
        if users != expected_users:
            raise ValueError(
                f"Tập user_id của dữ liệu không khớp {split_path}; "
                "không tự tạo lại split để giữ tính so sánh giữa các phiên bản."
            )
        train_users = set(metadata["train_user_ids"])
        test_users = set(metadata["test_user_ids"])
        if train_users & test_users or train_users | test_users != users:
            raise ValueError(f"Split không hợp lệ trong {split_path}.")
    else:
        splitter = GroupShuffleSplit(
            n_splits=1,
            test_size=test_size,
            random_state=seed,
        )
        train_indices, test_indices = next(
            splitter.split(frame, groups=frame["user_id"].astype(str))
        )
        train_users = set(frame.iloc[train_indices]["user_id"].astype(str))
        test_users = set(frame.iloc[test_indices]["user_id"].astype(str))
        if train_users & test_users:
            raise RuntimeError("GroupShuffleSplit đã tạo user giao nhau.")
        metadata = {
            "source": source,
            "seed": seed,
            "test_size": test_size,
            "train_user_ids": sorted(train_users),
            "test_user_ids": sorted(test_users),
        }
        split_path.write_text(
            json.dumps(metadata, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )

    train_mask = frame["user_id"].astype(str).isin(train_users)
    test_mask = frame["user_id"].astype(str).isin(test_users)
    return (
        frame.loc[train_mask].copy(),
        frame.loc[test_mask].copy(),
        metadata,
    )
