import pytest
from pydantic import ValidationError

from backend.api.schemas import SimulationRequest


@pytest.mark.parametrize(
    "budget",
    [0, 300000, 700000, 1000000, 1700000],
)
def test_valid_budget(budget):
    request = SimulationRequest(budget_rupees=budget)

    assert request.budget_rupees == budget


@pytest.mark.parametrize(
    "budget",
    [2**53, -1, -5000, 100.50, 100.0, "1000000", True, False, None],
)
def test_invalid_budget(budget):
    with pytest.raises(ValidationError):
        SimulationRequest(budget_rupees=budget)


def test_missing_budget():
    with pytest.raises(ValidationError):
        SimulationRequest.model_validate({})


def test_extra_fields():
    with pytest.raises(ValidationError):
        SimulationRequest.model_validate(
            {
                "budget_rupees": 1000000,
                "unknown_field": "invalid",
            }
        )