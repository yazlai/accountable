"""Connexion (spec 1.9 et 2.5) : le jeton de Supabase, l'utilisateur, son nom et ses initiales."""

import re
from typing import Annotated

import jwt
from fastapi import APIRouter, Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from . import responses
from .errors import NotSignedIn, SignInUnavailable

AUDIENCE = "authenticated"
KEYS_TIMEOUT = 5  # secondes
CLOCK_DRIFT = 10  # secondes d'écart admises entre cette horloge et celle de Supabase

# Erreurs de lecture des clés : réseau, connexion coupée, réponse qui n'est pas un jeu de clés.
KEYS_UNREADABLE = (jwt.PyJWKClientConnectionError, jwt.PyJWKSetError, OSError, ValueError)


class TokenVerifier:
    def __init__(self, supabase_url: str):
        self._issuer = f"{supabase_url}/auth/v1"
        self._keys = jwt.PyJWKClient(f"{self._issuer}/.well-known/jwks.json", timeout=KEYS_TIMEOUT)

    def email(self, token: str) -> str:
        """L'e-mail de la personne connectée, tiré d'un jeton vérifié."""
        try:
            claims = jwt.decode(
                token,
                self._key(token),
                algorithms=["ES256"],
                issuer=self._issuer,
                audience=AUDIENCE,
                leeway=CLOCK_DRIFT,
                options={"require": ["exp", "iss", "aud"]},
            )
        except jwt.PyJWTError:
            raise NotSignedIn() from None
        email = claims.get("email")
        if not isinstance(email, str) or not email:
            raise NotSignedIn()
        return email

    def _key(self, token: str) -> jwt.PyJWK:
        try:
            return self._keys.get_signing_key_from_jwt(token)
        except KEYS_UNREADABLE:
            raise SignInUnavailable() from None


_bearer = HTTPBearer(auto_error=False)


def signed_in_email(
    request: Request, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]
) -> str:
    if credentials is None:
        raise NotSignedIn()
    return request.app.state.tokens.email(credentials.credentials)


Author = Annotated[str, Depends(signed_in_email)]


def _words(email: str) -> list[str]:
    account = email.split("@")[0].split("+")[0]
    return [word.capitalize() for word in re.findall(r"[^._-]+", account)] or [email]


def display_name(author: str) -> str:
    """« marie.dupont@entreprise.fr » donne « Marie Dupont ». Un auteur sans e-mail garde son nom."""
    return " ".join(_words(author)) if "@" in author else author


def initials(email: str) -> str:
    words = _words(email)
    return "".join(word[0].upper() for word in (words[0], *words[1:][-1:]))


router = APIRouter(prefix="/api/me", tags=["me"])


@router.get("", response_model=responses.Me)
def read(email: Author):
    return {"name": display_name(email), "initials": initials(email), "email": email}
