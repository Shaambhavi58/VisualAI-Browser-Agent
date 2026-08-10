import os
from collections.abc import Generator

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .database import Base, engine, get_database
from .models import ActivityEvent
from .schemas import (
    ActivityEventCreate,
    ActivityEventList,
    ActivityEventRead,
    HealthResponse,
)


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="VisualAI Browser Agent API",
    description="Receives privacy-safe browser activity events.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-API-Key"],
)


def verify_api_key(
    x_api_key: str | None = Header(default=None),
) -> None:
    expected_key = os.getenv(
        "API_KEY",
        "visualai-development-key",
    )

    if x_api_key != expected_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key",
        )


def serialize_event(event: ActivityEvent) -> ActivityEventRead:
    return ActivityEventRead(
        id=event.id,
        event_type=event.event_type,
        page_url=event.page_url,
        page_title=event.page_title,
        tab_id=event.tab_id,
        event_timestamp=event.event_timestamp,
        received_at=event.received_at,
        metadata=event.event_metadata,
    )


@app.get("/", tags=["System"])
def root() -> dict[str, str]:
    return {
        "name": "VisualAI Browser Agent API",
        "docs": "/docs",
    }


@app.get(
    "/health",
    response_model=HealthResponse,
    tags=["System"],
)
def health_check(
    database: Session = Depends(get_database),
) -> HealthResponse:
    database.execute(select(1))

    return HealthResponse(
        status="healthy",
        database="connected",
    )


@app.post(
    "/api/v1/events",
    response_model=ActivityEventRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_api_key)],
    tags=["Activity"],
)
def create_activity_event(
    payload: ActivityEventCreate,
    database: Session = Depends(get_database),
) -> ActivityEventRead:
    event = ActivityEvent(
        event_type=payload.eventType,
        page_url=str(payload.pageUrl),
        page_title=payload.pageTitle,
        tab_id=payload.tabId,
        event_timestamp=payload.timestamp,
        event_metadata=payload.metadata,
    )

    database.add(event)
    database.commit()
    database.refresh(event)

    return serialize_event(event)


@app.get(
    "/api/v1/events",
    response_model=ActivityEventList,
    dependencies=[Depends(verify_api_key)],
    tags=["Activity"],
)
def list_activity_events(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    event_type: str | None = Query(default=None),
    database: Session = Depends(get_database),
) -> ActivityEventList:
    query = select(ActivityEvent)
    count_query = select(func.count(ActivityEvent.id))

    if event_type:
        query = query.where(
            ActivityEvent.event_type == event_type
        )
        count_query = count_query.where(
            ActivityEvent.event_type == event_type
        )

    events = database.scalars(
        query
        .order_by(ActivityEvent.event_timestamp.desc())
        .offset(offset)
        .limit(limit)
    ).all()

    total = database.scalar(count_query) or 0

    return ActivityEventList(
        total=total,
        events=[serialize_event(event) for event in events],
    )


from .schemas import ScreenAnalysisRequest, ScreenAnalysisResponse
from .vision import analyze_browser_screen


@app.post(
    "/api/v1/vision/analyze",
    response_model=ScreenAnalysisResponse,
    dependencies=[Depends(verify_api_key)],
    tags=["Vision AI"],
)
def analyze_screen(
    payload: ScreenAnalysisRequest,
) -> ScreenAnalysisResponse:
    result = analyze_browser_screen(
        image_data=payload.imageData,
        page_url=str(payload.pageUrl),
        page_title=payload.pageTitle,
    )

    return ScreenAnalysisResponse(**result)
