from sqlalchemy.engine import Engine
from sqlmodel import create_engine

from app.core.config import Settings, get_settings


def create_db_engine(settings: Settings | None = None) -> Engine:
    """Create a SQLAlchemy/SQLModel engine for the configured database URL."""
    cfg = settings or get_settings()
    url = cfg.resolved_database_url()
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    return create_engine(url, echo=False, connect_args=connect_args)
