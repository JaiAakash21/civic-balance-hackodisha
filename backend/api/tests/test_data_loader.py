import json

import pytest
from pydantic import ValidationError

from backend.api.data_loader import (
    DataLoaderError,
    load_example_response,
    load_projects,
)
from backend.api.schemas import Project, ProjectDataset


def test_load_projects():
    dataset = load_projects()

    assert len(dataset.projects) == 3


def test_dataset_metadata():
    dataset = load_projects()

    assert dataset.dataset_version == "demo-1.0.0"
    assert dataset.synthetic_data is True
    assert dataset.currency == "INR"


def test_project_ids():
    dataset = load_projects()

    ids = {project.id for project in dataset.projects}

    assert ids == {
        "P-A-PARK",
        "P-B-DRAIN",
        "P-C-LIGHT",
    }


def test_missing_file(tmp_path):
    missing_file = tmp_path / "missing.json"

    with pytest.raises(DataLoaderError):
        load_projects(missing_file)


def test_invalid_json(tmp_path):
    invalid_file = tmp_path / "invalid.json"

    invalid_file.write_text(
        "{invalid JSON}",
        encoding="utf-8",
    )

    with pytest.raises(DataLoaderError):
        load_projects(invalid_file)


def test_duplicate_project_ids():
    data = load_projects().model_dump()

    data["projects"][1]["id"] = data["projects"][0]["id"]

    with pytest.raises(ValidationError):
        ProjectDataset.model_validate(data)


def test_dataset_rejects_more_proposals_than_engine_can_allocate():
    data = load_projects().model_dump()
    proposal = data["projects"][0]
    data["projects"] = [dict(proposal, id=f"proposal-{index}") for index in range(16)]

    with pytest.raises(ValidationError):
        ProjectDataset.model_validate(data)


def test_negative_project_cost():
    project = load_projects().projects[0].model_dump()

    project["cost_rupees"] = -100

    with pytest.raises(ValidationError):
        Project.model_validate(project)


def test_invalid_rating():
    project = load_projects().projects[0].model_dump()

    project["ratings"]["severity"] = 6

    with pytest.raises(ValidationError):
        Project.model_validate(project)


def test_missing_evidence():
    project = load_projects().projects[0].model_dump()

    project.pop("evidence_notes")

    validated = Project.model_validate(project)

    assert validated.needs_review is True


def test_missing_rating():
    project = load_projects().projects[0].model_dump()

    project["ratings"].pop("severity")

    validated = Project.model_validate(project)

    assert validated.needs_review is True


def test_complete_project():
    project = load_projects().projects[0]

    assert project.needs_review is False


def test_simulation_example():
    response = load_example_response()

    assert response.budget_rupees == 1000000
    assert response.requests_plan.score == 105
    assert response.need_plan.score == 144


def test_exclusion_difference():
    response = load_example_response()

    assert response.need_plan.exclusions[0].score_loss == 56


def test_invalid_dataset_structure(tmp_path):
    file_path = tmp_path / "invalid_dataset.json"

    file_path.write_text(
        json.dumps({"projects": "invalid"}),
        encoding="utf-8",
    )

    with pytest.raises(DataLoaderError):
        load_projects(file_path)
