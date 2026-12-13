# CIVIC-BALANCE

**Compare how resident requests and documented flood risk shape spending under the same municipal budget.**

Built by **Team GoodFellas** for the **HackOdisha 6.0 Open Track**.

[Live dashboard](https://civic-balance-hackodisha.vercel.app/) · [API health](https://civic-balance-hackodisha.vercel.app/api/health) · [Deployed source](https://github.com/JaiAakash21/civic-balance-hackodisha/tree/release/hackodisha)

## The problem

Municipal planners often have more proposals than they can fund. A park upgrade may receive many requests, while drainage work in another ward addresses a more urgent flood risk. CIVIC-BALANCE compares what gets funded under each priority and gives planners an explanation they can inspect and share.

## What the simulator improves

| Gap in the workflow | How CIVIC-BALANCE addresses it |
| --- | --- |
| Ranking by request volume can overlook wards with fewer requests and greater documented flood risk. | Compare a requests-based plan with a need-based plan on the same proposals and budget. Inspect the ratings behind the need score. |
| Picking projects one by one can miss a better combination that fits the budget. | Evaluate feasible project combinations for each policy, then show spending and the remaining balance. |
| A funding list alone gives residents and reviewers little insight into why another project was passed over. | Show the best feasible alternative that includes the excluded project and explain the score or spending trade-off. Export the comparison as a PDF. |
| Incomplete evidence can make a proposal look less urgent than it is. | Flag missing ratings or evidence as **Needs review** and keep the proposal visible while withholding it from both allocations. |

## Challenges we solved

- **Explaining an exclusion.** The engine tracks the best feasible plan that includes each eligible proposal. The dashboard can therefore explain what would change if the planner funded it.
- **Keeping the dashboard, engine, and PDF in sync.** We use shared project IDs and a versioned dataset, reject mismatched live data, and disable export while the displayed results are stale.
- **Making the comparison easy to use.** Budget presets support a quick walkthrough, the custom field accepts formatted rupee amounts, and project evidence and exclusion details are accessible directly from the comparison.

## Try the demo

1. Select the **₹7 lakh** preset. The requests plan funds **Park**, and the need plan funds **Drain**.
2. Raise the budget to **₹10 lakh**. Both plans add **Lighting** and spend the full budget. The requests plan covers **105 resident requests**. The need plan earns **144 need points**.
3. Find Park under the need plan’s exclusions. The best feasible need-based plan that includes Park earns **88 need points**, a **56-point trade-off**.
4. Open a project’s evidence to see how it was scored, then select **Download PDF** to save the current decision report.

| Budget | Requests-based plan | Need-based plan |
| --- | --- | --- |
| ₹0 | No projects funded | No projects funded |
| ₹7 lakh | Park | Drain |
| ₹10 lakh | Park + Lighting | Drain + Lighting |
| ₹17 lakh | All three projects | All three projects |

The demo uses **three synthetic ward proposals**. The simulator explains the alternatives and leaves the funding decision with the planner.

## How allocation works

- **Requests policy** maximizes the total number of resident requests represented by funded projects.
- **Need policy** rates severity, households affected, and prior investment gaps from **0 to 5**. Each project earns up to **100 need points** using `10 × severity + 6 × households affected + 4 × investment gap`.
- **Budget constraint** applies to both policies. The Python engine evaluates feasible project combinations for up to **15 proposals**. It breaks equal scores by lower spend, then by sorted project IDs.
- **Review and exclusions** remain visible. Projects with missing ratings or evidence are marked **Needs review** and held out of both plans. For an eligible excluded project, the engine explains whether it exceeds the total budget or shows the best feasible plan that would include it.

## Architecture

```mermaid
flowchart LR
    Dashboard["Next.js dashboard"] --> API["FastAPI"]
    API --> Data["Synthetic proposal data"]
    API --> Engine["Python allocation engine"]
    Dashboard --> PDF["PDF decision report"]
```

The dashboard uses **Next.js, React, TypeScript, and Tailwind CSS**. **FastAPI and Pydantic** validate requests and return the allocation results. The browser generates the report with **jsPDF**. Vercel serves the dashboard and Python API from the same HTTPS origin.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Verify that the API is reachable |
| `GET /api/projects` | Retrieve the versioned proposal dataset |
| `POST /api/simulate` | Calculate both policies for a whole-rupee budget |

See the request and response format in [the simulation contract](contracts/simulation-example.json).

## Run locally

Use **Python 3.11+** and **Node.js 24.15+ within the Node 24 release line**. From the repository root:

```sh
python -m pip install -r backend/api/requirements.txt
npm --prefix frontend ci --legacy-peer-deps
npm --prefix frontend run build
npm --prefix frontend start
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). The local FastAPI server serves the exported dashboard and its API.

## Run checks

```sh
python -m pytest -q backend
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run typecheck
```

See the [integration workflow](.github/workflows/integration.yml) for build and smoke checks.

## Repository layout

| Directory | Contents |
| --- | --- |
| [`frontend/`](frontend/) | Dashboard, project evidence, and PDF export |
| [`backend/api/`](backend/api/) | FastAPI routes, data loading, and request validation |
| [`backend/engine/`](backend/engine/) | Allocation, tie-breaking, and exclusion explanations |
| [`data/`](data/) and [`contracts/`](contracts/) | Versioned synthetic proposals and API contract |
| [`api/`](api/) | Vercel Python entry point |
