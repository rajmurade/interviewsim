import json
from typing import Protocol

import httpx
from fastapi import HTTPException

from app.core.config import settings


class LLMError(Exception):
    """The LLM did not return a usable JSON object."""


class LLMClient(Protocol):
    def complete_json(self, system: str, user: str) -> dict: ...


class OpenRouterLLMClient:
    def __init__(self, api_key: str, model: str, base_url: str) -> None:
        self._api_key = api_key
        self._model = model
        self._base_url = base_url.rstrip("/")

    def complete_json(self, system: str, user: str) -> dict:
        payload = {
            "model": self._model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "response_format": {"type": "json_object"},
        }
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
        }
        try:
            response = httpx.post(
                f"{self._base_url}/chat/completions",
                json=payload,
                headers=headers,
                timeout=30.0,
            )
            response.raise_for_status()
            content = response.json()["choices"][0]["message"]["content"]
            data = json.loads(content)
        except (httpx.HTTPError, KeyError, IndexError, TypeError, ValueError) as exc:
            # Class name only: never echo the key, request, or candidate answer.
            raise LLMError(f"LLM request failed ({exc.__class__.__name__})") from exc
        if not isinstance(data, dict):
            raise LLMError("LLM returned JSON that is not an object")
        return data


def get_llm() -> LLMClient:
    if not settings.LLM_API_KEY or not settings.LLM_MODEL:
        raise HTTPException(status_code=503, detail="LLM is not configured")
    return OpenRouterLLMClient(
        api_key=settings.LLM_API_KEY,
        model=settings.LLM_MODEL,
        base_url=settings.LLM_BASE_URL,
    )
