"""Image storage abstraction.

The MVP writes to local disk. `S3ImageStorage` is a drop-in future adapter and is
only activated when explicitly configured; local execution never imports boto3
and never needs AWS credentials.
"""

from __future__ import annotations

import io
import uuid
from pathlib import Path
from typing import Protocol

from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from ..config import settings

ALLOWED_FORMATS = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
    "GIF": ".gif",
}


class ImageStorage(Protocol):
    def save(self, upload: UploadFile, folder: str = "reports") -> tuple[str, str]:
        """Return (public_url, storage_key)."""


def _read_and_validate(upload: UploadFile) -> tuple[bytes, str, str]:
    content_type = (upload.content_type or "").lower()
    if content_type and not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image uploads are accepted")
    raw = upload.file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded image is empty")
    if len(raw) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds the {settings.max_upload_mb} MB limit",
        )
    try:
        with Image.open(io.BytesIO(raw)) as image:
            image.verify()
        with Image.open(io.BytesIO(raw)) as image:
            image_format = (image.format or "JPEG").upper()
            width, height = image.size
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=400, detail="Invalid or unreadable image file") from None
    if image_format not in ALLOWED_FORMATS:
        raise HTTPException(
            status_code=400, detail="Supported formats: JPEG, PNG, WEBP, GIF"
        )
    if width > 8000 or height > 8000:
        raise HTTPException(status_code=400, detail="Image dimensions are too large")
    return raw, ALLOWED_FORMATS[image_format], image_format


class LocalImageStorage:
    def save(self, upload: UploadFile, folder: str = "reports") -> tuple[str, str]:
        raw, extension, _ = _read_and_validate(upload)
        target_dir = settings.upload_dir / folder
        target_dir.mkdir(parents=True, exist_ok=True)
        filename = f"{uuid.uuid4().hex}{extension}"
        target = target_dir / filename
        target.write_bytes(raw)
        public_url = f"/uploads/{folder}/{filename}"
        return public_url, f"{folder}/{filename}"


class S3ImageStorage:
    """Future adapter. Not constructed during local execution."""

    def __init__(self, bucket: str, prefix: str = "findora/uploads") -> None:
        if not bucket:
            raise ValueError("S3_BUCKET must be configured")
        self.bucket = bucket
        self.prefix = prefix.strip("/")

    def save(self, upload: UploadFile, folder: str = "reports") -> tuple[str, str]:
        try:
            import boto3  # type: ignore
        except ImportError as exc:  # pragma: no cover - requires AWS extra
            raise RuntimeError("Install the optional 'boto3' dependency for S3") from exc
        raw, extension, image_format = _read_and_validate(upload)
        key = f"{self.prefix}/{folder}/{uuid.uuid4().hex}{extension}"
        client = boto3.client("s3", region_name=settings.aws_region)
        client.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=raw,
            ContentType=f"image/{image_format.lower()}",
            CacheControl="public, max-age=31536000",
        )
        return f"/uploads/{key}", key


def get_image_storage() -> ImageStorage:
    if settings.s3_bucket:
        return S3ImageStorage(settings.s3_bucket, settings.aws_s3_prefix)
    return LocalImageStorage()


image_storage = get_image_storage()
