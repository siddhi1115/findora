"""Pydantic request/response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


# ----------------------------- auth ---------------------------------------
class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    student_id: str | None = Field(default=None, max_length=50)
    department: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=40)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    department: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=40)


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    initials: str
    department: str | None = None
    avatar_color: str
    role: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str
    student_id: str | None
    department: str | None
    phone: str | None
    avatar_color: str
    initials: str
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_at: int
    user: UserOut


# ----------------------------- reports ------------------------------------
class ReportCreate(BaseModel):
    item_type: Literal["lost", "found"]
    name: str = Field(min_length=2, max_length=160)
    category: str = Field(min_length=2, max_length=60)
    description: str = Field(min_length=10, max_length=4000)
    location: str = Field(min_length=2, max_length=160)
    occurred_at: datetime

    @field_validator("occurred_at")
    @classmethod
    def strip_timezone(cls, value: datetime) -> datetime:
        return value.replace(tzinfo=None)


class ReportUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    category: str | None = Field(default=None, min_length=2, max_length=60)
    description: str | None = Field(default=None, min_length=10, max_length=4000)
    location: str | None = Field(default=None, min_length=2, max_length=160)
    occurred_at: datetime | None = None
    status: Literal["active", "claimed", "recovered", "closed"] | None = None


class ReportOut(BaseModel):
    id: int
    reference: str
    item_type: str
    name: str
    category: str
    description: str
    location: str
    occurred_at: datetime
    status: str
    image_url: str | None
    detected_labels: list | None
    detection_engine: str
    embedding_engine: str
    reporter_id: int
    reporter: UserSummary
    claim_count: int = 0
    pending_claim_count: int = 0
    has_claimed: bool = False
    match_count: int = 0
    top_match_score: float | None = None
    created_at: datetime
    updated_at: datetime


class ReportList(BaseModel):
    items: list[ReportOut]
    total: int
    page: int
    page_size: int
    pages: int


class MatchedReport(BaseModel):
    id: int
    reference: str
    name: str
    category: str
    item_type: str
    location: str
    occurred_at: datetime
    status: str
    image_url: str | None


class MatchOut(BaseModel):
    id: int
    lost_report_id: int
    found_report_id: int
    image_score: float
    text_score: float
    location_score: float
    time_score: float
    total_score: float
    engine: str
    other_report: MatchedReport
    updated_at: datetime


class MatchList(BaseModel):
    report_id: int
    engine: str
    weights: dict[str, float]
    items: list[MatchOut]


# ----------------------------- claims -------------------------------------
class ClaimCreate(BaseModel):
    ownership_answer: str = Field(
        min_length=20,
        max_length=2000,
        description="Private identifying detail; only visible to the claimant and admins.",
    )
    contact_phone: str | None = Field(default=None, max_length=40)


class ClaimOut(BaseModel):
    id: int
    reference: str
    report_id: int
    claimant_id: int
    claimant: UserSummary | None = None
    report: ReportOut | None = None
    ownership_answer: str
    contact_phone: str | None
    status: str
    admin_note: str | None
    reviewed_at: datetime | None
    recovered_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ClaimDecision(BaseModel):
    admin_note: str | None = Field(default=None, max_length=2000)


# ----------------------------- notifications ------------------------------
class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    message: str
    type: str
    link: str | None
    is_read: bool
    created_at: datetime


class NotificationList(BaseModel):
    items: list[NotificationOut]
    unread: int


# ----------------------------- dashboards ---------------------------------
class StudentDashboard(BaseModel):
    reports_total: int
    lost_total: int
    found_total: int
    active_total: int
    matches_total: int
    claims_total: int
    pending_claims: int
    unread_notifications: int
    recent_reports: list[ReportOut]
    recent_matches: list[MatchOut]
    recent_claims: list[ClaimOut]


class AdminDashboard(BaseModel):
    total_reports: int
    lost_reports: int
    found_reports: int
    active_reports: int
    recovered_reports: int
    pending_claims: int
    approved_claims: int
    total_students: int
    matches_total: int
    recovery_rate: float
    category_breakdown: list[dict]
    status_breakdown: list[dict]
    recent_claims: list[ClaimOut]
    recent_reports: list[ReportOut]


# ----------------------------- AI -----------------------------------------
class SuggestDescriptionRequest(BaseModel):
    item_type: Literal["lost", "found"] = "lost"
    name: str = Field(min_length=1, max_length=160)
    category: str = Field(default="Other", max_length=60)
    location: str = Field(default="", max_length=160)
    keywords: str = Field(default="", max_length=500)


class SuggestDescriptionResponse(BaseModel):
    suggestion: str
    source: str
    disclaimer: str


class VerificationQuestionsRequest(BaseModel):
    report_name: str = Field(min_length=1, max_length=160)
    category: str = Field(default="Other", max_length=60)
    description: str = Field(default="", max_length=2000)


class VerificationQuestionsResponse(BaseModel):
    questions: list[str]
    source: str
    disclaimer: str


class SystemStatus(BaseModel):
    app: str
    version: str
    image_engine: str
    text_engine: str
    vector_engine: str
    detection_engine: str
    llm_engine: str
    ai_mode_label: str
    clipless_fallback: bool
    faiss_available: bool
    clip_available: bool
    weights: dict[str, float]
    message: str
