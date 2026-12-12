import logging

from fastapi import APIRouter, HTTPException

from backend.api.data_loader import (
    DataLoaderError,
    load_projects,
)
from backend.api.schemas import (
    ProjectDataset,
    SimulationRequest,
    SimulationResponse,
)
from backend.api.simulator import (
    MockBudgetError,
    run_simulation,
)


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api")


@router.get("/health", tags=["Health"])
def health_check():
    """Check backend availability."""

    return {
        "status": "ok",
        "service": "CIVIC-BALANCE API",
        "mode": "mock",
    }


@router.get(
    "/projects",
    response_model=ProjectDataset,
    tags=["Projects"],
)
def get_projects():
    """Retrieve all municipal project proposals."""

    try:
        return load_projects()

    except DataLoaderError as exc:
        logger.exception("Failed to load project dataset")

        raise HTTPException(
            status_code=500,
            detail="Unable to load project data.",
        ) from exc


@router.post(
    "/simulate",
    response_model=SimulationResponse,
    tags=["Simulation"],
)
def simulate_budget(request: SimulationRequest):
    """Return the ₹10 lakh example simulation in mock mode."""

    try:
        return run_simulation(request.budget_rupees)

    except MockBudgetError as exc:
        raise HTTPException(
            status_code=501,
            detail=str(exc),
        ) from exc

    except DataLoaderError as exc:
        logger.exception("Failed to load simulation example")

        raise HTTPException(
            status_code=500,
            detail="Unable to load simulation data.",
        ) from exc