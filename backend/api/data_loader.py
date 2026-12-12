import json
from pathlib import Path

from pydantic import ValidationError

from backend.api.schemas import (
    ProjectDataset,
    SimulationRequest,
    SimulationResponse,
)


# ----------------------------------------
# File paths
# ----------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_FILE = PROJECT_ROOT / "data" / "demo-projects.json"

CONTRACT_FILE = (
    PROJECT_ROOT / "contracts" / "simulation-example.json"
)


# ----------------------------------------
# Custom exception
# ----------------------------------------

class DataLoaderError(Exception):
    """Raised when application data cannot be loaded."""


# ----------------------------------------
# Generic JSON reader
# ----------------------------------------

def read_json(file_path: Path) -> dict:
    """Read a JSON file and validate its root structure."""

    try:
        with file_path.open("r", encoding="utf-8-sig") as file:
            data = json.load(file)

    except FileNotFoundError as exc:
        raise DataLoaderError(
            f"File not found: {file_path.name}"
        ) from exc

    except json.JSONDecodeError as exc:
        raise DataLoaderError(
            f"Invalid JSON in {file_path.name}"
        ) from exc

    except (OSError, UnicodeError) as exc:
        raise DataLoaderError(
            f"Unable to read {file_path.name}"
        ) from exc

    if not isinstance(data, dict):
        raise DataLoaderError(
            f"Expected a JSON object in {file_path.name}"
        )

    return data


# ----------------------------------------
# Load project dataset
# ----------------------------------------

def load_projects(
    file_path: Path = DATA_FILE,
) -> ProjectDataset:
    """Load and validate municipal project data."""

    data = read_json(file_path)

    try:
        return ProjectDataset.model_validate(data)

    except ValidationError as exc:
        raise DataLoaderError(
            f"Invalid project dataset: {exc}"
        ) from exc


# ----------------------------------------
# Load simulation example
# ----------------------------------------

def load_example_response(
    file_path: Path = CONTRACT_FILE,
) -> SimulationResponse:
    """Load and validate the example simulation response."""

    data = read_json(file_path)

    try:
        request = SimulationRequest.model_validate(
            data["request"]
        )

        response = SimulationResponse.model_validate(
            data["response"]
        )

    except KeyError as exc:
        raise DataLoaderError(
            "Simulation contract is missing a required section"
        ) from exc

    except ValidationError as exc:
        raise DataLoaderError(
            f"Invalid simulation contract: {exc}"
        ) from exc

    if request.budget_rupees != response.budget_rupees:
        raise DataLoaderError(
            "Example request and response budgets do not match"
        )

    return response