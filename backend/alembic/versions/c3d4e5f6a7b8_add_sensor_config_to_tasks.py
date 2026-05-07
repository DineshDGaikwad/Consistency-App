"""add_sensor_config_to_tasks

Revision ID: c3d4e5f6a7b8
Revises: 45d4907cb727
Create Date: 2026-05-07 19:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c3d4e5f6a7b8'
down_revision: Union[str, Sequence[str], None] = '45d4907cb727'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('tasks', sa.Column('sensor_config', sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column('tasks', 'sensor_config')