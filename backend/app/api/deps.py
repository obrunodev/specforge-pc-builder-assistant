from collections.abc import Iterator

from fastapi import Request
from sqlmodel import Session


def get_db_session(request: Request) -> Iterator[Session]:
    """Yield a SQLModel session bound to the app's configured engine."""
    engine = request.app.state.db_engine
    with Session(engine) as session:
        yield session
