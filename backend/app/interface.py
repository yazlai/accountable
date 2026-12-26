"""L'interface compilée, servie à côté de l'API (spec 2.2)."""

from pathlib import Path, PurePath

from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

INDEX = "index.html"
# Le nom d'un fichier de /assets change avec son contenu.
CACHE_FOREVER = "public, max-age=31536000, immutable"
ALWAYS_CHECK = "no-cache"


class Interface(StaticFiles):
    """Les fichiers du dossier compilé, et `index.html` pour l'adresse de chaque page."""

    def __init__(self, folder: Path):
        super().__init__(directory=folder)

    async def get_response(self, path: str, scope: Scope) -> Response:
        parts = PurePath(path).parts
        if parts[:1] == ("api",):
            raise HTTPException(404)
        try:
            response = await super().get_response(path, scope)
        except HTTPException as error:
            if error.status_code != 404:
                raise
            response = await super().get_response(INDEX, scope)
            parts = ()
        response.headers["Cache-Control"] = CACHE_FOREVER if parts[:1] == ("assets",) else ALWAYS_CHECK
        return response
