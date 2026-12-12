import pytest
from fastapi.testclient import TestClient

from backend.api.main import app

client = TestClient(app)

@pytest.mark.parametrize(
    "budget, requests_ids, need_ids",
    [
        (0, [], []),

        (
            300000,
            ["P-C-LIGHT"],
            ["P-C-LIGHT"],
        ),

        (
            700000,
            ["P-A-PARK"],
            ["P-B-DRAIN"],
        ),

        (
            1000000,
            ["P-A-PARK", "P-C-LIGHT"],
            ["P-B-DRAIN", "P-C-LIGHT"],
        ),

        (
            1700000,
            ["P-A-PARK", "P-B-DRAIN", "P-C-LIGHT"],
            ["P-A-PARK", "P-B-DRAIN", "P-C-LIGHT"],
        ),
    ],
)
def test_dynamic_simulation(budget, requests_ids, need_ids):
    response = client.post(
        "/api/simulate",
        json={"budget_rupees": budget},
    )

    assert response.status_code == 200

    data = response.json()

    assert set(
        data["requests_plan"]["selected_ids"]
    ) == set(requests_ids)

    assert set(
        data["need_plan"]["selected_ids"]
    ) == set(need_ids)

    for key in ["requests_plan", "need_plan"]:
        plan = data[key]

        assert plan["spent_rupees"] <= budget

        assert (
            plan["spent_rupees"]
            + plan["remaining_rupees"]
            == budget
        )


def test_reproducible_results():
    payload = {"budget_rupees": 1000000}

    first = client.post("/api/simulate", json=payload)
    second = client.post("/api/simulate", json=payload)

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json() == second.json()
