from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)


from backend.engine import MAX_PROPOSALS


# ----------------------------------------
# Reusable validation types
# ----------------------------------------

NonNegativeInt = Annotated[
    int,
    Field(strict=True, ge=0),
]

PositiveInt = Annotated[
    int,
    Field(strict=True, gt=0),
]

Rating = Annotated[
    int,
    Field(strict=True, ge=0, le=5),
]

NonEmptyString = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1),
]


# ----------------------------------------
# Base schema
# ----------------------------------------

class BaseSchema(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )


# ----------------------------------------
# Simulation request
# ----------------------------------------

class SimulationRequest(BaseSchema):
    """Validate the incoming simulation budget."""

    budget_rupees: NonNegativeInt = Field(
        le=9_007_199_254_740_991,  # JavaScript Number.MAX_SAFE_INTEGER
        description="Available municipal budget in Indian rupees",
        examples=[1000000],
    )


# ----------------------------------------
# Project ratings
# ----------------------------------------

class ProjectRatings(BaseSchema):
    """Reviewed ratings for a municipal proposal."""

    severity: Rating | None = None
    households_affected: Rating | None = None
    prior_investment_gap: Rating | None = None


# ----------------------------------------
# Individual project
# ----------------------------------------

class Project(BaseSchema):
    """A single municipal development proposal."""

    id: NonEmptyString
    ward: NonEmptyString
    title: NonEmptyString
    cost_rupees: PositiveInt
    request_count: NonNegativeInt

    ratings: ProjectRatings | None = None
    evidence_notes: str | None = None

    @property
    def needs_review(self) -> bool:
        """Identify missing ratings or evidence."""

        if self.ratings is None:
            return True

        if not self.evidence_notes or not self.evidence_notes.strip():
            return True

        return any(
            value is None
            for value in (
                self.ratings.severity,
                self.ratings.households_affected,
                self.ratings.prior_investment_gap,
            )
        )


# ----------------------------------------
# Complete project dataset
# ----------------------------------------

class ProjectDataset(BaseSchema):
    """Validate the complete municipality dataset."""

    dataset_version: NonEmptyString
    synthetic_data: bool
    currency: Literal["INR"]
    projects: list[Project] = Field(max_length=MAX_PROPOSALS)

    @model_validator(mode="after")
    def validate_unique_ids(self):
        project_ids = [project.id for project in self.projects]

        if len(project_ids) != len(set(project_ids)):
            raise ValueError("Duplicate project IDs are not allowed")

        return self


# ----------------------------------------
# Excluded project explanation
# ----------------------------------------

class AlternativePlan(BaseSchema):
    selected_ids: list[NonEmptyString]
    spent_rupees: NonNegativeInt
    remaining_rupees: NonNegativeInt
    score: NonNegativeInt


class ExclusionReason(BaseSchema):
    project_id: NonEmptyString
    cost_rupees: PositiveInt
    reason: Literal["over_budget", "lower_score", "higher_spend", "project_id_tiebreak"]
    alternative: AlternativePlan | None = None
    score_loss: NonNegativeInt | None = None


class NeedsReviewItem(BaseSchema):
    project_id: NonEmptyString
    status: Literal["Needs review"]
    missing_fields: list[NonEmptyString]


# ----------------------------------------
# Funding plan
# ----------------------------------------

class FundingPlan(BaseSchema):
    """Represent one allocation policy result."""

    selected_ids: list[NonEmptyString]
    spent_rupees: NonNegativeInt
    remaining_rupees: NonNegativeInt
    score: NonNegativeInt
    exclusions: list[ExclusionReason]


# ----------------------------------------
# Simulation response
# ----------------------------------------

class SimulationResponse(BaseSchema):
    """Response returned by POST /api/simulate."""

    dataset_version: NonEmptyString
    synthetic_data: bool
    budget_rupees: NonNegativeInt

    requests_plan: FundingPlan
    need_plan: FundingPlan

    needs_review: list[NeedsReviewItem]

    @model_validator(mode="after")
    def validate_budget_totals(self):
        for plan in (self.requests_plan, self.need_plan):
            if plan.spent_rupees > self.budget_rupees:
                raise ValueError("Plan exceeds the available budget")

            if (
                plan.spent_rupees + plan.remaining_rupees
                != self.budget_rupees
            ):
                raise ValueError("Incorrect remaining budget")

        return self
