from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Claim, Match, Notification, Report, User
from ..schemas import StudentDashboard
from ..serializers import claim_out, match_out, report_out

router = APIRouter(prefix="/dashboard", tags=["Dashboards"])


@router.get("/student", response_model=StudentDashboard)
def student_dashboard(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    own_report_ids = list(
        db.scalars(select(Report.id).where(Report.reporter_id == current_user.id))
    )
    reports_total = len(own_report_ids)
    lost_total = (
        db.scalar(
            select(func.count(Report.id)).where(
                Report.reporter_id == current_user.id, Report.item_type == "lost"
            )
        )
        or 0
    )
    found_total = (
        db.scalar(
            select(func.count(Report.id)).where(
                Report.reporter_id == current_user.id, Report.item_type == "found"
            )
        )
        or 0
    )
    active_total = (
        db.scalar(
            select(func.count(Report.id)).where(
                Report.reporter_id == current_user.id,
                Report.status.in_(["active", "claimed"]),
            )
        )
        or 0
    )
    matches_total = 0
    recent_matches: list[dict] = []
    if own_report_ids:
        matches_total = (
            db.scalar(
                select(func.count(Match.id)).where(
                    or_(
                        Match.lost_report_id.in_(own_report_ids),
                        Match.found_report_id.in_(own_report_ids),
                    )
                )
            )
            or 0
        )
        match_rows = list(
            db.scalars(
                select(Match)
                .where(
                    or_(
                        Match.lost_report_id.in_(own_report_ids),
                        Match.found_report_id.in_(own_report_ids),
                    )
                )
                .order_by(Match.total_score.desc())
                .limit(4)
            )
        )
        own_id_set = set(own_report_ids)
        for match in match_rows:
            perspective = (
                match.lost_report_id
                if match.lost_report_id in own_id_set
                else match.found_report_id
            )
            recent_matches.append(match_out(match, perspective))

    claims_total = (
        db.scalar(select(func.count(Claim.id)).where(Claim.claimant_id == current_user.id)) or 0
    )
    pending_claims = (
        db.scalar(
            select(func.count(Claim.id)).where(
                Claim.claimant_id == current_user.id, Claim.status == "pending"
            )
        )
        or 0
    )
    unread_notifications = (
        db.scalar(
            select(func.count(Notification.id)).where(
                Notification.user_id == current_user.id,
                Notification.is_read.is_(False),
            )
        )
        or 0
    )
    recent_reports = list(
        db.scalars(
            select(Report)
            .where(Report.reporter_id == current_user.id)
            .order_by(Report.created_at.desc())
            .limit(5)
        )
    )
    recent_claims = list(
        db.scalars(
            select(Claim)
            .where(Claim.claimant_id == current_user.id)
            .order_by(Claim.created_at.desc())
            .limit(4)
        )
    )
    return {
        "reports_total": reports_total,
        "lost_total": lost_total,
        "found_total": found_total,
        "active_total": active_total,
        "matches_total": matches_total,
        "claims_total": claims_total,
        "pending_claims": pending_claims,
        "unread_notifications": unread_notifications,
        "recent_reports": [
            report_out(db, report, current_user=current_user) for report in recent_reports
        ],
        "recent_matches": recent_matches,
        "recent_claims": [
            claim_out(db, claim, include_report=True, current_user=current_user)
            for claim in recent_claims
        ],
    }
