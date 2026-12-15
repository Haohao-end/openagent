"""widen app icon column to fit generated SVG data URIs

Revision ID: f1a2b3c4d5e6
Revises: a3b4c5d6e7f8
Create Date: 2026-12-15 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "f1a2b3c4d5e6"
down_revision = "a3b4c5d6e7f8"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("app", schema=None) as batch_op:
        batch_op.alter_column(
            "icon",
            existing_type=sa.String(length=255),
            type_=sa.String(length=1024),
            existing_nullable=False,
            existing_server_default=sa.text("''::character varying"),
        )


def downgrade():
    with op.batch_alter_table("app", schema=None) as batch_op:
        batch_op.alter_column(
            "icon",
            existing_type=sa.String(length=1024),
            type_=sa.String(length=255),
            existing_nullable=False,
            existing_server_default=sa.text("''::character varying"),
        )
