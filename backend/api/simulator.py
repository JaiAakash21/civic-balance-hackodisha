from backend.engine import simulate

from backend.api.data_loader import load_projects
from backend.api.schemas import SimulationResponse


def format_exclusion(exclusion: dict) -> dict:
    """Convert engine exclusions into the API contract."""

    reason = exclusion["reason"]

    if reason == "lower_score":
        reason = "lower_total_score_than_selected_plan"

    result = {
        "project_id": exclusion["project_id"],
        "reason": reason,
    }

    alternative = exclusion.get("alternative")

    if alternative is not None:
        result["best_plan_including_it"] = alternative[
            "selected_ids"
        ]

        result["best_plan_including_it_score"] = alternative[
            "score"
        ]

        result["score_difference"] = exclusion["score_loss"]

    return result


def format_plan(plan: dict) -> dict:
    """Convert an engine funding plan into API format."""

    return {
        "selected_ids": plan["selected_ids"],
        "spent_rupees": plan["spent_rupees"],
        "remaining_rupees": plan["remaining_rupees"],
        "score": plan["score"],
        "exclusions": [
            format_exclusion(item)
            for item in plan["exclusions"]
        ],
    }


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
        requests_plan=format_plan(result["requests_plan"]),
        need_plan=format_plan(result["need_plan"]),
        needs_review=result["needs_review"],
    )