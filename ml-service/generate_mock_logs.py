"""Sinh attempts giả để kiểm tra pipeline; không dùng làm kết quả thực nghiệm."""

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from config import MOCK_DIR, SEED


def generate_mock_logs(
    users: int = 40,
    attempts_per_user: int = 50,
    seed: int = SEED,
    output_dir: Path = MOCK_DIR,
) -> Path:
    """Tạo attempts tổng hợp có cùng trường với log app."""
    if users < 2 or attempts_per_user < 1:
        raise ValueError("Cần ít nhất 2 users và 1 attempt mỗi user.")

    rng = np.random.default_rng(seed)
    rows = []
    start = pd.Timestamp("2024-01-01T00:00:00Z")
    for user_number in range(users):
        user_id = f"mock-user-{user_number:04d}"
        item_state: dict[str, list[int]] = {}
        user_correct = 0
        for attempt_number in range(attempts_per_user):
            item_number = int(rng.integers(0, 20))
            item_id = f"mock-word-{item_number:03d}"
            history = item_state.setdefault(item_id, [])
            item_seen_before = len(history)
            item_correct_before = sum(history)
            accuracy_before = (
                user_correct / attempt_number if attempt_number else 0.0
            )
            probability = min(0.9, 0.45 + 0.3 * accuracy_before)
            correct = bool(rng.random() < probability)
            delta = (
                None
                if item_seen_before == 0
                else int(rng.integers(300, 86_400))
            )
            timestamp = start + pd.to_timedelta(user_number, unit="D")
            timestamp += pd.to_timedelta(attempt_number * 3, unit="min")
            rows.append(
                {
                    "user_id": user_id,
                    "skill": "vocabulary",
                    "gameType": "multiple_choice",
                    "itemId": item_id,
                    "itemType": "word",
                    "topic": "mock-topic",
                    "level": "A1",
                    "correct": correct,
                    "score": int(correct),
                    "quality": 4 if correct else 1,
                    "responseTimeMs": int(rng.integers(800, 8_000)),
                    "hourOfDay": int(timestamp.hour),
                    "dayOfWeek": int(timestamp.dayofweek),
                    "at": timestamp,
                    "isFirstSeen": item_seen_before == 0,
                    "deltaSeconds": delta,
                    "itemSeenBefore": item_seen_before,
                    "itemCorrectBefore": item_correct_before,
                    "userAttemptsBefore": attempt_number,
                    "userAccuracyBefore": accuracy_before,
                    "srsEaseBefore": 2.5,
                    "srsIntervalBefore": item_seen_before * 2,
                    "overdueSeconds": None,
                }
            )
            history.append(int(correct))
            user_correct += int(correct)

    output_dir.mkdir(parents=True, exist_ok=True)
    parquet_path = output_dir / "attempts.parquet"
    frame = pd.DataFrame(rows)
    frame.to_parquet(parquet_path, index=False)
    manifest = {
        "mock": True,
        "seed": seed,
        "rows": len(frame),
        "users": users,
        "attempts_per_user": attempts_per_user,
        "schema": "Firestore users/{uid}/attempts",
        "warning": "Dữ liệu tổng hợp chỉ dùng kiểm tra pipeline, không báo cáo.",
    }
    (output_dir / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return parquet_path


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--users", type=int, default=40)
    parser.add_argument("--attempts-per-user", type=int, default=50)
    parser.add_argument("--seed", type=int, default=SEED)
    parser.add_argument("--output-dir", type=Path, default=MOCK_DIR)
    args = parser.parse_args()
    path = generate_mock_logs(
        users=args.users,
        attempts_per_user=args.attempts_per_user,
        seed=args.seed,
        output_dir=args.output_dir,
    )
    print(f"Đã tạo dữ liệu GIẢ tại {path}; manifest ghi mock=true.")


if __name__ == "__main__":
    main()
