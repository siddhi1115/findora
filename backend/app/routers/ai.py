from __future__ import annotations

from fastapi import APIRouter, Depends

from .. import __version__
from ..config import settings
from ..deps import get_current_user
from ..models import User
from ..schemas import (
    SuggestDescriptionRequest,
    SuggestDescriptionResponse,
    SystemStatus,
    VerificationQuestionsRequest,
    VerificationQuestionsResponse,
)
from ..services.ai_assist import DISCLAIMER, ai_service
from ..services.detection import detection_service
from ..services.embeddings import embedding_service
from ..services.matching import matching_weights
from ..services.vector_store import vector_store

router = APIRouter(tags=["AI Assistance"])


def system_status_payload() -> dict:
    embedding_status = embedding_service.status()
    vector_status = vector_store.status()
    detection_status = detection_service.status()
    llm_engine = (
        "Amazon Bedrock (configured)"
        if settings.enable_bedrock
        else "Rule-based fallback (Bedrock disabled)"
    )
    ai_mode = (
        "CLIP + FAISS + Bedrock"
        if embedding_status["clip_available"] and vector_status["available"] and settings.enable_bedrock
        else "Local fallback mode"
    )
    return {
        "app": "FINDORA",
        "version": __version__,
        "image_engine": embedding_status["image_engine"],
        "text_engine": embedding_status["text_engine"],
        "vector_engine": vector_status["engine"],
        "detection_engine": detection_status["engine"],
        "llm_engine": llm_engine,
        "ai_mode_label": ai_mode,
        "clipless_fallback": not embedding_status["clip_available"],
        "faiss_available": vector_status["available"],
        "clip_available": embedding_status["clip_available"],
        "weights": matching_weights(),
        "message": (
            "Running fully locally. AI assists with suggestions and matching only; "
            "ownership approval is always performed by an administrator."
        ),
    }


@router.get("/ai/status", response_model=SystemStatus)
def ai_status(current_user: User = Depends(get_current_user)):
    return system_status_payload()


@router.post("/ai/suggest-description", response_model=SuggestDescriptionResponse)
def suggest_description(
    payload: SuggestDescriptionRequest,
    current_user: User = Depends(get_current_user),
):
    suggestion, source = ai_service.suggest_description(
        payload.item_type,
        payload.name,
        payload.category,
        payload.location,
        payload.keywords,
    )
    return {"suggestion": suggestion, "source": source, "disclaimer": DISCLAIMER}


@router.post("/ai/verification-questions", response_model=VerificationQuestionsResponse)
def verification_questions(
    payload: VerificationQuestionsRequest,
    current_user: User = Depends(get_current_user),
):
    questions, source = ai_service.verification_questions(
        payload.report_name, payload.category, payload.description
    )
    return {"questions": questions, "source": source, "disclaimer": DISCLAIMER}
