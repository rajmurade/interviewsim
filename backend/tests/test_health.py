from app.core.config import settings


def test_health_reports_llm_offline(client, monkeypatch):
    monkeypatch.setattr(settings, "LLM_API_KEY", "")
    monkeypatch.setattr(settings, "LLM_MODEL", "")

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "llm_configured": False}


def test_health_reports_llm_configured(client, monkeypatch):
    monkeypatch.setattr(settings, "LLM_API_KEY", "test-key")
    monkeypatch.setattr(settings, "LLM_MODEL", "test-model")

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "llm_configured": True}
