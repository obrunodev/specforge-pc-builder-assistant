"""Create initial build, build_part, session, and session_message tables.

Revision ID: 0001_initial_tables
Revises:
Create Date: 2026-12-04 20:00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0001_initial_tables"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "build",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("risk_tier", sa.String(length=32), nullable=False),
        sa.Column("price_band", sa.String(length=32), nullable=False),
        sa.Column("intake_json", sa.Text(), nullable=False),
        sa.Column("recommendation_json", sa.Text(), nullable=False),
        sa.Column("contract_version", sa.String(length=32), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_build_title", "build", ["title"], unique=False)
    op.create_index("ix_build_created_at", "build", ["created_at"], unique=False)
    op.create_index("ix_build_risk_tier", "build", ["risk_tier"], unique=False)
    op.create_index("ix_build_price_band", "build", ["price_band"], unique=False)

    op.create_table(
        "build_part",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("build_id", sa.String(), nullable=False),
        sa.Column("slot", sa.String(length=32), nullable=False),
        sa.Column("part_id", sa.String(length=120), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("brand", sa.String(length=80), nullable=False),
        sa.ForeignKeyConstraint(["build_id"], ["build.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_build_part_build_id", "build_part", ["build_id"], unique=False)
    op.create_index("ix_build_part_slot", "build_part", ["slot"], unique=False)
    op.create_index("ix_build_part_part_id", "build_part", ["part_id"], unique=False)

    op.create_table(
        "session",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("intake_json", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_session_created_at", "session", ["created_at"], unique=False)

    op.create_table(
        "session_message",
        sa.Column("id", sa.String(), nullable=False),
        sa.Column("session_id", sa.String(), nullable=False),
        sa.Column("role", sa.String(length=16), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("mascot_state", sa.String(length=32), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["session_id"], ["session.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_session_message_session_id", "session_message", ["session_id"], unique=False
    )
    op.create_index(
        "ix_session_message_created_at", "session_message", ["created_at"], unique=False
    )


def downgrade() -> None:
    op.drop_table("session_message")
    op.drop_table("session")
    op.drop_table("build_part")
    op.drop_table("build")
