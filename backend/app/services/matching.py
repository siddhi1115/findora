"""Multi-signal LOST ↔ FOUND matching engine.

Weights default to 40% image, 30% text, 20% location, 10% time and are
configurable through environment variables. Only a lost report is compared with a
found report; like-for-like pairs are intentionally excluded.
"""

from __future__ import annotations

import difflib
import math
import re
from datetime import datetime

from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from ..config import settings
from ..models import Match, Notification, Report
from .embeddings import embedding_service
from .vector_store import vector_store

_STOPWORDS = {
    "at",
    "in",
    "on",
    "near",
    "the",
    "a",
    "an",
    "of",
    "and",
    "to",
    "campus",
    "university",
    "block",
}
_PUNCTUATION = re.compile(r"[^a-z0-9\s]")


def cosine_similarity(left: list[float] | None, right: list[float] | None) -> float:
    if not left or not right:
        return 0.0
    size = min(len(left), len(right))
    dot = sum(left[index] * right[index] for index in range(size))
    left_norm = math.sqrt(sum(value * value for value in left[:size]))
    right_norm = math.sqrt(sum(value * value for value in right[:size]))
    if left_norm == 0 or right_norm == 0:
        return 0.0
    return max(0.0, min(1.0, dot / (left_norm * right_norm)))


def location_similarity(left: str, right: str) -> float:
    def normalize(value: str) -> str:
        return re.sub(r"\s+", " ", _PUNCTUATION.sub(" ", value.lower())).strip()

    def tokens(value: str) -> set[str]:
        return {token for token in value.split() if token not in _STOPWORDS and len(token) > 1}

    left_normalized, right_normalized = normalize(left), normalize(right)
    if not left_normalized or not right_normalized:
        return 0.0
    if left_normalized == right_normalized:
        return 1.0
    left_tokens, right_tokens = tokens(left_normalized), tokens(right_normalized)
    jaccard = (
        len(left_tokens & right_tokens) / len(left_tokens | right_tokens)
        if left_tokens | right_tokens
        else 0.0
    )
    containment = 0.0
    if left_normalized in right_normalized or right_normalized in left_normalized:
        containment = 0.92
    sequence = difflib.SequenceMatcher(None, left_normalized, right_normalized).ratio()
    # Token overlap is more meaningful for campus location phrasing than raw edits.
    return round(max(containment, 0.6 * jaccard + 0.4 * sequence), 4)


def time_similarity(left: datetime, right: datetime) -> float:
    delta_hours = abs((left - right).total_seconds()) / 3600.0
    score = math.exp(-delta_hours / max(1.0, settings.match_time_scale_hours))
    return round(max(0.02, min(1.0, score)), 4)


def _engine_label() -> str:
    embedding_status = embedding_service.status()
    vector_status = vector_store.status()
    image = "CLIP" if embedding_status["clip_available"] else "perceptual-fallback"
    text = "CLIP-text" if embedding_status["clip_available"] else "lexical-fallback"
    vectors = "FAISS" if vector_status["available"] else "numpy-cosine"
    return f"{image} image + {text} text + {vectors}"


def recompute_for_report(
    db: Session, report: Report, notify: bool = True, commit: bool = False
) -> list[Match]:
    """Recompute every candidate pair involving one report and persist the scores."""
    opposite_type = "found" if report.item_type == "lost" else "lost"
    candidates = list(
        db.scalars(
            select(Report).where(
                Report.item_type == opposite_type,
                Report.id != report.id,
                Report.status.in_(["active", "claimed"]),
            )
        )
    )
    image_vectors = [
        (candidate.id, candidate.image_embedding)
        for candidate in candidates
        if candidate.image_embedding
    ]
    if image_vectors and report.image_embedding:
        retrieval_limit = max(30, settings.match_top_k * 8)
        retrieved = vector_store.search(
            image_vectors, report.image_embedding, min(retrieval_limit, len(candidates))
        )
        retrieved_ids = {report_id for report_id, _ in retrieved}
        # Never discard reports that cannot be image-compared: text/location/time
        # signals can still produce a strong legitimate match.
        candidates = [
            candidate
            for candidate in candidates
            if candidate.id in retrieved_ids or not candidate.image_embedding
        ]

    weights = settings.normalized_weights
    engine = _engine_label()
    candidate_ids: set[int] = set()
    saved: list[Match] = []

    for candidate in candidates:
        if report.item_type == "lost":
            lost_report, found_report = report, candidate
        else:
            lost_report, found_report = candidate, report

        image_score = cosine_similarity(report.image_embedding, candidate.image_embedding)
        text_score = cosine_similarity(report.text_embedding, candidate.text_embedding)
        location_score = location_similarity(report.location, candidate.location)
        time_score = time_similarity(report.occurred_at, candidate.occurred_at)

        total_score = (
            weights["image"] * image_score
            + weights["text"] * text_score
            + weights["location"] * location_score
            + weights["time"] * time_score
        )
        total_score = round(max(0.0, min(1.0, total_score)), 4)
        candidate_ids.add(candidate.id)

        existing = db.scalar(
            select(Match).where(
                Match.lost_report_id == lost_report.id,
                Match.found_report_id == found_report.id,
            )
        )
        if total_score < settings.match_min_score:
            if existing:
                db.delete(existing)
            continue
        if existing:
            match = existing
        else:
            match = Match(lost_report_id=lost_report.id, found_report_id=found_report.id)
            db.add(match)
        match.image_score = round(image_score, 4)
        match.text_score = round(text_score, 4)
        match.location_score = round(location_score, 4)
        match.time_score = round(time_score, 4)
        match.total_score = total_score
        match.engine = engine
        saved.append(match)

    # Remove scores that fell below the threshold during a recompute.
    stale_query = delete(Match).where(
        or_(Match.lost_report_id == report.id, Match.found_report_id == report.id)
    )
    if candidate_ids:
        stale_query = stale_query.where(
            ~or_(
                Match.lost_report_id.in_(candidate_ids),
                Match.found_report_id.in_(candidate_ids),
            )
        )
    db.execute(stale_query.execution_options(synchronize_session=False))

    db.flush()
    saved.sort(key=lambda match: match.total_score, reverse=True)

    if notify and saved:
        strong = [match for match in saved if match.total_score >= 0.45]
        if strong:
            best = strong[0]
            db.add(
                Notification(
                    user_id=report.reporter_id,
                    title=f"{len(strong)} potential match{'es' if len(strong) != 1 else ''} found",
                    message=(
                        f'FINDORA found {len(strong)} possible match'
                        f'{"es" if len(strong) != 1 else ""} for "{report.name}". '
                        f"Best confidence: {best.total_score:.0%}. Review the match details "
                        "and submit a private claim if it is yours."
                    ),
                    type="match",
                    link=f"/reports/{report.id}",
                )
            )
    if commit:
        db.commit()
        for match in saved:
            db.refresh(match)
    return saved


def get_matches_for_report(db: Session, report: Report, limit: int | None = None) -> list[Match]:
    limit = limit or settings.match_top_k
    statement = (
        select(Match)
        .where(or_(Match.lost_report_id == report.id, Match.found_report_id == report.id))
        .order_by(Match.total_score.desc())
        .limit(limit)
    )
    return list(db.scalars(statement))


def matching_weights() -> dict[str, float]:
    return settings.normalized_weights
