import pytest
from fastapi.testclient import TestClient

from backend.api.main import app


client = TestClient(app)


# ----------------------------------------
# Health endpoint
# ----------------------------------------

def test_health_endpoint():
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_root_endpoint():
    response = client.get("/")

    assert response.status_code == 200
    assert "message" in response.json()


# ----------------------------------------
# Projects endpoint
# ----------------------------------------

def test_get_projects():
    response = client.get("/api/projects")

    assert response.status_code == 200
    assert len(response.json()["projects"]) == 3


def test_project_metadata():
    response = client.get("/api/projects")
    data = response.json()

    assert data["synthetic_data"] is True
    assert data["currency"] == "INR"
    assert data["dataset_version"] == "demo-1.0.0"


def test_project_fields():
    response = client.get("/api/projects")

    for project in response.json()["projects"]:
        assert "id" in project
        assert "ward" in project
        assert "title" in project
        assert "cost_rupees" in project
        assert "request_count" in project
        assert "ratings" in project
        assert "evidence_notes" in project


# ----------------------------------------
# Simulation endpoint
# ----------------------------------------

def test_simulation_success():
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": 1000000},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["budget_rupees"] == 1000000
    assert data["requests_plan"]["score"] == 105
    assert data["need_plan"]["score"] == 144
    assert data["needs_review"] == []


def test_selected_projects():
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": 1000000},
    )

    data = response.json()

    assert set(data["requests_plan"]["selected_ids"]) == {
        "P-A-PARK",
        "P-C-LIGHT",
    }

    assert set(data["need_plan"]["selected_ids"]) == {
        "P-B-DRAIN",
        "P-C-LIGHT",
    }


def test_budget_calculation():
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": 1000000},
    )

    data = response.json()

    for plan in ["requests_plan", "need_plan"]:
        assert data[plan]["spent_rupees"] == 1000000
        assert data[plan]["remaining_rupees"] == 0


def test_exclusion_explanation():
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": 1000000},
    )

    data = response.json()

    exclusion = data["need_plan"]["exclusions"][0]

    assert exclusion["project_id"] == "P-A-PARK"
    assert exclusion["score_difference"] == 56


# ----------------------------------------
# Invalid request testing
# ----------------------------------------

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
    response = client.post(
        "/api/simulate",
        json={},
    )

    assert response.status_code == 422


def test_unsupported_mock_budget():
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": 700000},
    )

    assert response.status_code == 501


def test_unknown_endpoint():
    response = client.get("/api/unknown")

    assert response.status_code == 404


# ----------------------------------------
# CORS testing
# ----------------------------------------

def test_frontend_cors():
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