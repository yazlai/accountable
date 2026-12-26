"""L'interface compilée, servie à côté de l'API."""

from dataclasses import replace

import pytest
from app.main import create_app
from fastapi.testclient import TestClient

PAGE = "<title>Accountable</title>"
FOREVER = "public, max-age=31536000, immutable"


@pytest.fixture
def site(settings, tmp_path):
    folder = tmp_path / "dist"
    (folder / "assets").mkdir(parents=True)
    (folder / "index.html").write_text(PAGE)
    (folder / "favicon.svg").write_text("<svg/>")
    (folder / "assets" / "app-123.js").write_text("let a")
    (tmp_path / "secret.txt").write_text("secret")
    (folder / "assets" / "link.txt").symlink_to(tmp_path / "secret.txt")
    with TestClient(create_app(replace(settings, interface=folder)), base_url="http://127.0.0.1:8000") as client:
        yield client


@pytest.mark.parametrize("url", ["/", "/index.html", "/affaires/12", "/connexion?suite=1", "/assets", "/assets/old.js"])
def test_page_address_gives_the_interface(site, url):
    response = site.get(url)
    assert (response.status_code, response.text) == (200, PAGE)
    assert response.headers["content-type"].startswith("text/html")
    assert response.headers["cache-control"] == "no-cache"


@pytest.mark.parametrize(
    ("url", "content", "cache"),
    [("/assets/app-123.js", "let a", FOREVER), ("/favicon.svg", "<svg/>", "no-cache")],
)
def test_file(site, url, content, cache):
    response = site.get(url)
    assert (response.status_code, response.text) == (200, content)
    assert response.headers["cache-control"] == cache


def test_unchanged_page_is_not_sent_again(site):
    etag = site.get("/").headers["etag"]
    again = site.get("/", headers={"if-none-match": etag})
    assert (again.status_code, again.headers["cache-control"]) == (304, "no-cache")


@pytest.mark.parametrize("url", ["/api", "/api/", "/api/nothing", "/api/nothing/index.html", "/x/%2E%2E/api/nothing"])
def test_unknown_api_address_is_a_json_error(site, url):
    response = site.get(url)
    assert response.status_code == 404
    assert response.json() == {"errors": {"request": "Cette adresse n'existe pas."}}


def test_api_still_answers(site):
    assert site.get("/api/health").json() == {"status": "ok"}
    assert site.get("/api/organizations").status_code == 401


@pytest.mark.parametrize(
    "url",
    [
        "/%2E%2E/secret.txt",
        "/assets/%2E%2E/%2E%2E/secret.txt",
        "/..%2Fsecret.txt",
        "/%2Fetc/passwd",
        "/..%5Csecret.txt",
        "/assets/link.txt",
        "/secret.txt%00",
    ],
)
def test_nothing_outside_the_folder_is_served(site, url):
    response = site.get(url)
    assert (response.status_code, response.text) == (200, PAGE)


def test_interface_is_read_only(site):
    assert site.post("/affaires", json={}).status_code == 405


def test_without_interface_only_the_api_answers(anonymous):
    assert anonymous.get("/affaires").status_code == 404
