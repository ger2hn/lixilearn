"""FastAPI endpoints for ranking learning items."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, status

from app.predictor import MODEL_VERSION, Predictor
from app.schemas import (
    HealthResponse,
    PredictedItem,
    PredictionRequest,
    PredictionResponse,
)


def create_app(model_dir: Path | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        application.state.predictor = Predictor.load(model_dir)
        yield

    application = FastAPI(title="LixiLearn ML Service", lifespan=lifespan)

    @application.get("/health", response_model=HealthResponse)
    def health(request: Request) -> HealthResponse:
        predictor: Predictor = request.app.state.predictor
        loaded = predictor.loaded
        return HealthResponse(
            status="ok" if loaded else "model_unavailable",
            modelVersion=MODEL_VERSION,
            modelLoaded=loaded,
        )

    @application.post("/predict", response_model=PredictionResponse)
    def predict(
        body: PredictionRequest,
        request: Request,
    ) -> PredictionResponse:
        predictor: Predictor = request.app.state.predictor
        if not predictor.loaded:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=(
                    f"Model {MODEL_VERSION} is missing at {predictor.model_path}. "
                    "From ml-service, train it with `python train_tuned_app.py`."
                ),
            )

        probabilities = predictor.predict(
            [item.model_dump() for item in body.items]
        )
        return PredictionResponse(
            modelVersion=MODEL_VERSION,
            predictions=[
                PredictedItem(itemId=item.itemId, probability=probability)
                for item, probability in zip(body.items, probabilities, strict=True)
            ],
        )

    return application


app = create_app()
