"""Auteurs des enregistrements : deux personnes travaillent sur les mêmes données."""

import pytest
from app import schema
from sqlalchemy import select

MARIE = "marie.dupont@entreprise.example"
PAUL = "paul.martin@entreprise.example"
ACTIVITY = {"type": "call", "description": "Appel", "occurred_at": "2026-12-22T14:30"}


@pytest.fixture
def marie(client_as):
    return client_as(MARIE)


@pytest.fixture
def paul(client_as):
    return client_as(PAUL)


@pytest.fixture
def authors(db):
    """Les auteurs enregistrés dans la base : (ajout, dernière modification)."""

    def read(table, record_id: int) -> tuple[str, str]:
        with db.read() as conn:
            row = conn.execute(select(table).where(table.c.id == record_id)).one()
        return row.created_by, row.updated_by

    return read


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals"])
def test_one_adds_and_the_other_changes(marie, paul, authors, kind):
    table = schema.metadata.tables[kind]
    created = marie.post(f"/api/{kind}", json={"name": "Novalys"}).json()
    url = f"/api/{kind}/{created['id']}"
    assert created["created_by"] == "Marie Dupont"
    assert "updated_by" not in created
    assert authors(table, created["id"]) == (MARIE, MARIE)

    assert paul.patch(url, json={"name": "Autre"}).json()["created_by"] == "Marie Dupont"
    assert authors(table, created["id"]) == (MARIE, PAUL)
    assert [record["created_by"] for record in paul.get(f"/api/{kind}").json()] == ["Marie Dupont"]


def test_nothing_sent_changes_no_author(marie, paul, authors):
    for kind in ("organizations", "contacts", "deals"):
        created = marie.post(f"/api/{kind}", json={"name": "Novalys"}).json()
        assert paul.patch(f"/api/{kind}/{created['id']}", json={}).status_code == 200
        assert authors(schema.metadata.tables[kind], created["id"]) == (MARIE, MARIE)


def test_activity_and_follow_up(marie, paul, insert, authors):
    body = {**ACTIVITY, "contact_id": insert.contact(), "follow_up_date": "2026-12-23"}
    created = marie.post("/api/activities", json=body).json()
    done = paul.patch(f"/api/activities/{created['id']}", json={"done": True}).json()
    assert (created["created_by"], done["created_by"]) == ("Marie Dupont", "Marie Dupont")
    assert authors(schema.activities, created["id"]) == (MARIE, PAUL)


def test_linked_records_and_dashboard_show_the_author(marie, paul):
    organization = marie.post("/api/organizations", json={"name": "Novalys"}).json()["id"]
    contact = paul.post("/api/contacts", json={"name": "Camille", "organization_id": organization}).json()["id"]
    paul.post("/api/activities", json={**ACTIVITY, "contact_id": contact, "follow_up_date": "2026-12-23"})

    page = marie.get(f"/api/organizations/{organization}").json()
    assert (page["created_by"], page["contacts"][0]["created_by"]) == ("Marie Dupont", "Paul Martin")
    dashboard = marie.get("/api/dashboard").json()
    for listed in ("follow_ups", "recent_activities"):
        assert [activity["created_by"] for activity in dashboard[listed]] == ["Paul Martin"]


@pytest.mark.parametrize("by_board", [True, False])
def test_stage_change_is_signed_by_who_changed_it(marie, paul, authors, by_board):
    deal = marie.post("/api/deals", json={"name": "Entrepôt"}).json()["id"]
    if by_board:
        page = paul.post(f"/api/deals/{deal}/move", json={"stage": "won", "position": 0}).json()
    else:
        page = paul.patch(f"/api/deals/{deal}", json={"stage": "won"}).json()
    [entry] = page["activities"]
    assert (page["created_by"], entry["created_by"]) == ("Marie Dupont", "Paul Martin")
    assert authors(schema.deals, deal) == (MARIE, PAUL)
    assert authors(schema.activities, entry["id"]) == (PAUL, PAUL)


def test_move_inside_a_column_signs_only_the_moved_deal(marie, paul, authors):
    [first, second, third] = [marie.post("/api/deals", json={"name": name}).json()["id"] for name in "ABC"]
    paul.post(f"/api/deals/{first}/move", json={"stage": "new", "position": 0})
    assert [deal["id"] for deal in marie.get("/api/deals").json()] == [first, third, second]
    assert authors(schema.deals, first) == (MARIE, PAUL)
    for renumbered in (second, third):
        assert authors(schema.deals, renumbered) == (MARIE, MARIE)


def test_deletion_signs_no_other_record(marie, paul, authors):
    organization = marie.post("/api/organizations", json={"name": "Novalys"}).json()["id"]
    linked = marie.post("/api/deals", json={"name": "A", "organization_id": organization}).json()["id"]
    top = marie.post("/api/deals", json={"name": "B"}).json()["id"]
    paul.delete(f"/api/organizations/{organization}")
    paul.delete(f"/api/deals/{top}")
    assert authors(schema.deals, linked) == (MARIE, MARIE)


@pytest.mark.parametrize("field", ["created_by", "updated_by"])
def test_author_cannot_be_sent(client, insert, authors, field):
    contact, deal = insert.contact(), insert.deal()
    activity = insert.activity(contact_id=contact)
    sent = {field: PAUL}
    calls = [
        ("POST", "/api/organizations", {"name": "X"}),
        ("POST", "/api/contacts", {"name": "X"}),
        ("POST", "/api/deals", {"name": "X"}),
        ("POST", "/api/activities", {**ACTIVITY, "contact_id": contact}),
        ("PATCH", f"/api/organizations/{insert.organization()}", {}),
        ("PATCH", f"/api/contacts/{contact}", {}),
        ("PATCH", f"/api/deals/{deal}", {}),
        ("PATCH", f"/api/activities/{activity}", {}),
        ("POST", f"/api/deals/{deal}/move", {"stage": "new", "position": 0}),
    ]
    for method, url, body in calls:
        response = client.request(method, url, json={**body, **sent})
        assert (url, response.status_code) == (url, 422)
        assert response.json() == {"errors": {field: "Ce champ ne peut pas être modifié."}}
    assert PAUL not in authors(schema.deals, deal)
