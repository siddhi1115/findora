from __future__ import annotations

import logging
import math
from datetime import datetime

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import get_current_user
from ..models import Report, User
from ..schemas import MatchList, ReportList, ReportOut
from ..serializers import match_out, report_out
from ..services.detection import detection_service
from ..services.embeddings import embedding_service
from ..services.matching import (
    get_matches_for_report,
    matching_weights,
    recompute_for_report,
)
from ..services.storage import image_storage

router = APIRouter(prefix="/reports", tags=["Reports"])
logger = logging.getLogger("findora.reports")

CATEGORIES = [
    "Phone",
    "Laptop",
    "ID Card",
    "Keys",
    "Bag",
    "Wallet",
    "Books",
    "Earbuds",
    "Water Bottle",
    "Clothing",
    "Jewellery",
    "Other",
]

CAMPUS_LOCATIONS = [
    "Central Library",
    "Main Academic Block",
    "CSE Block",
    "ECE Block",
    "Mechanical Block",
    "Main Canteen",
    "Student Activity Centre",
    "Sports Complex",
    "Auditorium",
    "Hostel A",
    "Hostel B",
    "Parking Lot",
    "Bus Bay",
    "Admin Block",
    "Open Air Theatre",
]


def _parse_datetime(value: str) -> datetime:
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.replace(tzinfo=None)
    except ValueError:
        raise HTTPException(
            status_code=422, detail="occurred_at must be a valid ISO-8601 date and time"
        ) from None


def _report_or_404(db: Session, report_id: int) -> Report:
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.get("/meta/options")
def get_options():
    return {
        "categories": CATEGORIES,
        "locations": CAMPUS_LOCATIONS,
        "item_types": ["lost", "found"],
        "statuses": ["active", "claimed", "recovered", "closed"],
        "weights": settings.normalized_weights,
    }


@router.get("", response_model=ReportList)
def list_reports(
    search: str | None = Query(default=None, max_length=200),
    item_type: str | None = Query(default=None, pattern="^(lost|found)$"),
    category: str | None = None,
    status: str | None = None,
    location: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    mine: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    statement = select(Report)
    count_statement = select(func.count(Report.id))
    filters = []
    if search:
        term = f"%{search.strip()}%"
        filters.append(
            or_(
                Report.name.ilike(term),
                Report.description.ilike(term),
                Report.location.ilike(term),
                Report.reference.ilike(term),
            )
        )
    if item_type:
        filters.append(Report.item_type == item_type)
    if category:
        filters.append(Report.category == category)
    if status:
        filters.append(Report.status == status)
    if location:
        filters.append(Report.location == location)
    if date_from:
        filters.append(Report.occurred_at >= _parse_datetime(date_from))
    if date_to:
        filters.append(Report.occurred_at <= _parse_datetime(date_to))
    if mine:
        filters.append(Report.reporter_id == current_user.id)
    if filters:
        statement = statement.where(*filters)
        count_statement = count_statement.where(*filters)
    total = db.scalar(count_statement) or 0
    statement = (
        statement.order_by(Report.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    reports = list(db.scalars(statement))
    return {
        "items": [report_out(db, report, current_user) for report in reports],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, math.ceil(total / page_size)),
    }


@router.post("", response_model=ReportOut, status_code=201)
def create_report(
    item_type: str = Form(..., pattern="^(lost|found)$"),
    name: str = Form(..., min_length=2, max_length=160),
    category: str = Form(..., min_length=2, max_length=60),
    description: str = Form(..., min_length=10, max_length=4000),
    location: str = Form(..., min_length=2, max_length=160),
    occurred_at: str = Form(...),
    image: UploadFile | None = File(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    parsed_date = _parse_datetime(occurred_at)
    if parsed_date > datetime.now().replace(microsecond=0):
        # Allow small clock drift but reject clearly future reports.
        if (parsed_date - datetime.now()).total_seconds() > 3600:
            raise HTTPException(status_code=422, detail="Occurrence time cannot be in the future")

    image_url = None
    image_path = None
    image_embedding = None
    detected_labels = None
    detection_engine = "not-run"
    text_embedding, text_engine = embedding_service.embed_text(
        f"{name} {category} {description} {location}"
    )

    if image is not None and image.filename:
        try:
            image_url, storage_key = image_storage.save(image, "reports")
            image_path = str(settings.upload_dir / storage_key)
        except HTTPException:
            raise
        except Exception as exc:
            logger.exception("Image storage failed")
            raise HTTPException(status_code=500, detail=f"Could not store image: {exc}") from exc
        try:
            image_embedding, image_engine = embedding_service.embed_image(image_path)
        except Exception:
            logger.exception("Image embedding failed; saving report without image vector")
            image_engine = "unavailable"
        try:
            detected_labels, detection_engine = detection_service.detect(image_path, category)
        except Exception:
            logger.exception("Detection failed")
            detected_labels = [category]
            detection_engine = "Heuristic fallback (non-YOLO)"
        embedding_engine = f"{image_engine} / {text_engine}"
    else:
        embedding_engine = text_engine

    report = Report(
        item_type=item_type,
        name=name.strip(),
        category=category.strip(),
        description=description.strip(),
        location=location.strip(),
        occurred_at=parsed_date,
        status="active",
        image_url=image_url,
        image_path=image_path,
        image_embedding=image_embedding,
        text_embedding=text_embedding,
        embedding_engine=embedding_engine,
        detected_labels=detected_labels,
        detection_engine=detection_engine,
        reporter_id=current_user.id,
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    try:
        recompute_for_report(db, report, notify=True, commit=True)
        db.refresh(report)
    except Exception:
        logger.exception("Match recomputation failed after report creation")
        db.rollback()
        db.refresh(report)

    return report_out(db, report, current_user)


@router.get("/{report_id}", response_model=ReportOut)
def get_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = _report_or_404(db, report_id)
    return report_out(db, report, current_user)


@router.patch("/{report_id}", response_model=ReportOut)
def update_report(
    report_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = _report_or_404(db, report_id)
    if report.reporter_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only edit your own report")
    allowed = {"name", "category", "description", "location", "occurred_at"}
    for key, value in payload.items():
        if key in allowed and value is not None:
            setattr(report, key, value)
    report.text_embedding, text_engine = embedding_service.embed_text(
        f"{report.name} {report.category} {report.description} {report.location}"
    )
    report.embedding_engine = (
        f"{report.embedding_engine.split(' / ')[0]} / {text_engine}"
        if " / " in report.embedding_engine
        else text_engine
    )
    db.commit()
    db.refresh(report)
    try:
        recompute_for_report(db, report, notify=False, commit=True)
    except Exception:
        logger.exception("Match recomputation failed after report update")
        db.rollback()
    return report_out(db, report, current_user)


@router.get("/{report_id}/matches", response_model=MatchList)
def get_report_matches(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = _report_or_404(db, report_id)
    matches = get_matches_for_report(db, report, settings.match_top_k)
    return {
        "report_id": report.id,
        "engine": matches[0].engine if matches else "Multi-signal engine",
        "weights": matching_weights(),
        "items": [match_out(match, report.id) for match in matches],
    }


@router.post("/{report_id}/recompute", response_model=MatchList)
def recompute_matches(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = _report_or_404(db, report_id)
    if report.reporter_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the reporter or an admin can recompute")
    matches = recompute_for_report(db, report, notify=False, commit=True)
    matches = sorted(matches, key=lambda item: item.total_score, reverse=True)[: settings.match_top_k]
    return {
        "report_id": report.id,
        "engine": matches[0].engine if matches else "Multi-signal engine",
        "weights": matching_weights(),
        "items": [match_out(match, report.id) for match in matches],
    }
