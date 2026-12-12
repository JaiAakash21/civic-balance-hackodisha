# CIVIC-BALANCE Backend API

Municipal budget simulation backend developed using FastAPI.

## Features

- Project dataset loading
- Request and response validation
- Dynamic budget simulation
- Requests-based allocation
- Need-based allocation
- Funding exclusion explanations
- Error handling
- CORS support
- Interactive API documentation

## Technology Stack

- Python 3.11+
- FastAPI
- Pydantic v2
- Uvicorn
- Pytest
- HTTPX

## Required Project Files

The integrated repository must contain:

- backend/api/
- backend/engine/
- data/demo-projects.json
- contracts/simulation-example.json

## Installation

Run from the repository root.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/api/requirements.txt
```

## Start the Server

```powershell
python -m uvicorn backend.api.main:app --reload
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Backend health |
| GET | /api/projects | Municipal proposals |
| POST | /api/simulate | Budget allocation |

## Simulation Request

```json
{
  "budget_rupees": 1000000
}
```

## Response Fields

- dataset_version
- synthetic_data
- budget_rupees
- requests_plan
- need_plan
- needs_review

## Expected Demo Results

| Budget | Requests Plan | Need Plan |
|--------|---------------|-----------|
| ₹0 | None | None |
| ₹7 lakh | Park | Drain |
| ₹10 lakh | Park + Lighting | Drain + Lighting |
| ₹17 lakh | All projects | All projects |

## Validation

- Budgets must be non-negative integers.
- Project costs must be positive integers.
- Ratings must range from 0 to 5.
- Missing ratings or evidence require review.
- Duplicate project IDs are rejected.
- A dataset can contain at most 15 proposals.

## Testing

```powershell
python -m pytest backend/api/tests backend/engine/tests -v
```

## API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Data Disclaimer

All demonstration data is synthetic.

## Integration

The backend connects the frontend dashboard to the Python
allocation engine and validates the resulting funding plans.

Developed for HackOdisha 6.0 by Team GoodFellas.