from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Claim, Report, User
from ..schemas import ClaimCreate, ClaimOut
from ..serializers import claim_out, report_out
from ..services.notifications import notify, notify_admins

router = APIRouter(tags=["Ownership Claims"])


@router.post("/reports/{report_id}/claims", response_model=ClaimOut, status_code=201)
def submit_claim(
    report_id: int,
    payload: ClaimCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.reporter_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot claim your own report")
    if report.status in {"recovered", "closed"}:
        raise HTTPException(status_code=400, detail="This item is no longer open for claims")
    existing = db.scalar(
        select(Claim).where(
            Claim.report_id == report_id, Claim.claimant_id == current_user.id
        )
    )
    if existing:
        raise HTTPException(status_code=409, detail="You already submitted a claim for this item")
    claim = Claim(
        report_id=report.id,
        claimant_id=current_user.id,
        ownership_answer=payload.ownership_answer.strip(),
        contact_phone=payload.contact_phone,
        status="pending",
    )
    db.add(claim)
    db.commit()
    db.refresh(claim)
    notify(
        db,
        current_user.id,
        "Claim submitted",
        f'Your private ownership claim for "{report.name}" is awaiting admin review.',
        "claim",
        f"/claims",
    )
    notify_admins(
        db,
        "New ownership claim",
        f'{current_user.name} submitted a claim for "{report.name}" ({report.reference}). '
        "Review the private answer in the admin console.",
        "claim",
        f"/admin/claims",
    )
    db.commit()
    db.refresh(claim)
    return claim_out(db, claim, include_report=True, current_user=current_user)


@router.get("/claims/mine", response_model=list[ClaimOut])
def my_claims(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    claims = list(
        db.scalars(
            select(Claim)
            .where(Claim.claimant_id == current_user.id)
            .order_by(Claim.created_at.desc())
        )
    )
    return [
        claim_out(db, claim, include_report=True, current_user=current_user) for claim in claims
    ]


@router.get("/claims/{claim_id}", response_model=ClaimOut)
def get_claim(
    claim_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    claim = db.get(Claim, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    if claim.claimant_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="This claim is private")
    return claim_out(
        db,
        claim,
        include_report=True,
        include_claimant=current_user.role == "admin",
        current_user=current_user,
    )
