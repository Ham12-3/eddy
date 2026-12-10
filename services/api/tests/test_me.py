"""A student's own account: set-up, notices, preferences, their data and its erasure (ADR-0036).

Students here are made directly, as the desktop app's profiles are student accounts too
(routes/local.py has the profile routes themselves).
"""

import base64
import hashlib
import time
import uuid
from collections.abc import Iterator
from datetime import UTC, date, datetime, timedelta

import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from eddy_api import jobs
from eddy_api.config import Settings, get_settings
from eddy_api.db.models import (
    DataRequest,
    NoticeAcknowledgement,
    SafeguardingEvent,
    StudentProfile,
    TutorSession,
    User,
)
from eddy_api.db.models import Session as SessionRow
from eddy_api.db.session import get_session
from eddy_api.main import create_app
from eddy_api.students import age_on

_KEY = ec.generate_private_key(ec.SECP256R1())
_PUBLIC_B64 = base64.b64encode(
    _KEY.public_key().public_bytes(
        serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo
    )
).decode()


def token(subject: str, role: str) -> dict[str, str]:
    """A fresh token each call: one minted at import expires before later tests run."""
    now = int(time.time())
    claims = {
        "iss": "eddy-web",
        "aud": "eddy-api",
        "sub": subject,
        "role": role,
        "iat": now,
        "exp": now + 60,
    }
    return {"Authorization": f"Bearer {jwt.encode(claims, _KEY, algorithm='ES256')}"}


def as_student(user_id: uuid.UUID) -> dict[str, str]:
    return token(str(user_id), "student")


@pytest.fixture
def api(db_session: Session) -> Iterator[tuple[TestClient, Session]]:
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        service_token_public_key_b64=_PUBLIC_B64, eddy_environment="test"
    )
    app.dependency_overrides[get_session] = lambda: db_session
    with TestClient(app) as client:
        yield client, db_session


def make_student(session: Session, email: str = "sam@example.test") -> uuid.UUID:
    year = date.today().year - 15
    user = User(email=email, role="student")
    session.add(user)
    session.flush()
    session.add(StudentProfile(user_id=user.id, birth_year=year, birth_month=6, preferences={}))
    session.flush()
    return user.id


@pytest.fixture
def student(api: tuple[TestClient, Session]) -> uuid.UUID:
    return make_student(api[1])


def test_age_counts_the_birth_month_as_not_yet_reached() -> None:
    assert age_on(date(2026, 11, 11), 2013, 10) == 13
    assert age_on(date(2026, 11, 11), 2013, 11) == 12
    assert age_on(date(2026, 11, 11), 2013, 12) == 12
    assert age_on(date(2026, 1, 1), 2012, 12) == 13


def test_set_up_records_the_choices_and_marks_set_up_done(
    api: tuple[TestClient, Session], student: uuid.UUID
) -> None:
    client, _ = api
    me = client.get("/v1/me", headers=as_student(student))
    assert me.status_code == 200
    assert me.json()["profile"]["setup_completed_at"] is None
    assert me.json()["preferences"]["session_minutes"] == 25

    bad = client.put(
        "/v1/me/profile",
        json={"exam_series": "2027-summer", "target_grade": 9, "is_resitter": False},
        headers=as_student(student),
    )
    assert bad.status_code == 422
    done = client.put(
        "/v1/me/profile",
        json={"exam_series": "2027-summer", "target_grade": 4, "is_resitter": False},
        headers=as_student(student),
    )
    assert done.status_code == 200, done.text
    profile = done.json()["profile"]
    assert profile["board"] == "AQA"
    assert profile["tier"] == "FOUNDATION"
    assert profile["setup_completed_at"] is not None


def test_a_notice_acknowledgement_is_recorded_once_per_version(
    api: tuple[TestClient, Session], student: uuid.UUID
) -> None:
    client, session = api
    body = {"notice_key": "privacy", "version": "0.2.0"}
    for _ in range(2):
        response = client.post("/v1/me/notices", json=body, headers=as_student(student))
        assert response.status_code == 200
    assert [n["version"] for n in response.json()["notices"]] == ["0.2.0"]
    count = session.scalar(select(func.count()).select_from(NoticeAcknowledgement))
    assert count == 1


def test_preferences_are_checked(api: tuple[TestClient, Session], student: uuid.UUID) -> None:
    client, _ = api
    good = {"theme": "dark", "reading": "dyslexia", "narration_speed": 0.75}
    response = client.put("/v1/me/preferences", json=good, headers=as_student(student))
    assert response.status_code == 200
    assert response.json()["preferences"]["theme"] == "dark"
    for bad in ({"narration_speed": 2}, {"colour": "pink"}, {"session_minutes": 5}):
        response = client.put("/v1/me/preferences", json=bad, headers=as_student(student))
        assert response.status_code == 422


def test_deleting_the_account_deactivates_it_at_once(
    api: tuple[TestClient, Session], student: uuid.UUID
) -> None:
    client, session = api
    # A sign-in session from the hosted service's time: deleting ends it too.
    session.add(
        SessionRow(
            session_token_hash=hashlib.sha256(b"t").hexdigest(),
            user_id=student,
            expires=datetime.now(UTC) + timedelta(days=1),
        )
    )
    session.flush()
    unconfirmed = client.post(
        "/v1/me/data-requests", json={"kind": "DELETE"}, headers=as_student(student)
    )
    assert unconfirmed.status_code == 422
    response = client.post(
        "/v1/me/data-requests",
        json={"kind": "DELETE", "confirm": True},
        headers=as_student(student),
    )
    assert response.status_code == 200
    assert response.json()["status"] == "RECEIVED"
    assert session.scalar(select(func.count()).select_from(SessionRow)) == 0
    assert client.get("/v1/me", headers=as_student(student)).status_code == 401


def test_an_export_request_is_not_duplicated(
    api: tuple[TestClient, Session], student: uuid.UUID
) -> None:
    client, _ = api
    first = client.post(
        "/v1/me/data-requests", json={"kind": "EXPORT"}, headers=as_student(student)
    )
    second = client.post(
        "/v1/me/data-requests", json={"kind": "EXPORT"}, headers=as_student(student)
    )
    assert first.json()["id"] == second.json()["id"]
    listed = client.get("/v1/me/data-requests", headers=as_student(student))
    assert len(listed.json()) == 1


def test_an_unknown_account_or_another_role_cannot_use_the_student_routes(
    api: tuple[TestClient, Session],
) -> None:
    client, _ = api
    assert client.get("/v1/me", headers=as_student(uuid.uuid4())).status_code == 401
    assert client.get("/v1/me", headers=token("not-a-uuid", "student")).status_code == 401
    assert client.get("/v1/me", headers=token(str(uuid.uuid4()), "parent")).status_code == 403


def test_download_my_data_holds_everything_and_records_the_request(
    api: tuple[TestClient, Session], student: uuid.UUID
) -> None:
    client, session = api
    viewed = client.get("/v1/me/export", headers=as_student(student))
    assert viewed.status_code == 200
    assert session.scalar(select(func.count()).select_from(DataRequest)) == 0  # viewing only
    data = client.get("/v1/me/export?download=true", headers=as_student(student))
    assert data.status_code == 200
    body = data.json()
    assert body["account"]["email"] == "sam@example.test"
    assert body["profile"]["birth_month"] is not None
    assert body["safety_records"] == "None."
    request = session.scalar(select(DataRequest).where(DataRequest.user_id == student))
    assert request is not None
    assert (request.kind, request.status) == ("EXPORT", "COMPLETED")


def test_erasure_deletes_an_account_without_safety_records(
    api: tuple[TestClient, Session], student: uuid.UUID
) -> None:
    client, session = api
    client.post(
        "/v1/me/data-requests",
        json={"kind": "DELETE", "confirm": True},
        headers=as_student(student),
    )
    assert jobs.erasures(session) == 1
    assert session.get(User, student) is None
    request = session.scalar(select(DataRequest).where(DataRequest.kind == "DELETE"))
    assert request is not None
    assert (request.status, request.user_id) == ("COMPLETED", None)


def safety_record(session: Session, student: uuid.UUID) -> tuple[SafeguardingEvent, uuid.UUID]:
    lesson = TutorSession(student_id=student)
    session.add(lesson)
    session.flush()
    event = SafeguardingEvent(
        student_id=student,
        tutor_session_id=lesson.id,
        category="test",
        severity="LOW",
        excerpt="x",
        action_taken="script shown",
    )
    session.add(event)
    session.flush()
    return event, lesson.id


def test_erasure_waits_for_review_then_keeps_an_anonymous_anchor(
    api: tuple[TestClient, Session], student: uuid.UUID
) -> None:
    client, session = api
    event, lesson = safety_record(session, student)
    session.execute(
        text(
            "INSERT INTO checkpoints"
            " (thread_id, checkpoint_ns, checkpoint_id, checkpoint, metadata)"
            " VALUES (:t, '', 'c1', '{}', '{}')"
        ),
        {"t": str(lesson)},
    )
    client.post(
        "/v1/me/data-requests",
        json={"kind": "DELETE", "confirm": True},
        headers=as_student(student),
    )
    # Unreviewed: the request waits, and nothing is erased.
    assert jobs.erasures(session, datetime.now(UTC)) == 0
    request = session.scalar(select(DataRequest).where(DataRequest.kind == "DELETE"))
    assert request is not None
    assert request.status == "IN_PROGRESS"
    assert session.get(StudentProfile, student) is not None

    event.reviewed_at = datetime.now(UTC)
    session.flush()
    assert jobs.erasures(session, datetime.now(UTC)) == 1
    user = session.get(User, student)
    assert user is not None
    assert user.email.endswith("@erased.invalid")
    assert session.get(StudentProfile, student) is None
    assert session.scalar(select(func.count()).select_from(SafeguardingEvent)) == 1
    assert session.scalar(text("SELECT count(*) FROM checkpoints")) == 0


def test_the_desktop_app_does_not_wait_for_a_review_nobody_can_do(
    api: tuple[TestClient, Session], student: uuid.UUID
) -> None:
    client, session = api
    _, lesson = safety_record(session, student)
    client.post(
        "/v1/me/data-requests",
        json={"kind": "DELETE", "confirm": True},
        headers=as_student(student),
    )
    user = session.get(User, student)
    assert user is not None
    # An account made by email still waits for its review, even if the process is in local
    # mode: only a profile made on the computer skips the wait.
    assert jobs.erasures(session, datetime.now(UTC), wait_for_review=False) == 0
    assert session.get(StudentProfile, student) is not None

    # A profile: unreviewed, and it always will be on one computer. It is erased all the same,
    # and the safety record stays on the anonymous anchor (ADR-0036).
    user.email = f"profile-{student.hex}@local.invalid"
    session.flush()
    assert jobs.erasures(session, datetime.now(UTC), wait_for_review=False) == 1
    assert user.email.endswith("@erased.invalid")
    assert user.name is None
    assert session.get(StudentProfile, student) is None
    assert session.get(TutorSession, lesson) is None
    assert session.scalar(select(func.count()).select_from(SafeguardingEvent)) == 1
