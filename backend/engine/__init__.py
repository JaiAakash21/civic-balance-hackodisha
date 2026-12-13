"""Allocate a municipal budget under the requests and documented-need policies."""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from itertools import combinations


MAX_PROPOSALS = 15


_NEED_WEIGHTS = {
    "severity": 10,
    "households_affected": 6,
    "prior_investment_gap": 4,
}


@dataclass(frozen=True)
class _Proposal:
    project_id: str
    cost_rupees: int
    request_count: int
    need_score: int


@dataclass(frozen=True)
class _Allocation:
    selected_ids: tuple[str, ...]
    spent_rupees: int
    score: int

    def rank(self) -> tuple[int, int, tuple[str, ...]]:
        return -self.score, self.spent_rupees, self.selected_ids

    def as_result(self, budget_rupees: int) -> dict[str, object]:
        return {
            "selected_ids": list(self.selected_ids),
            "spent_rupees": self.spent_rupees,
            "remaining_rupees": budget_rupees - self.spent_rupees,
            "score": self.score,
        }


def _whole_number(
    value: object, field: str, *, minimum: int = 0, maximum: int | None = None
) -> int:
    if type(value) is not int or value < minimum or (
        maximum is not None and value > maximum
    ):
        bounds = f"greater than or equal to {minimum}"
        if maximum is not None:
            bounds = f"from {minimum} through {maximum}"
        raise ValueError(f"{field} must be an integer {bounds}")
    return value


def _prepare_projects(
    projects: Sequence[Mapping[str, object]],
) -> tuple[list[_Proposal], list[dict[str, object]]]:
    if not isinstance(projects, Sequence) or isinstance(
        projects, (str, bytes, bytearray)
    ):
        raise ValueError("projects must be a sequence of project mappings")
    if len(projects) > MAX_PROPOSALS:
        raise ValueError(f"projects must contain at most {MAX_PROPOSALS} proposals")

    eligible = []
    needs_review = {}
    seen_ids = set()
    for index, project in enumerate(projects):
        if not isinstance(project, Mapping):
            raise ValueError(f"projects[{index}] must be a mapping")
        project_id = project.get("id")
        if not isinstance(project_id, str) or not project_id.strip():
            raise ValueError(f"projects[{index}].id must be a nonblank string")
        if project_id in seen_ids:
            raise ValueError(f"duplicate project ID: {project_id!r}")
        seen_ids.add(project_id)

        prefix = f"project {project_id!r}"
        cost = _whole_number(
            project.get("cost_rupees"), f"{prefix}.cost_rupees", minimum=1
        )
        requests = _whole_number(project.get("request_count"), f"{prefix}.request_count")
        ratings = project.get("ratings")
        if ratings is None:
            ratings = {}
        if not isinstance(ratings, Mapping):
            raise ValueError(f"{prefix}.ratings must be a mapping or null")

        missing_fields = []
        need_score = 0
        for field, weight in _NEED_WEIGHTS.items():
            rating = ratings.get(field)
            if rating is None:
                missing_fields.append(f"ratings.{field}")
            else:
                need_score += weight * _whole_number(
                    rating, f"{prefix}.ratings.{field}", maximum=5
                )

        notes = project.get("evidence_notes")
        if notes is not None and not isinstance(notes, str):
            raise ValueError(f"{prefix}.evidence_notes must be a string or null")
        if notes is None or not notes.strip():
            missing_fields.append("evidence_notes")

        if missing_fields:
            needs_review[project_id] = {
                "project_id": project_id,
                "status": "Needs review",
                "missing_fields": missing_fields,
            }
        else:
            eligible.append(_Proposal(project_id, cost, requests, need_score))

    eligible.sort(key=lambda project: project.project_id)
    return eligible, [needs_review[project_id] for project_id in sorted(needs_review)]


class _PolicySearch:
    def __init__(self) -> None:
        self.winner = _Allocation((), 0, 0)
        self.best_including: dict[str, _Allocation] = {}

    def consider(self, allocation: _Allocation) -> None:
        rank = allocation.rank()
        if rank < self.winner.rank():
            self.winner = allocation
        for project_id in allocation.selected_ids:
            previous = self.best_including.get(project_id)
            if previous is None or rank < previous.rank():
                self.best_including[project_id] = allocation

    def as_result(
        self, eligible: Sequence[_Proposal], budget_rupees: int
    ) -> dict[str, object]:
        result = self.winner.as_result(budget_rupees)
        exclusions = []
        funded = set(self.winner.selected_ids)
        for project in eligible:
            if project.project_id in funded:
                continue

            exclusion: dict[str, object] = {
                "project_id": project.project_id,
                "cost_rupees": project.cost_rupees,
            }
            if project.cost_rupees > budget_rupees:
                exclusion["reason"] = "over_budget"
            else:
                # Every affordable project was evaluated as a singleton.
                alternative = self.best_including[project.project_id]
                score_loss = self.winner.score - alternative.score
                if score_loss:
                    reason = "lower_score"
                elif alternative.spent_rupees > self.winner.spent_rupees:
                    reason = "higher_spend"
                else:
                    reason = "project_id_tiebreak"
                exclusion.update(
                    reason=reason,
                    alternative=alternative.as_result(budget_rupees),
                    score_loss=score_loss,
                )
            exclusions.append(exclusion)
        result["exclusions"] = exclusions
        return result


def simulate(
    projects: Sequence[Mapping[str, object]], budget_rupees: int
) -> dict[str, object]:
    """Return the requests plan, need plan, and projects that need review.

    Monetary values are whole rupees. Invalid inputs raise ValueError. Both
    policies use the same validated proposals and the same budget.
    """
    budget = _whole_number(budget_rupees, "budget_rupees")
    eligible, needs_review = _prepare_projects(projects)
    affordable = [project for project in eligible if project.cost_rupees <= budget]
    requests = _PolicySearch()
    need = _PolicySearch()

    for size in range(1, len(affordable) + 1):
        for subset in combinations(affordable, size):
            cost = sum(project.cost_rupees for project in subset)
            if cost > budget:
                continue
            ids = tuple(project.project_id for project in subset)
            requests.consider(
                _Allocation(ids, cost, sum(project.request_count for project in subset))
            )
            need.consider(
                _Allocation(ids, cost, sum(project.need_score for project in subset))
            )

    return {
        "requests_plan": requests.as_result(eligible, budget),
        "need_plan": need.as_result(eligible, budget),
        "needs_review": needs_review,
    }
