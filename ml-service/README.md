# ML Service

## FastAPI prediction API

Run these commands from `ml-service`:

```powershell
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

The API loads `models/rf_tuned_app/model.joblib` once at startup. Set `MODEL_DIR` to
another directory containing `model.joblib` to override that location:

```powershell
$env:MODEL_DIR = "D:\path\to\models\rf_tuned_app"
```

If the model is missing, `GET /health` reports `modelLoaded: false` and `POST /predict`
returns HTTP 503. From `ml-service`, train the app-compatible model with:

```powershell
python train_tuned_app.py
```

The API accepts up to 200 items. Use `deltaSeconds: null` for a first-seen item.
Predictions keep the input order and return the probability for the positive class.
These scores are intended to rank learning items, not to be interpreted as calibrated
absolute probabilities; the model was trained using Duolingo data and a proxy label.

```powershell
curl.exe http://127.0.0.1:8000/health

curl.exe --% -X POST http://127.0.0.1:8000/predict -H "Content-Type: application/json" -d "{\"items\":[{\"itemId\":\"word_example\",\"deltaSeconds\":null,\"itemSeenBefore\":0,\"itemCorrectBefore\":0},{\"itemId\":\"another_word\",\"deltaSeconds\":3600,\"itemSeenBefore\":3,\"itemCorrectBefore\":2}]}"
```
