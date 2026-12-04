"""Image/text embedding service with an honest local fallback.

CLIP is used only when `open_clip` and torch are installed and model loading
succeeds. Otherwise FINDORA uses a deterministic perceptual image descriptor and
a lexical hashing text descriptor. The API always reports which engine produced a
vector; fallback vectors are never presented as CLIP embeddings.
"""

from __future__ import annotations

import hashlib
import io
import math
import re
import threading
from pathlib import Path

from PIL import Image, ImageOps

from ..config import settings

_TOKEN_RE = re.compile(r"[a-z0-9]+")


class EmbeddingService:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._clip_attempted = False
        self._clip_model = None
        self._clip_preprocess = None
        self._clip_tokenizer = None
        self._clip_reason = "CLIP has not been initialised."
        self._clip_error = ""

    # ------------------------------- CLIP ---------------------------------
    def _try_clip(self) -> bool:
        if self._clip_model is not None:
            return True
        if self._clip_attempted:
            return False
        with self._lock:
            if self._clip_attempted:
                return self._clip_model is not None
            self._clip_attempted = True
            if settings.embedding_backend == "fallback":
                self._clip_reason = "CLIP disabled by EMBEDDING_BACKEND=fallback."
                return False
            if settings.embedding_backend == "auto" and not settings.allow_model_download:
                self._clip_reason = (
                    "CLIP not loaded: open_clip weights may need downloading. "
                    "Set ALLOW_MODEL_DOWNLOAD=true to enable."
                )
                return False
            try:
                import open_clip  # type: ignore
                import torch  # type: ignore

                model, _, preprocess = open_clip.create_model_and_transforms(
                    settings.clip_model_name,
                    pretrained=settings.clip_pretrained,
                    device="cpu",
                )
                model.eval()
                tokenizer = open_clip.get_tokenizer(settings.clip_model_name)
                self._clip_model = model
                self._clip_preprocess = preprocess
                self._clip_tokenizer = tokenizer
                self._torch = torch
                self._clip_reason = (
                    f"CLIP active ({settings.clip_model_name}/{settings.clip_pretrained})."
                )
                return True
            except Exception as exc:  # pragma: no cover - environment dependent
                self._clip_error = str(exc)
                self._clip_reason = f"CLIP unavailable; using local fallback. ({exc})"
                self._clip_model = None
                return False

    @property
    def clip_available(self) -> bool:
        return self._try_clip()

    # ------------------------------ images --------------------------------
    def embed_image(self, image_input: str | Path | bytes) -> tuple[list[float], str]:
        if self._try_clip():
            try:
                return self._clip_image(image_input), "CLIP image encoder"
            except Exception as exc:  # pragma: no cover - environment dependent
                self._clip_reason = f"CLIP inference failed; using fallback. ({exc})"
        return self._fallback_image(image_input), "Perceptual color+grid fallback (non-CLIP)"

    def _clip_image(self, image_input: str | Path | bytes) -> list[float]:
        from PIL import Image as PILImage

        if isinstance(image_input, bytes):
            image = PILImage.open(io.BytesIO(image_input))
        else:
            image = PILImage.open(image_input)
        image = ImageOps.exif_transpose(image).convert("RGB")
        tensor = self._clip_preprocess(image).unsqueeze(0)
        with self._torch.no_grad():
            features = self._clip_model.encode_image(tensor)
            features = features / features.norm(dim=-1, keepdim=True)
        return [round(float(value), 6) for value in features[0].tolist()]

    @staticmethod
    def _fallback_image(image_input: str | Path | bytes) -> list[float]:
        """A perceptual descriptor: colour histogram + spatial colour grid."""
        if isinstance(image_input, bytes):
            source = io.BytesIO(image_input)
        else:
            source = image_input
        with Image.open(source) as raw:
            image = ImageOps.exif_transpose(raw).convert("RGB")
            image.thumbnail((512, 512))
            # 12x12 spatial colour grid = 432 dimensions.
            grid = image.resize((12, 12), Image.Resampling.BILINEAR)
            values: list[float] = []
            for red, green, blue in grid.getdata():
                values.extend((red / 255.0, green / 255.0, blue / 255.0))
            # Per-channel 16-bin histogram = 48 dimensions.
            for channel in image.split():
                histogram = channel.histogram()
                bins = [sum(histogram[i : i + 16]) for i in range(0, 256, 16)]
                total = sum(bins) or 1
                values.extend((count / total) * 2.0 for count in bins)
        # Weighted normalisation gives colour structure more influence than raw
        # pixel placement while still retaining layout information.
        for index in range(432, len(values)):
            values[index] *= 1.4
        return _l2_normalize(values)

    # ------------------------------- text ---------------------------------
    def embed_text(self, text: str) -> tuple[list[float], str]:
        if self._try_clip():
            try:
                return self._clip_text(text), "CLIP text encoder"
            except Exception as exc:  # pragma: no cover - environment dependent
                self._clip_reason = f"CLIP text inference failed; using fallback. ({exc})"
        return self._fallback_text(text), "Lexical hashing fallback (non-CLIP)"

    def _clip_text(self, text: str) -> list[float]:
        tokens = self._clip_tokenizer([text[:1200]])
        with self._torch.no_grad():
            features = self._clip_model.encode_text(tokens)
            features = features / features.norm(dim=-1, keepdim=True)
        return [round(float(value), 6) for value in features[0].tolist()]

    @staticmethod
    def _fallback_text(text: str, dimensions: int = 384) -> list[float]:
        normalized = text.lower().strip()
        tokens = _TOKEN_RE.findall(normalized)
        vector = [0.0] * dimensions
        if not tokens:
            return vector

        def add(term: str, weight: float) -> None:
            digest = hashlib.blake2b(term.encode("utf-8"), digest_size=8).digest()
            index = int.from_bytes(digest[:4], "little") % dimensions
            sign = -1.0 if digest[4] & 1 else 1.0
            vector[index] += sign * weight

        for token in tokens:
            add(f"w:{token}", 1.0)
            if len(token) >= 5:
                add(f"p:{token[:5]}", 0.25)
        joined = f" {' '.join(tokens)} "
        for index in range(len(joined) - 2):
            trigram = joined[index : index + 3]
            if trigram.strip():
                add(f"c:{trigram}", 0.22)
        return _l2_normalize(vector)

    # ------------------------------ status --------------------------------
    def status(self) -> dict:
        available = self._try_clip()
        suffix = "CLIP unavailable"
        if not available:
            suffix = "CLIP unavailable"
        return {
            "clip_available": available,
            "image_engine": (
                "CLIP image encoder"
                if available
                else "Perceptual color+grid fallback (non-CLIP)"
            ),
            "text_engine": (
                "CLIP text encoder" if available else "Lexical hashing fallback (non-CLIP)"
            ),
            "reason": self._clip_reason,
        }


def _l2_normalize(values: list[float]) -> list[float]:
    norm = math.sqrt(sum(value * value for value in values))
    if norm == 0:
        return [round(value, 6) for value in values]
    return [round(value / norm, 6) for value in values]


embedding_service = EmbeddingService()
