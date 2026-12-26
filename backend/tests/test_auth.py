"""Accès à l'API avec un jeton, nom affiché et initiales."""

import re
import time
from urllib.error import URLError

import jwt
import pytest
from app.auth import display_name, initials
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.routing import iter_route_contexts

PUBLIC = {"/api/health", "/api/config"}
REFUSED = {"errors": {"request": "Connectez-vous pour continuer."}}


def protected_calls(app) -> list[tuple[str, str]]:
    """Chaque méthode et adresse déclarée, même absente du schéma OpenAPI."""
    return [
        (method, re.sub(r"\{.*?\}", "1", route.path))
        for route in iter_route_contexts(app.routes)
        for method in sorted(route.methods or ())
        if route.path and route.path not in PUBLIC
    ]


@pytest.fixture
def me(anonymous):
    """Appelle /api/me avec un jeton."""
    return lambda token: anonymous.get("/api/me", headers={"authorization": f"Bearer {token}"})


def test_every_route_needs_a_token(anonymous):
    calls = protected_calls(anonymous.app)
    assert {("GET", "/api/me"), ("GET", "/api/dashboard"), ("POST", "/api/deals/1/move")} <= set(calls)
    for method, url in calls:
        response = anonymous.request(method, url, headers={"content-type": "application/json"})
        assert (method, url, response.status_code) == (method, url, 401)
        assert response.json() == REFUSED


def test_refused_call_changes_nothing(anonymous, client, insert):
    organization = insert.organization()
    assert anonymous.delete(f"/api/organizations/{organization}").status_code == 401
    assert anonymous.post("/api/organizations", json={"name": "X"}).status_code == 401
    assert [o["name"] for o in client.get("/api/organizations").json()] == ["Novalys"]


def test_health_and_config_are_public(anonymous, settings):
    assert anonymous.get("/api/health").json() == {"status": "ok"}
    assert anonymous.get("/api/config").json() == {
        "supabase_url": settings.supabase_url,
        "supabase_publishable_key": settings.supabase_publishable_key,
    }


def test_me(me, token):
    response = me(token(email="jean-paul.martin@entreprise.example"))
    assert response.status_code == 200
    assert response.json() == {
        "name": "Jean Paul Martin",
        "initials": "JM",
        "email": "jean-paul.martin@entreprise.example",
    }


@pytest.mark.parametrize("header", ["", "Bearer", "Bearer ", "Bearer abc", "Bearer a.b.c", "Basic abc"])
def test_unreadable_token_is_refused(anonymous, header):
    response = anonymous.get("/api/me", headers={"authorization": header})
    assert response.status_code == 401
    assert response.json() == REFUSED


@pytest.mark.parametrize(
    "claims",
    [
        {"exp": 1},
        {"exp": None},
        {"iss": "https://autre.example/auth/v1"},
        {"iss": None},
        {"aud": "anon"},
        {"aud": None},
        {"email": None},
        {"email": ""},
        {"email": 12},
    ],
    ids=str,
)
def test_wrong_claims_are_refused(me, token, claims):
    assert me(token(**claims)).status_code == 401


def test_token_that_has_just_expired_is_refused(me, token):
    assert me(token(exp=int(time.time()) + 60)).status_code == 200
    assert me(token(exp=int(time.time()) - 60)).status_code == 401


def resigned(token: str, key, algorithm: str, **header) -> str:
    """Le même contenu et le même numéro de clé, signés autrement."""
    claims = jwt.decode(token, options={"verify_signature": False})
    kid = jwt.get_unverified_header(token)["kid"]
    return jwt.encode(claims, key, algorithm=algorithm, headers={"kid": kid, **header})


def test_wrong_signature_is_refused(me, token):
    stranger = ec.generate_private_key(ec.SECP256R1())
    assert me(resigned(token(), stranger, "ES256")).status_code == 401
    assert me(resigned(token(), stranger, "ES256", kid="inconnue")).status_code == 401


def test_altered_content_is_refused(me, token):
    [header, _, signature] = token().split(".")
    other_content = token(email="autre.personne@entreprise.example").split(".")[1]
    assert me(f"{header}.{other_content}.{signature}").status_code == 401


def test_other_algorithms_are_refused(me, token):
    assert me(resigned(token(), "un secret partagé, assez long pour HS256", "HS256")).status_code == 401
    assert me(resigned(token(), None, "none")).status_code == 401


@pytest.mark.parametrize(
    "failure",
    [
        jwt.PyJWKClientConnectionError("injoignable"),
        jwt.PyJWKSetError("aucune clé"),
        URLError("injoignable"),
        ConnectionResetError(),
        ValueError("réponse qui n'est pas du JSON"),
    ],
    ids=lambda failure: type(failure).__name__,
)
def test_unreachable_keys_are_not_a_refusal(me, token, monkeypatch, failure):
    def fail(_self):
        raise failure

    monkeypatch.setattr(jwt.PyJWKClient, "fetch_data", fail)
    response = me(token())
    assert response.status_code == 503
    assert list(response.json()["errors"]) == ["request"]


@pytest.mark.parametrize(
    ("email", "name", "letters"),
    [
        ("marie.dupont@entreprise.fr", "Marie Dupont", "MD"),
        ("marie.dupont+crm@entreprise.fr", "Marie Dupont", "MD"),
        ("jean-paul_le.goff@entreprise.fr", "Jean Paul Le Goff", "JG"),
        ("contact@entreprise.fr", "Contact", "C"),
        ("MARIE.DUPONT@entreprise.fr", "Marie Dupont", "MD"),
        ("élodie..roy.@entreprise.fr", "Élodie Roy", "ÉR"),
        ("+@entreprise.fr", "+@entreprise.fr", "+"),
    ],
)
def test_name_and_initials(email, name, letters):
    assert (display_name(email), initials(email)) == (name, letters)


def test_author_without_account_keeps_its_name():
    assert display_name("Données d'exemple") == "Données d'exemple"
