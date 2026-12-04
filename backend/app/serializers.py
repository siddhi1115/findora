"""Response builders keep private claim data out of public report payloads."""

from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Claim, Match, Report, User


def user_summary(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "initials": user.initials,
        "department": user.department,
        "avatar_color": user.avatar_color,
        "role": user.role,
    }


def user_out(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "student_id": user.student_id,
        "department": user.department,
        "phone": user.phone,
        "avatar_color": user.avatar_color,
        "initials": user.initials,
        "created_at": user.created_at,
    }


def report_out(db: Session, report: Report, current_user: User | None = None) -> dict:
    claim_count = db.scalar(
        select(func.count(Claim.id)).where(Claim.report_id == report.id)
    ) or 0
    pending_count = db.scalar(
        select(func.count(Claim.id)).where(
            Claim.report_id == report.id, Claim.status == "pending"
        )
    ) or 0
    has_claimed = False
    if current_user is not None:
        has_claimed = bool(
            db.scalar(
                select(Claim.id).where(
                    Claim.report_id == report.id, Claim.claimant_id == current_user.id
                )
            )
        )
    match_count = db.scalar(
        select(func.count(Match.id)).where(
            (Match.lost_report_id == report.id) | (Match.found_report_id == report.id)
        )
    ) or 0
    top_score = db.scalar(
        select(func.max(Match.total_score)).where(
            (Match.lost_report_id == report.id) | (Match.found_report_id == report.id)
        )
    )
    return {
        "id": report.id,
        "reference": report.reference,
        "item_type": report.item_type,
        "name": report.name,
        "category": report.category,
        "description": report.description,
        "location": report.location,
        "occurred_at": report.occurred_at,
        "status": report.status,
        "image_url": report.image_url,
        "detected_labels": report.detected_labels,
        "detection_engine": report.detection_engine,
        "embedding_engine": report.embedding_engine,
        "reporter_id": report.reporter_id,
        "reporter": user_summary(report.reporter),
        "claim_count": claim_count,
        "pending_claim_count": pending_count,
        "has_claimed": has_claimed,
        "match_count": match_count,
        "top_match_score": round(top_score, 4) if top_score is not None else None,
        "created_at": report.created_at,
        "updated_at": report.updated_at,
    }


def matched_report(report: Report) -> dict:
    return {
        "id": report.id,
        "reference": report.reference,
        "name": report.name,
        "category": report.category,
        "item_type": report.item_type,
        "location": report.location,
        "occurred_at": report.occurred_at,
        "status": report.status,
        "image_url": report.image_url,
    }


def match_out(match: Match, perspective_report_id: int) -> dict:
    other = (
        match.found_report
        if match.lost_report_id == perspective_report_id
        else match.lost_report
    )
    return {
        "id": match.id,
        "lost_report_id": match.lost_report_id,
        "found_report_id": match.found_report_id,
        "image_score": match.image_score,
        "text_score": match.text_score,
        "location_score": match.location_score,
        "time_score": match.time_score,
        "total_score": match.total_score,
        "engine": match.engine,
        "other_report": matched_report(other),
        "updated_at": match.updated_at,
    }


def claim_out(
    db: Session,
    claim: Claim,
    include_report: bool = True,
    include_claimant: bool = False,
    current_user: User | None = None,
) -> dict:
    return {
        "id": claim.id,
        "reference": claim.reference,
        "report_id": claim.report_id,
        "claimant_id": claim.claimant_id,
        "claimant": user_summary(claim.claimant) if include_claimant else None,
        "report": report_out(db, claim.report, current_user) if include_report else None,
        "ownership_answer": claim.ownership_answer,
        "contact_phone": claim.contact_phone,
        "status": claim.status,
        "admin_note": claim.admin_note,
        "reviewed_at": claim.reviewed_at,
        "recovered_at": claim.recovered_at,
        "created_at": claim.created_at,
        "updated_at": claim.updated_at,
    }


def notification_out(notification) -> dict:
    return {
        "id": notification.id,
        "title": notification.title,
        "message": notification.message,
        "type": notification.type,
        "link": notification.link,
        "is_read": notification.is_read,
        "created_at": notification.created_at,
    }
