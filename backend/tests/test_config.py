from app.core.config import (
    DEFAULT_AUTH_SECRET,
    DEFAULT_DATABASE_URL,
    Settings,
    deployment_secret_error,
)


def _database_url(value: str) -> str:
    return Settings(_env_file=None, DATABASE_URL=value).DATABASE_URL


def test_postgres_scheme_is_normalised_to_psycopg():
    assert (
        _database_url("postgres://user:pass@host:5432/db")
        == "postgresql+psycopg://user:pass@host:5432/db"
    )


def test_postgresql_scheme_is_normalised_to_psycopg():
    assert (
        _database_url("postgresql://user:pass@host:5432/db")
        == "postgresql+psycopg://user:pass@host:5432/db"
    )


def test_psycopg_url_is_left_alone():
    value = "postgresql+psycopg://user:pass@host:5432/db"
    assert _database_url(value) == value


def test_sqlite_url_is_left_alone():
    assert _database_url(DEFAULT_DATABASE_URL) == DEFAULT_DATABASE_URL


def test_default_secret_blocks_production():
    message = deployment_secret_error(DEFAULT_AUTH_SECRET, allow_anonymous=False)

    assert message is not None
    assert "AUTH_SECRET" in message


def test_secret_is_allowed_for_anonymous_or_custom_values():
    assert deployment_secret_error(DEFAULT_AUTH_SECRET, allow_anonymous=True) is None
    assert deployment_secret_error("x" * 40, allow_anonymous=False) is None
    assert deployment_secret_error("x" * 40, allow_anonymous=True) is None
