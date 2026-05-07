"""expand task schedule types

Revision ID: d4e5f6a7b8c9
Revises: c3d4e5f6a7b8
Create Date: 2026-05-07 15:20:00.000000
"""

from alembic import op


# revision identifiers, used by Alembic.
revision = "d4e5f6a7b8c9"
down_revision = "c3d4e5f6a7b8"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE tasks MODIFY COLUMN schedule_type "
        "ENUM('one_time', 'daily', 'weekly', 'monthly', 'yearly') NOT NULL DEFAULT 'daily'"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE tasks MODIFY COLUMN schedule_type "
        "ENUM('one_time', 'daily', 'weekly') NOT NULL DEFAULT 'daily'"
    )