"""Xuất attempts Firestore/Emulator thành snapshot ẩn danh."""

import argparse
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

import firebase_admin
import pandas as pd
from firebase_admin import firestore

from config import SNAPSHOTS_DIR

ATTEMPT_FIELDS = [
    "skill",
    "gameType",
    "itemId",
    "itemType",
    "topic",
    "level",
    "correct",
    "score",
    "quality",
    "responseTimeMs",
    "hourOfDay",
    "dayOfWeek",
    "at",
    "isFirstSeen",
    "deltaSeconds",
    "itemSeenBefore",
    "itemCorrectBefore",
    "userAttemptsBefore",
    "userAccuracyBefore",
    "srsEaseBefore",
    "srsIntervalBefore",
    "overdueSeconds",
]


def export_snapshot(snapshot_date: str | None = None) -> Path:
    """Ghi reviews.parquet cùng manifest và không đưa uid gốc vào file."""
    date_value = snapshot_date or datetime.now(timezone.utc).date().isoformat()
    if datetime.strptime(date_value, "%Y-%m-%d").date().isoformat() != date_value:
        raise ValueError("Ngày snapshot phải theo định dạng YYYY-MM-DD.")
    output_dir = SNAPSHOTS_DIR / date_value
    parquet_path = output_dir / "reviews.parquet"
    manifest_path = output_dir / "manifest.json"
    if parquet_path.exists() or manifest_path.exists():
        raise FileExistsError(
            f"Snapshot {date_value} đã tồn tại; chọn ngày khác để không ghi đè."
        )

    project_id = (
        os.environ.get("GOOGLE_CLOUD_PROJECT")
        or os.environ.get("GCLOUD_PROJECT")
        or os.environ.get("FIREBASE_PROJECT_ID")
        or "demo-lixilearn"
    )
    app = firebase_admin.initialize_app(options={"projectId": project_id})
    client = firestore.client(app=app)
    rows = []
    users_seen = set()
    for user_document in client.collection("users").stream():
        anonymized_user_id = hashlib.sha256(
            user_document.id.encode("utf-8")
        ).hexdigest()
        for attempt_document in (
            user_document.reference.collection("attempts").stream()
        ):
            attempt = attempt_document.to_dict()
            rows.append(
                {
                    "user_id": anonymized_user_id,
                    **{field: attempt.get(field) for field in ATTEMPT_FIELDS},
                }
            )
            users_seen.add(anonymized_user_id)

    if not rows:
        raise ValueError(
            "Firestore không có attempts để xuất; snapshot rỗng sẽ không được tạo."
        )

    output_dir.mkdir(parents=True, exist_ok=False)
    frame = pd.DataFrame(rows, columns=["user_id", *ATTEMPT_FIELDS])
    frame["source"] = "app"
    frame.to_parquet(parquet_path, index=False)
    digest = hashlib.sha256(parquet_path.read_bytes()).hexdigest()
    manifest = {
        "date": date_value,
        "rows": len(frame),
        "users": len(users_seen),
        "sha256": digest,
        "mock": False,
    }
    manifest_path.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return parquet_path


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--date",
        help="Ngày UTC cho thư mục snapshot (YYYY-MM-DD), mặc định là hôm nay.",
    )
    args = parser.parse_args()
    path = export_snapshot(args.date)
    print(f"Đã xuất snapshot ẩn danh: {path}")


if __name__ == "__main__":
    main()
