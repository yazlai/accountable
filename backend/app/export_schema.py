"""Écrit le schéma OpenAPI sur la sortie standard, sans démarrer le serveur ni lire l'environnement."""

import json

from sqlalchemy import make_url

from .config import Settings
from .main import create_app

# Le schéma ne dépend d'aucun réglage : ces valeurs ne servent qu'à construire l'application.
SETTINGS = Settings(
    database_url=make_url("sqlite://"),
    supabase_url="http://127.0.0.1",
    supabase_publishable_key="",
    host="127.0.0.1",
    port=0,
    allowed_hosts=(),
    allowed_origins=frozenset(),
    interface=None,
)

if __name__ == "__main__":
    print(json.dumps(create_app(SETTINGS).openapi(), ensure_ascii=False))
