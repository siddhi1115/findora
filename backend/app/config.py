"""Environment-driven configuration for FINDORA.

No AWS credentials are required for local development. Every cloud integration is
opt-in and falls back to a clearly labelled local implementation.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_DIR = BASE_DIR.parent


def _load_dotenv() -> None:
    """Small dependency-free .env loader (does not overwrite real env vars)."""
    for candidate in (BASE_DIR / ".env", PROJECT_DIR / ".env"):
        if not candidate.exists():
            continue
        for raw_line in candidate.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value


_load_dotenv()


def _env_bool(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _env_float(name: str, default: float) -> float:
    try:
        return float(os.getenv(name, str(default)))
    except (TypeError, ValueError):
        return default


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, str(default)))
    except (TypeError, ValueError):
        return default


def _db_url() -> str:
    raw = os.getenv("DATABASE_URL", "").strip()
    if raw:
        return raw
    return f"sqlite:///{(BASE_DIR / 'findora.db').as_posix()}"


def _upload_dir() -> Path:
    raw = os.getenv("UPLOAD_DIR", "").strip()
    if raw:
        path = Path(raw)
        if not path.is_absolute():
            path = BASE_DIR / path
        return path
    return BASE_DIR / "uploads"


@dataclass(frozen=True)
class Settings:
    app_name: str = "FINDORA"
    app_env: str = os.getenv("APP_ENV", "development")
    api_prefix: str = "/api"
    seed_demo_data: bool = _env_bool("SEED_DEMO_DATA", True)
    database_url: str = field(default_factory=_db_url)
    secret_key: str = os.getenv("SECRET_KEY", "findora-local-dev-secret-change-me")
    access_token_minutes: int = _env_int("ACCESS_TOKEN_MINUTES", 60 * 24)
    upload_dir: Path = field(default_factory=_upload_dir)
    max_upload_mb: int = _env_int("MAX_UPLOAD_MB", 8)
    cors_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
        ).split(",")
        if origin.strip()
    )
    # Optional regex for hosted frontends, e.g. https://.*\.vercel\.app
    cors_origin_regex: str = os.getenv("CORS_ORIGIN_REGEX", "").strip()

    # Matching weights (must add up to 1.0; normalised defensively).
    weight_image: float = _env_float("MATCH_WEIGHT_IMAGE", 0.40)
    weight_text: float = _env_float("MATCH_WEIGHT_TEXT", 0.30)
    weight_location: float = _env_float("MATCH_WEIGHT_LOCATION", 0.20)
    weight_time: float = _env_float("MATCH_WEIGHT_TIME", 0.10)
    match_min_score: float = _env_float("MATCH_MIN_SCORE", 0.18)
    match_top_k: int = _env_int("MATCH_TOP_K", 5)
    match_time_scale_hours: float = _env_float("MATCH_TIME_SCALE_HOURS", 96.0)

    # AI / CV engines. "auto" enables an engine only when its dependency + model work.
    embedding_backend: str = os.getenv("EMBEDDING_BACKEND", "auto").lower()
    clip_model_name: str = os.getenv("CLIP_MODEL_NAME", "ViT-B-32")
    clip_pretrained: str = os.getenv("CLIP_PRETRAINED", "openai")
    allow_model_download: bool = _env_bool("ALLOW_MODEL_DOWNLOAD", False)
    enable_faiss: str = os.getenv("ENABLE_FAISS", "auto").lower()
    enable_yolo: bool = _env_bool("ENABLE_YOLO", False)
    yolo_model: str = os.getenv("YOLO_MODEL", "yolo11n.pt")

    # Optional AWS integrations. Disabled by default; local execution never needs them.
    enable_bedrock: bool = _env_bool("ENABLE_BEDROCK", False)
    aws_region: str = os.getenv("AWS_REGION", "ap-south-1")
    bedrock_model_id: str = os.getenv(
        "BEDROCK_MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0"
    )
    s3_bucket: str = os.getenv("S3_BUCKET", "")
    aws_s3_prefix: str = os.getenv("AWS_S3_PREFIX", "findora/uploads")

    @property
    def normalized_weights(self) -> dict[str, float]:
        weights = {
            "image": max(0.0, self.weight_image),
            "text": max(0.0, self.weight_text),
            "location": max(0.0, self.weight_location),
            "time": max(0.0, self.weight_time),
        }
        total = sum(weights.values())
        if total <= 0:
            return {"image": 0.40, "text": 0.30, "location": 0.20, "time": 0.10}
        return {key: round(value / total, 4) for key, value in weights.items()}


settings = Settings()
settings.upload_dir.mkdir(parents=True, exist_ok=True)
(settings.upload_dir / "samples").mkdir(parents=True, exist_ok=True)
