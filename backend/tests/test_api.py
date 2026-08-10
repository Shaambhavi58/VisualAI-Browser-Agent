from collections.abc import Generator

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_database
from app.main import app


TEST_API_KEY = "visualai-development-key"

test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestingSessionLocal = sessionmaker(
    bind=test_engine,
    autocommit=False,
    autoflush=False,
)

Base.metadata.create_all(bind=test_engine)


def override_database() -> Generator[Session, None, None]:
    database = TestingSessionLocal()

    try:
        yield database
    finally:
        database.close()


app.dependency_overrides[get_database] = override_database

client = TestClient(app)


def authenticated_headers() -> dict[str, str]:
    return {
        "X-API-Key": TEST_API_KEY,
    }


def test_health_check() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy",
        "database": "connected",
    }


def test_event_endpoint_requires_api_key() -> None:
    response = client.get("/api/v1/events")

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Invalid or missing API key"
    )


def test_create_and_list_activity_event() -> None:
    payload = {
        "eventType": "page_view",
        "pageUrl": "https://example.com/",
        "pageTitle": "Example Domain",
        "timestamp": "2026-08-11T10:00:00Z",
        "tabId": 10,
        "metadata": {
            "referrer": None,
            "valueCaptured": False,
        },
    }

    create_response = client.post(
        "/api/v1/events",
        headers=authenticated_headers(),
        json=payload,
    )

    assert create_response.status_code == 201

    created_event = create_response.json()

    assert created_event["event_type"] == "page_view"
    assert created_event["page_title"] == "Example Domain"
    assert created_event["metadata"]["valueCaptured"] is False

    list_response = client.get(
        "/api/v1/events",
        headers=authenticated_headers(),
    )

    assert list_response.status_code == 200

    response_data = list_response.json()

    assert response_data["total"] == 1
    assert len(response_data["events"]) == 1


def test_filter_events_by_type() -> None:
    payload = {
        "eventType": "scroll",
        "pageUrl": "https://example.com/article",
        "pageTitle": "Example Article",
        "timestamp": "2026-08-11T10:01:00Z",
        "tabId": 10,
        "metadata": {
            "scrollPercentage": 50,
        },
    }

    create_response = client.post(
        "/api/v1/events",
        headers=authenticated_headers(),
        json=payload,
    )

    assert create_response.status_code == 201

    filtered_response = client.get(
        "/api/v1/events?event_type=scroll",
        headers=authenticated_headers(),
    )

    assert filtered_response.status_code == 200

    response_data = filtered_response.json()

    assert response_data["total"] == 1
    assert response_data["events"][0]["event_type"] == "scroll"


def test_event_does_not_require_form_value() -> None:
    payload = {
        "eventType": "form_interaction",
        "pageUrl": "https://example.com/login",
        "pageTitle": "Login",
        "timestamp": "2026-08-11T10:02:00Z",
        "metadata": {
            "inputType": "password",
            "sensitive": True,
            "valueCaptured": False,
        },
    }

    response = client.post(
        "/api/v1/events",
        headers=authenticated_headers(),
        json=payload,
    )

    assert response.status_code == 201

    event = response.json()

    assert "value" not in event["metadata"]
    assert event["metadata"]["valueCaptured"] is False
