"""Request and response models for the prediction API."""

from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator


class PredictionItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    itemId: str = Field(min_length=1)
    deltaSeconds: float | None = Field(ge=0, allow_inf_nan=False)
    itemSeenBefore: int = Field(ge=0)
    itemCorrectBefore: int = Field(ge=0)

    @model_validator(mode="after")
    def correct_count_must_not_exceed_seen_count(self) -> Self:
        if self.itemCorrectBefore > self.itemSeenBefore:
            raise ValueError("itemCorrectBefore cannot exceed itemSeenBefore")
        return self


class PredictionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    items: list[PredictionItem] = Field(max_length=200)


class PredictedItem(BaseModel):
    itemId: str
    probability: float = Field(ge=0, le=1, allow_inf_nan=False)


class PredictionResponse(BaseModel):
    modelVersion: Literal["rf_tuned_app"]
    predictions: list[PredictedItem]


class HealthResponse(BaseModel):
    status: Literal["ok", "model_unavailable"]
    modelVersion: Literal["rf_tuned_app"]
    modelLoaded: bool
