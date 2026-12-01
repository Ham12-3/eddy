"""The signed-in student behind a request (ADR-0018, ADR-0032).

A student token's subject is the account id. Routes that act for a student load the account
and refuse one that is unknown or deactivated: deleting an account stops it working at once,
even with a token minted a moment before.
"""

import uuid
from datetime import date
from typing import Annotated

from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from eddy_api.auth import Caller, require_roles
from eddy_api.db.models import StudentProfile, User
from eddy_api.db.session import get_session

#: The address of a profile made in the desktop app (routes/local.py, ADR-0036): `.invalid` is
#: reserved, so it can never receive mail. Only accounts with one are profiles; an account made
#: by email sign-up is never listed or opened as one.
LOCAL_PROFILE_DOMAIN = "@local.invalid"


#: Nothing is stored for anyone younger (SPEC.md section 4.1).
MINIMUM_AGE = 13


def age_on(today: date, birth_year: int, birth_month: int) -> int:
    """Whole years, counting the birth month itself as not yet reached: with no day of birth,
    someone is treated as 13 only from the month after they turn 13."""
    age = today.year - birth_year
    if today.month <= birth_month:
        age -= 1
    return age


def is_local_profile(user: User) -> bool:
    return user.email.endswith(LOCAL_PROFILE_DOMAIN)


def current_student(
    caller: Annotated[Caller, Depends(require_roles("student"))],
    session: Annotated[Session, Depends(get_session)],
) -> User:
    try:
        user_id = uuid.UUID(caller.subject)
    except ValueError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="Unknown account.") from None
    user = session.get(User, user_id)
    if user is None or user.role != "student" or user.deactivated_at is not None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="Unknown account.")
    return user


Student = Annotated[User, Depends(current_student)]


def profile_of(session: Session, user: User) -> StudentProfile:
    profile = session.get(StudentProfile, user.id)
    if profile is None:
        # Every student account is made with its profile (routes/local.py).
        raise HTTPException(status.HTTP_409_CONFLICT, detail="This account has no profile.")
    return profile
