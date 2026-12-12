from backend.api.data_loader import load_example_response
from backend.api.schemas import SimulationResponse


class MockBudgetError(Exception):
    """Raised when a budget is unavailable in mock mode."""


def run_simulation(budget_rupees: int) -> SimulationResponse:
    """Return the example response during development."""

    example = load_example_response()

    if budget_rupees != example.budget_rupees:
        raise MockBudgetError(
            f"Mock mode currently supports only "
            f"₹{example.budget_rupees}. "
            "Allocation engine integration is pending."
        )

    return example