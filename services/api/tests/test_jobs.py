"""Privacy purges and erasures (ADR-0032)."""

from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from eddy_api import jobs
from eddy_api.config import Settings
from eddy_api.db.models import (
    InviteCode,
    PendingSignup,
    TutorMessage,
    TutorSession,
    User,
    VerificationToken,
)


def test_purge_removes_what_has_expired_and_old_message_text(db_session: Session) -> None:
    now = datetime.now(UTC)
    db_session.add(InviteCode(code="X1", cohort="t", max_uses=1))
    db_session.add_all(
        [
            VerificationToken(identifier="a@e.test", token="t" * 20, expires=now - timedelta(1)),
            VerificationToken(identifier="b@e.test", token="u" * 20, expires=now + timedelta(1)),
        ]
    )
    db_session.flush()
    db_session.add(
        PendingSignup(
            email="p@e.test",
            invite_code="X1",
            birth_year=2010,
            birth_month=1,
            expires_at=now - timedelta(hours=1),
        )
    )
    user = User(email="s@e.test", role="student")
    db_session.add(user)
    db_session.flush()
    old = TutorSession(student_id=user.id, started_at=now - timedelta(days=100))
    new = TutorSession(student_id=user.id)
    db_session.add_all([old, new])
    db_session.flush()
    for lesson, age in ((old, 100), (new, 1)):
        db_session.add(
            TutorMessage(
                session_id=lesson.id,
                role="STUDENT",
                content="hello",
                state="REPLY",
                created_at=now - timedelta(days=age),
            )
        )
    db_session.execute(
        text(
            "INSERT INTO checkpoints"
            " (thread_id, checkpoint_ns, checkpoint_id, checkpoint, metadata)"
            " VALUES (:t, '', 'c1', '{}', '{}')"
        ),
        {"t": str(old.id)},
    )
    db_session.flush()

    report = jobs.purge(db_session, Settings())
    assert report.links == 1
    assert report.pending_signups == 1
    assert report.messages == 1
    assert report.checkpointed_lessons == 1
    texts = db_session.scalars(select(TutorMessage.content).order_by(TutorMessage.created_at))
    assert list(texts) == [None, "hello"]
    left = db_session.scalar(text("SELECT count(*) FROM checkpoints"))
    assert left == 0
    assert db_session.scalar(select(func.count()).select_from(VerificationToken)) == 1


def test_a_failing_job_does_not_stop_the_others(monkeypatch: pytest.MonkeyPatch) -> None:
    from contextlib import nullcontext
    from unittest.mock import MagicMock

    from eddy_api import worker

    ran: list[str] = []

    def boom(*_: object) -> None:
        raise RuntimeError("down")

    monkeypatch.setattr(jobs, "purge", boom)
    waits: list[bool] = []

    def erasures(*_: object, wait_for_review: bool) -> None:
        ran.append("erasures")
        waits.append(wait_for_review)

    monkeypatch.setattr(jobs, "erasures", erasures)
    session = MagicMock()
    worker.privacy_tick(lambda: nullcontext(session), Settings())  # type: ignore[arg-type]
    assert ran == ["erasures"]
    session.rollback.assert_called_once()
    # The desktop app has nobody to review a safety record, so its erasures do not wait.
    worker.privacy_tick(lambda: nullcontext(session), Settings(eddy_local_mode=True))  # type: ignore[arg-type]
    assert waits == [True, False]
