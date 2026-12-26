"""Les quatre tables, fermées à l'API de Supabase.

Les valeurs permises sont écrites ici, et non importées : une migration publiée ne change plus.
"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

NAME_LENGTH = "length(trim(name)) BETWEEN 1 AND 200"
OPEN_STAGES = "'new', 'qualified', 'proposal', 'negotiation'"
CLOSED_TO_SUPABASE_API = ("organizations", "contacts", "deals", "activities", "alembic_version")


def _text(name: str) -> sa.Column:
    return sa.Column(name, sa.Text, nullable=False, server_default="")


def _authors() -> tuple[sa.Column, sa.Column]:
    return sa.Column("created_by", sa.Text, nullable=False), sa.Column("updated_by", sa.Text, nullable=False)


def upgrade() -> None:
    _create_organizations()
    _create_contacts()
    _create_deals()
    _create_activities()
    if op.get_context().dialect.name == "postgresql":
        _close_to_supabase_api()


def _create_organizations() -> None:
    op.create_table(
        "organizations",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        _text("website"),
        _text("industry"),
        _text("notes"),
        *_authors(),
        sa.CheckConstraint(NAME_LENGTH, name="name_length"),
        sqlite_autoincrement=True,
    )


def _create_contacts() -> None:
    op.create_table(
        "contacts",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        _text("email"),
        _text("phone"),
        _text("job_title"),
        sa.Column("organization_id", sa.Integer, sa.ForeignKey("organizations.id", ondelete="SET NULL")),
        sa.Column("status", sa.String, nullable=False),
        *_authors(),
        sa.CheckConstraint(NAME_LENGTH, name="name_length"),
        sa.CheckConstraint("status IN ('lead', 'qualified', 'customer')", name="status_allowed"),
        sqlite_autoincrement=True,
    )
    op.create_index("ix_contacts_organization_id", "contacts", ["organization_id"])


def _create_deals() -> None:
    op.create_table(
        "deals",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("organization_id", sa.Integer, sa.ForeignKey("organizations.id", ondelete="SET NULL")),
        sa.Column("contact_id", sa.Integer, sa.ForeignKey("contacts.id", ondelete="SET NULL")),
        sa.Column("stage", sa.String, nullable=False),
        sa.Column("value_cents", sa.BigInteger, nullable=False),
        sa.Column("probability", sa.Integer, nullable=False),
        sa.Column("close_date", sa.Date),
        sa.Column("position", sa.Integer, nullable=False),
        sa.Column("lost_from_stage", sa.String),
        *_authors(),
        sa.CheckConstraint(NAME_LENGTH, name="name_length"),
        sa.CheckConstraint(f"stage IN ({OPEN_STAGES}, 'won', 'lost')", name="stage_allowed"),
        sa.CheckConstraint("value_cents BETWEEN 0 AND 99999999999", name="value_range"),
        sa.CheckConstraint("probability BETWEEN 0 AND 100", name="probability_range"),
        sa.CheckConstraint("stage <> 'won' OR probability = 100", name="won_probability"),
        sa.CheckConstraint("stage <> 'lost' OR probability = 0", name="lost_probability"),
        sa.CheckConstraint("stage NOT IN ('won', 'lost') OR close_date IS NOT NULL", name="closed_date"),
        sa.CheckConstraint("position >= 0", name="position_range"),
        sa.CheckConstraint("(stage = 'lost') = (lost_from_stage IS NOT NULL)", name="lost_from_when_lost"),
        sa.CheckConstraint(f"lost_from_stage IN ({OPEN_STAGES})", name="lost_from_stage_allowed"),
        sqlite_autoincrement=True,
    )
    op.create_index("ix_deals_organization_id", "deals", ["organization_id"])
    op.create_index("ix_deals_contact_id", "deals", ["contact_id"])
    op.create_index("deals_by_column", "deals", ["stage", "position"])


def _create_activities() -> None:
    op.create_table(
        "activities",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("type", sa.String, nullable=False),
        sa.Column("contact_id", sa.Integer, sa.ForeignKey("contacts.id", ondelete="CASCADE")),
        sa.Column("deal_id", sa.Integer, sa.ForeignKey("deals.id", ondelete="CASCADE")),
        sa.Column("description", sa.Text, nullable=False),
        sa.Column("occurred_at", sa.DateTime, nullable=False),
        sa.Column("follow_up_date", sa.Date),
        sa.Column("done", sa.Boolean(create_constraint=True, name="done_allowed"), nullable=False),
        *_authors(),
        sa.CheckConstraint("type IN ('note', 'call', 'email', 'stage_change')", name="type_allowed"),
        sa.CheckConstraint("(contact_id IS NULL) <> (deal_id IS NULL)", name="one_parent"),
        sa.CheckConstraint("length(trim(description)) > 0", name="description_present"),
        sa.CheckConstraint("NOT done OR follow_up_date IS NOT NULL", name="done_needs_follow_up"),
        sa.CheckConstraint(
            "type <> 'stage_change' OR (deal_id IS NOT NULL AND follow_up_date IS NULL)",
            name="stage_change_on_deal",
        ),
        sqlite_autoincrement=True,
    )
    op.create_index("ix_activities_contact_id", "activities", ["contact_id"])
    op.create_index("ix_activities_deal_id", "activities", ["deal_id"])


def _close_to_supabase_api() -> None:
    """Row Level Security sans aucune règle : seul le backend, propriétaire des tables, y accède.

    Une des deux exceptions à « pas de SQL brut » (spec 2.4).
    """
    for table in CLOSED_TO_SUPABASE_API:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
