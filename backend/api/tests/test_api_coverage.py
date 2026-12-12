import pytest
from fastapi.testclient import TestClient

from backend.api.main import app

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["mode"] == "engine"


def test_root():
    response = client.get("/")
    assert response.status_code == 200


def test_projects():
    response = client.get("/api/projects")
    assert response.status_code == 200
    assert len(response.json()["projects"]) == 3


def test_metadata():
    data = client.get("/api/projects").json()
    assert data["synthetic_data"] is True
    assert data["currency"] == "INR"


def test_project_fields():
    projects = client.get("/api/projects").json()["projects"]

    for project in projects:
        assert "id" in project
        assert "ratings" in project
        assert "evidence_notes" in project


def test_simulation_scores():
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": 1000000},
    )

    data = response.json()

    assert data["requests_plan"]["score"] == 105
    assert data["need_plan"]["score"] == 144


def test_remaining_budget():
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": 2000000},
    )

    data = response.json()

    assert data["need_plan"]["remaining_rupees"] == 300000


def test_exclusion_difference():
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": 1000000},
    )

    data = response.json()

    assert data["need_plan"]["exclusions"][0]["score_loss"] == 56


def test_invalid_endpoint():
    assert client.get("/api/unknown").status_code == 404


@pytest.mark.parametrize(
    "budget",
    [-100, 500.50, "1000000", True, None],
)
def test_invalid_budget(budget):
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": budget},
    )

    assert response.status_code == 422


def test_missing_budget():
    response = client.post("/api/simulate", json={})
    assert response.status_code == 422


def test_extra_field():
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": 1000000, "extra": 1},
    )

    assert response.status_code == 422


def test_cors():
    response = client.options(
        "/api/simulate",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert (
        response.headers["access-control-allow-origin"]
        == "http://localhost:3000"
    )


def test_simulation_matches_shared_example():
    from backend.api.data_loader import load_example_response

    response = client.post("/api/simulate", json={"budget_rupees": 1000000})

    assert response.status_code == 200
    assert response.json() == load_example_response().model_dump(exclude_none=True)
