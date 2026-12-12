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
from backend.api.simulator import run_simulation


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api")


@router.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "CIVIC-BALANCE API",
        "mode": "engine",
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
        logger.exception("Project loading failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to load project data.",
        ) from exc


@router.post(
    "/simulate",
    response_model=SimulationResponse,
    response_model_exclude_none=True,
    tags=["Simulation"],
)
def simulate_budget(request: SimulationRequest):
    """Calculate funding plans for the supplied budget."""

    try:
        return run_simulation(request.budget_rupees)

    except DataLoaderError as exc:
        logger.exception("Dataset loading failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to load simulation data.",
        ) from exc

    except Exception as exc:
        logger.exception("Allocation engine failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to calculate funding plans.",
        ) from exc