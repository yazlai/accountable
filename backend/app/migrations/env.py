"""Lancé par Alembic. L'application lui donne sa connexion, déjà dans une transaction.

`uv run alembic upgrade head --sql` affiche le SQL pour Postgres, sans se connecter à une base.
"""

from alembic import context
from app.schema import metadata

if context.is_offline_mode():
    context.configure(dialect_name="postgresql", literal_binds=True)
else:
    context.configure(connection=context.config.attributes["connection"], target_metadata=metadata)

with context.begin_transaction():
    context.run_migrations()
