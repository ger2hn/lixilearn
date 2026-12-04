"""Cấu hình dùng chung cho pipeline RF baseline."""

from pathlib import Path

SEED = 42
RECALL_THRESHOLD = 0.8
SAMPLE_SIZE = 500_000
CHUNK_SIZE = 200_000
TEST_SIZE = 0.2
GROUP_K_FOLDS = 5

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
SNAPSHOTS_DIR = DATA_DIR / "snapshots"
MOCK_DIR = DATA_DIR / "mock"
SPLITS_DIR = BASE_DIR / "splits"
RESULTS_DIR = BASE_DIR / "results"
MODELS_DIR = BASE_DIR / "models"
DUOLINGO_PATH = RAW_DIR / "settles.acl16.learning_traces.13m.csv.gz"
