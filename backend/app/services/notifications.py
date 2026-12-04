"""Notification helpers."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Notification, User


def notify(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    notification_type: str = "info",
    link: str | None = None,
) -> Notification:
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notification_type,
        link=link,
    )
    db.add(notification)
    return notification


def notify_admins(
    db: Session,
    title: str,
    message: str,
    notification_type: str = "admin",
    link: str | None = None,
) -> None:
    admins = list(db.scalars(select(User).where(User.role == "admin", User.is_active.is_(True))))
    for admin in admins:
        notify(db, admin.id, title, message, notification_type, link)
