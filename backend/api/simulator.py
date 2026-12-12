from backend.engine import simulate

from backend.api.data_loader import load_projects
from backend.api.schemas import SimulationResponse


def run_simulation(budget_rupees: int) -> SimulationResponse:
    """Run the actual municipal allocation engine."""

    dataset = load_projects()

    projects = [
        project.model_dump()
        for project in dataset.projects
    ]

    result = simulate(
        projects=projects,
        budget_rupees=budget_rupees,
    )

    return SimulationResponse(
        dataset_version=dataset.dataset_version,
        synthetic_data=dataset.synthetic_data,
        budget_rupees=budget_rupees,
        **result,
    )
