"""The progress summary a parent or carer sees (SPEC.md section 4.4, ADR-0036).

Progress only: topics secured, time spent this week, recent activity, upcoming reviews. Never
the tutor's messages, the student's answers or anything about safeguarding. In the desktop app a
student shares it with whoever is at the computer (routes/local.py), and sees exactly this in
their own preview.
"""

import uuid
from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from eddy_api.db.models import (
    Attempt,
    CurriculumNode,
    MasteryState,
    ReviewCard,
    TutorSession,
)

#: Days are the student's days, not UTC's: a lesson late on a summer evening is that evening's.
LONDON = ZoneInfo("Europe/London")


class Activity(BaseModel):
    #: A date only: a parent does not learn when, in the day, the student was online.
    day: date
    kind: str
    minutes: int
    questions: int


class Dashboard(BaseModel):
    secured: list[str]
    learning: list[str]
    minutes_this_week: int
    recent: list[Activity]
    reviews_due_this_week: int
    next_review: date | None


def dashboard(session: Session, student: uuid.UUID, now: datetime | None = None) -> Dashboard:
    now = now or datetime.now(UTC)
    week = now - timedelta(days=7)
    states = session.execute(
        select(CurriculumNode.title, MasteryState.status)
        .join(CurriculumNode, CurriculumNode.id == MasteryState.node_id)
        .where(MasteryState.student_id == student)
        .order_by(CurriculumNode.code)
    ).all()
    milliseconds = session.scalar(
        select(func.coalesce(func.sum(Attempt.time_ms), 0)).where(
            Attempt.student_id == student, Attempt.created_at >= week
        )
    )
    recent: list[Activity] = []
    lessons = session.scalars(
        select(TutorSession)
        .where(TutorSession.student_id == student)
        .order_by(TutorSession.started_at.desc())
        .limit(5)
    ).all()
    for lesson in lessons:
        answered, last_answer = session.execute(
            select(func.count(), func.max(Attempt.created_at)).where(
                Attempt.session_id == lesson.id
            )
        ).one()
        # A lesson left without being ended lasted until its last answer.
        end = lesson.ended_at or last_answer or lesson.started_at
        recent.append(
            Activity(
                day=lesson.started_at.astimezone(LONDON).date(),
                kind="lesson",
                minutes=max(0, int((end - lesson.started_at).total_seconds() // 60)),
                questions=int(answered or 0),
            )
        )
    soon = now + timedelta(days=7)
    due = session.scalars(
        select(ReviewCard.due_at)
        .where(ReviewCard.student_id == student, ReviewCard.due_at.is_not(None))
        .order_by(ReviewCard.due_at)
    ).all()
    upcoming = [d for d in due if d is not None and d <= soon]
    return Dashboard(
        secured=[title for title, status in states if status == "SECURE"],
        learning=[title for title, status in states if status in ("LEARNING", "NEEDS_REVIEW")],
        minutes_this_week=int((milliseconds or 0) // 60000),
        recent=recent,
        reviews_due_this_week=len(upcoming),
        next_review=next(
            (d.astimezone(LONDON).date() for d in due if d is not None and d >= now), None
        ),
    )
