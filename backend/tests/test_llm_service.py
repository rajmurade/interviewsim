import httpx
import pytest

from app.services.llm_service import LLMError, OpenRouterLLMClient


def test_llm_error_does_not_leak_the_api_key(monkeypatch):
    key = "test-key-not-a-real-secret-123456"

    def boom(*_args, **_kwargs):
        raise httpx.ConnectError(f"connection failed with {key}")

    monkeypatch.setattr(httpx, "post", boom)
    client = OpenRouterLLMClient(
        api_key=key, model="test-model", base_url="http://example.invalid"
    )

    with pytest.raises(LLMError) as caught:
        client.complete_json("system", "user")

    assert key not in str(caught.value)
    assert "ConnectError" in str(caught.value)
