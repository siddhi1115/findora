from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_admin
from ..models import Claim, Match, Report, User, utcnow
from ..schemas import AdminDashboard, ClaimDecision, ClaimOut, ReportOut, UserOut
from ..serializers import claim_out, report_out, user_out
from ..services.notifications import notify
from ..services.matching import recompute_for_report

router = APIRouter(prefix="/admin", tags=["Administration"])


@router.get("/stats", response_model=AdminDashboard)
def admin_stats(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    total_reports = db.scalar(select(func.count(Report.id))) or 0
    lost_reports = db.scalar(select(func.count(Report.id)).where(Report.item_type == "lost")) or 0
    found_reports = (
        db.scalar(select(func.count(Report.id)).where(Report.item_type == "found")) or 0
    )
    active_reports = (
        db.scalar(
            select(func.count(Report.id)).where(Report.status.in_(["active", "claimed"]))
        )
        or 0
    )
    recovered_reports = (
        db.scalar(select(func.count(Report.id)).where(Report.status == "recovered")) or 0
    )
    pending_claims = (
        db.scalar(select(func.count(Claim.id)).where(Claim.status == "pending")) or 0
    )
    approved_claims = (
        db.scalar(select(func.count(Claim.id)).where(Claim.status == "approved")) or 0
    )
    total_students = (
        db.scalar(
            select(func.count(User.id)).where(User.role == "student", User.is_active.is_(True))
        )
        or 0
    )
    matches_total = db.scalar(select(func.count(Match.id))) or 0

    categories = db.execute(
        select(Report.category, func.count(Report.id)).group_by(Report.category)
    ).all()
    statuses = db.execute(
        select(Report.status, func.count(Report.id)).group_by(Report.status)
    ).all()

    recent_claims = list(
        db.scalars(select(Claim).order_by(Claim.created_at.desc()).limit(6))
    )
    recent_reports = list(
        db.scalars(select(Report).order_by(Report.created_at.desc()).limit(6))
    )
    return {
        "total_reports": total_reports,
        "lost_reports": lost_reports,
        "found_reports": found_reports,
        "active_reports": active_reports,
        "recovered_reports": recovered_reports,
        "pending_claims": pending_claims,
        "approved_claims": approved_claims,
        "total_students": total_students,
        "matches_total": matches_total,
        "recovery_rate": round(recovered_reports / total_reports, 4) if total_reports else 0.0,
        "category_breakdown": [
            {"name": name, "value": count} for name, count in categories
        ],
        "status_breakdown": [
            {"name": name, "value": count} for name, count in statuses
        ],
        "recent_claims": [
            claim_out(db, claim, include_report=True, include_claimant=True, current_user=admin)
            for claim in recent_claims
        ],
        "recent_reports": [
            report_out(db, report, current_user=admin) for report in recent_reports
        ],
    }


@router.get("/claims", response_model=list[ClaimOut])
def list_claims(
    status: str | None = Query(default=None, pattern="^(pending|approved|rejected)$"),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    statement = select(Claim).order_by(Claim.created_at.desc())
    if status:
        statement = statement.where(Claim.status == status)
    claims = list(db.scalars(statement))
    return [
        claim_out(db, claim, include_report=True, include_claimant=True, current_user=admin)
        for claim in claims
    ]


@router.get("/claims/{claim_id}", response_model=ClaimOut)
def admin_get_claim(
    claim_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    claim = db.get(Claim, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim_out(
        db, claim, include_report=True, include_claimant=True, current_user=admin
    )


@router.post("/claims/{claim_id}/approve", response_model=ClaimOut)
def approve_claim(
    claim_id: int,
    payload: ClaimDecision | None = None,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    claim = db.get(Claim, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    if claim.status != "pending":
        raise HTTPException(status_code=409, detail=f"Claim is already {claim.status}")
    report = claim.report
    if report.status in {"recovered", "closed"}:
        raise HTTPException(status_code=409, detail="This report is already closed")

    approved_for_report = db.scalar(
        select(Claim).where(
            Claim.report_id == report.id,
            Claim.status == "approved",
            Claim.id != claim.id,
        )
    )
    if approved_for_report:
        raise HTTPException(status_code=409, detail="Another claim for this item is already approved")

    claim.status = "approved"
    claim.admin_note = payload.admin_note if payload and payload.admin_note else "Ownership verified by admin."
    claim.reviewed_by = admin.id
    claim.reviewed_at = utcnow()
    report.status = "claimed"

    other_claims = list(
        db.scalars(
            select(Claim).where(
                Claim.report_id == report.id,
                Claim.id != claim.id,
                Claim.status == "pending",
            )
        )
    )
    for other in other_claims:
        other.status = "rejected"
        other.admin_note = "Another ownership claim was verified and approved."
        other.reviewed_by = admin.id
        other.reviewed_at = utcnow()
        notify(
            db,
            other.claimant_id,
            "Claim not approved",
            f'Your claim for "{report.name}" was not approved. Campus admin has verified another claimant.',
            "claim",
            "/claims",
        )

    notify(
        db,
        claim.claimant_id,
        "Ownership claim approved",
        f'Your ownership claim for "{report.name}" was approved. Coordinate pickup with campus admin. '
        "The AI system never approves ownership; this decision was made by an administrator.",
        "success",
        "/claims",
    )
    if report.reporter_id != claim.claimant_id:
        notify(
            db,
            report.reporter_id,
            "Claim approved for your report",
            f'An administrator approved an ownership claim for "{report.name}".',
            "claim",
            f"/reports/{report.id}",
        )
    db.commit()
    db.refresh(claim)
    return claim_out(
        db, claim, include_report=True, include_claimant=True, current_user=admin
    )


@router.post("/claims/{claim_id}/reject", response_model=ClaimOut)
def reject_claim(
    claim_id: int,
    payload: ClaimDecision | None = None,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    claim = db.get(Claim, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    if claim.status != "pending":
        raise HTTPException(status_code=409, detail=f"Claim is already {claim.status}")
    claim.status = "rejected"
    claim.admin_note = payload.admin_note if payload and payload.admin_note else "The supplied details were insufficient to verify ownership."
    claim.reviewed_by = admin.id
    claim.reviewed_at = utcnow()
    notify(
        db,
        claim.claimant_id,
        "Claim not approved",
        f'Your claim for "{claim.report.name}" was reviewed and not approved. Reason: {claim.admin_note}',
        "claim",
        "/claims",
    )
    db.commit()
    db.refresh(claim)
    return claim_out(
        db, claim, include_report=True, include_claimant=True, current_user=admin
    )


@router.post("/reports/{report_id}/confirm-recovery", response_model=ReportOut)
def confirm_recovery(
    report_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.status = "recovered"
    approved_claim = db.scalar(
        select(Claim).where(Claim.report_id == report.id, Claim.status == "approved")
    )
    if approved_claim:
        approved_claim.recovered_at = utcnow()
        notify(
            db,
            approved_claim.claimant_id,
            "Recovery confirmed",
            f'Campus admin confirmed that "{report.name}" has been returned to its owner. '
            "Thank you for using FINDORA.",
            "success",
            "/claims",
        )
    notify(
        db,
        report.reporter_id,
        "Item marked recovered",
        f'Your report "{report.name}" has been marked recovered.',
        "success",
        f"/reports/{report.id}",
    )
    db.commit()
    db.refresh(report)
    return report_out(db, report, current_user=admin)


@router.patch("/reports/{report_id}", response_model=ReportOut)
def admin_update_report(
    report_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    allowed_status = {"active", "claimed", "recovered", "closed"}
    status = payload.get("status")
    if status and status not in allowed_status:
        raise HTTPException(status_code=422, detail="Invalid report status")
    if status:
        report.status = status
    for field in ("name", "category", "description", "location"):
        if payload.get(field):
            setattr(report, field, payload[field])
    db.commit()
    db.refresh(report)
    if any(payload.get(field) for field in ("name", "category", "description", "location")):
        try:
            recompute_for_report(db, report, notify=False, commit=True)
        except Exception:
            db.rollback()
    return report_out(db, report, current_user=admin)


@router.post("/reports/{report_id}/recompute")
def admin_recompute(
    report_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    matches = recompute_for_report(db, report, notify=False, commit=True)
    return {
        "report_id": report.id,
        "recomputed": len(matches),
        "message": "Matching engine recomputed successfully.",
    }


@router.get("/users", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    users = list(db.scalars(select(User).where(User.role == "student").order_by(User.created_at.desc())))
    return [user_out(user) for user in users]
