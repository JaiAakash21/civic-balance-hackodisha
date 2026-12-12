# CIVIC-BALANCE allocation engine

Call `simulate(projects, budget_rupees)` from FastAPI after loading the
proposal dataset. The engine returns a JSON-ready dictionary. It uses Python
3.10 or newer and has no third-party dependencies.

## Python interface

```python
from backend.engine import simulate

projects = [
    {
        "id": "drain",
        "ward": "Ward B",
        "title": "Drain",
        "cost_rupees": 700_000,
        "request_count": 12,
        "ratings": {
            "severity": 5,
            "households_affected": 4,
            "prior_investment_gap": 5,
        },
        "evidence_notes": "Synthetic example of documented flood exposure.",
    }
]

result = simulate(projects, budget_rupees=700_000)
assert result["requests_plan"]["score"] == 12
assert result["need_plan"]["score"] == 94
```

Pass a sequence of up to 15 project mappings. IDs must be unique, nonblank
strings. IDs are case-sensitive. Supply a positive integer `cost_rupees`, a
nonnegative integer `request_count`, and integer ratings from 0 through 5.
The engine accepts metadata such as `ward` and `title` for use by the API.
Pass a nonnegative integer budget in whole rupees. Invalid input raises
`ValueError` with the affected field. Floats, strings, and booleans are invalid
where an integer is required.

A missing or null rating, or missing, null, or blank `evidence_notes`, withholds
the project from both policies. The result lists it in `needs_review` with
`project_id`, `status` set to `"Needs review"`, and `missing_fields` containing
field paths such as `ratings.severity`.

## Simulation result

`requests_plan` and `need_plan` each contain `selected_ids`, `spent_rupees`,
`remaining_rupees`, `score`, and `exclusions`. Requests score is the sum of
request counts. Need score sums `10 × severity + 6 × households_affected +
4 × prior_investment_gap` across selected proposals. For equal scores, the
lower spend wins, followed by lexicographic order of the sorted project IDs.

Each exclusion has `project_id`, `cost_rupees`, and a `reason` code.

| Reason | Meaning |
| --- | --- |
| `over_budget` | The project costs more than the entire budget. |
| `lower_score` | The best plan including the project scores less. |
| `higher_spend` | The best plan including the project ties on score and spends more. |
| `project_id_tiebreak` | Score and spend tie, and the winning ID list sorts earlier. |

For an individually affordable exclusion, `alternative` contains
`selected_ids`, `spent_rupees`, `remaining_rupees`, and `score` for the best
feasible plan including that project. `score_loss` is the winning score minus
the alternative score in that policy's units. For example, with the three
synthetic demo proposals at ₹10 lakh, the winning need plan scores 144.
The best need plan that includes Park scores 88, so `score_loss` is 56.

Selected IDs, exclusions, and review entries are ordered by project ID.
The API can join these IDs to the dataset metadata for display.

## Tests

Run this command from the repository root.

```sh
python -B -m unittest discover -s backend/engine/tests -v
```
