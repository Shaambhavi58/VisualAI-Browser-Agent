from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class ActivityEventCreate(BaseModel):
    eventType: str = Field(
        min_length=1,
        max_length=50,
    )
    pageUrl: HttpUrl
    pageTitle: str | None = Field(
        default=None,
        max_length=500,
    )
    timestamp: datetime
    tabId: int | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class ActivityEventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    event_type: str
    page_url: str
    page_title: str | None
    tab_id: int | None
    event_timestamp: datetime
    received_at: datetime
    metadata: dict[str, Any]


class ActivityEventList(BaseModel):
    total: int
    events: list[ActivityEventRead]


class HealthResponse(BaseModel):
    status: str
    database: str


class ScreenAnalysisRequest(BaseModel):
    imageData: str = Field(
        min_length=100,
        description="JPEG or PNG data URL",
    )
    pageUrl: HttpUrl
    pageTitle: str | None = Field(
        default=None,
        max_length=500,
    )
    capturedAt: datetime


class ScreenAnalysisResponse(BaseModel):
    summary: str
    activity: str
    page_type: str
    visible_elements: list[str]
    sensitive_content_detected: bool
    confidence: float = Field(ge=0, le=1)
    model: str
