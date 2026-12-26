"""Application FastAPI."""

from contextlib import asynccontextmanager

import uvicorn
from fastapi import APIRouter, Depends, FastAPI

from . import activities, auth, contacts, dashboard, deals, organizations, responses
from .config import Settings, load_settings
from .db import Database
from .errors import install_error_handlers
from .interface import Interface
from .migrate import prepare_database
from .security import secure


def _public_routes(settings: Settings) -> APIRouter:
    """Les seules adresses de l'API qui répondent sans jeton : elles ne contiennent aucune donnée."""
    router = APIRouter(prefix="/api")

    @router.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @router.get("/config", response_model=responses.Config)
    def config():
        return {
            "supabase_url": settings.supabase_url,
            "supabase_publishable_key": settings.supabase_publishable_key,
        }

    return router


def _protected_routes() -> APIRouter:
    router = APIRouter(dependencies=[Depends(auth.signed_in_email)])
    for module in (auth, organizations, contacts, deals, activities, dashboard):
        router.include_router(module.router)
    return router


def create_app(settings: Settings) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.database = Database(settings.database_url)
        try:
            prepare_database(app.state.database)
            yield
        finally:
            app.state.database.close()

    # Ni documentation ni schéma publiés : ils décriraient l'API à des visiteurs non connectés.
    app = FastAPI(title="Accountable", openapi_url=None, lifespan=lifespan)
    app.state.tokens = auth.TokenVerifier(settings.supabase_url)
    secure(app, settings.allowed_hosts, settings.allowed_origins)
    install_error_handlers(app)
    app.include_router(_public_routes(settings))
    app.include_router(_protected_routes())
    if settings.interface is not None:
        app.mount("/", Interface(settings.interface))  # en dernier : reçoit tout ce que l'API ne prend pas
    return app


def main() -> None:
    settings = load_settings()
    uvicorn.run(create_app(settings), host=settings.host, port=settings.port, log_level="warning")


if __name__ == "__main__":
    main()
