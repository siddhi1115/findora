"""Optional FAISS candidate retrieval with an exact NumPy fallback."""

from __future__ import annotations

import math
import threading

from ..config import settings


class VectorStore:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._faiss = None
        self._faiss_checked = False
        self._faiss_error = ""

    def _try_faiss(self):
        if self._faiss_checked:
            return self._faiss
        with self._lock:
            if self._faiss_checked:
                return self._faiss
            self._faiss_checked = True
            if settings.enable_faiss == "false":
                self._faiss_error = "FAISS disabled by configuration."
                return None
            try:
                import faiss  # type: ignore

                self._faiss = faiss
            except Exception as exc:  # pragma: no cover - environment dependent
                self._faiss_error = f"FAISS not installed: {exc}"
            return self._faiss

    @property
    def available(self) -> bool:
        return self._try_faiss() is not None

    def search(
        self,
        vectors: list[tuple[int, list[float]]],
        query: list[float],
        k: int,
    ) -> list[tuple[int, float]]:
        """Return (report_id, cosine similarity) candidates, best first."""
        if not vectors:
            return []
        k = min(k, len(vectors))
        faiss = self._try_faiss()
        if faiss is not None:
            try:
                import numpy as np

                dim = len(vectors[0][1])
                index = faiss.IndexFlatIP(dim)
                matrix = np.array(
                    [row for _, row in vectors if len(row) == dim], dtype="float32"
                )
                if matrix.shape[0] == 0:
                    return []
                faiss.normalize_L2(matrix)
                index.add(matrix)
                query_vector = np.array([query], dtype="float32")
                faiss.normalize_L2(query_vector)
                scores, indices = index.search(query_vector, min(k, matrix.shape[0]))
                id_lookup = [report_id for report_id, row in vectors if len(row) == dim]
                results = []
                for score, index_position in zip(scores[0], indices[0]):
                    if index_position < 0:
                        continue
                    results.append((id_lookup[int(index_position)], float(score)))
                return results
            except Exception as exc:  # pragma: no cover - environment dependent
                self._faiss_error = f"FAISS search failed; used NumPy. ({exc})"
        # Exact NumPy fallback (or pure-python if NumPy is also absent).
        scored = [(report_id, _cosine(query, vector)) for report_id, vector in vectors]
        scored.sort(key=lambda row: row[1], reverse=True)
        return scored[:k]

    def status(self) -> dict:
        return {
            "available": self.available,
            "engine": "FAISS IndexFlatIP" if self.available else "NumPy exact cosine fallback",
            "reason": self._faiss_error,
        }


def _cosine(left: list[float], right: list[float]) -> float:
    if not left or not right:
        return 0.0
    size = min(len(left), len(right))
    dot = sum(left[index] * right[index] for index in range(size))
    left_norm = math.sqrt(sum(value * value for value in left[:size]))
    right_norm = math.sqrt(sum(value * value for value in right[:size]))
    if left_norm == 0 or right_norm == 0:
        return 0.0
    return dot / (left_norm * right_norm)


vector_store = VectorStore()
