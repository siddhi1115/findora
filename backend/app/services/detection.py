"""Optional YOLO object detection with a transparent heuristic fallback."""

from __future__ import annotations

import threading
from pathlib import Path

from PIL import Image, ImageOps

from ..config import settings


class DetectionService:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._model = None
        self._attempted = False
        self._reason = "YOLO is disabled by default."

    def _try_model(self):
        if self._attempted:
            return self._model
        with self._lock:
            if self._attempted:
                return self._model
            self._attempted = True
            if not settings.enable_yolo:
                self._reason = "YOLO disabled (set ENABLE_YOLO=true to opt in)."
                return None
            try:
                from ultralytics import YOLO  # type: ignore

                self._model = YOLO(settings.yolo_model)
                self._reason = f"YOLO active ({settings.yolo_model})."
            except Exception as exc:  # pragma: no cover - environment dependent
                self._reason = f"YOLO unavailable; heuristic fallback used. ({exc})"
                self._model = None
            return self._model

    def detect(self, image_path: str | Path, category: str) -> tuple[list[str], str]:
        model = self._try_model()
        if model is not None:
            try:  # pragma: no cover - environment dependent
                results = model(str(image_path), verbose=False)
                labels: list[str] = []
                for result in results:
                    names = result.names
                    for box in result.boxes:
                        label = names[int(box.cls[0])]
                        confidence = float(box.conf[0])
                        if confidence >= 0.25:
                            labels.append(f"{label} ({confidence:.0%})")
                unique = list(dict.fromkeys(labels))[:8]
                return unique or [category], "YOLO object detector"
            except Exception as exc:  # pragma: no cover
                self._reason = f"YOLO inference failed; heuristic fallback used. ({exc})"
        return self._heuristic(image_path, category), "Heuristic fallback (non-YOLO)"

    @staticmethod
    def _heuristic(image_path: str | Path, category: str) -> list[str]:
        labels = [category]
        try:
            with Image.open(image_path) as raw:
                image = ImageOps.exif_transpose(raw).convert("RGB")
                image.thumbnail((96, 96))
                pixels = list(image.getdata())
                average = tuple(
                    sum(pixel[channel] for pixel in pixels) // len(pixels)
                    for channel in range(3)
                )
                red, green, blue = average
                if max(average) < 60:
                    labels.append("dark tones")
                elif min(average) > 200:
                    labels.append("light tones")
                elif red > green * 1.25 and red > blue * 1.25:
                    labels.append("warm/red tones")
                elif blue > red * 1.2:
                    labels.append("cool/blue tones")
                else:
                    labels.append("mixed colours")
                width, height = image.size
                labels.append("portrait orientation" if height > width else "landscape orientation")
        except Exception:
            pass
        return labels

    def status(self) -> dict:
        model = self._try_model()
        return {
            "engine": "YOLO object detector" if model is not None else "Heuristic fallback (non-YOLO)",
            "available": model is not None,
            "reason": self._reason,
        }


detection_service = DetectionService()
