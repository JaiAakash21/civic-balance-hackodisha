# CIVIC-BALANCE Decision Report Demo

## Run locally

Install dependencies and start the Next.js development server:

```bash
npm ci
npm run dev
```

Open the report demo at [http://localhost:3001/report-demo](http://localhost:3001/report-demo).
Port 3001 is used in the current setup because port 3000 was already occupied. If Next.js
chooses another port, use the URL printed in the terminal and append `/report-demo`.

## Sample API and data

This demo does not call a live API. [`sampleData.ts`](./frontend/features/decision-report/sampleData.ts)
provides synthetic project data (`dataset_version: demo-1`) and `mockSimulate`, a local
stand-in for `POST /api/simulate`. It waits 400 ms and returns predefined results for
budgets of ₹0, ₹7 lakh, and ₹10 lakh. Other budgets produce an error.

The project and simulation types follow the expected `GET /api/projects` and
`POST /api/simulate` contracts in [`types.ts`](./frontend/features/decision-report/types.ts).
Replace the mock data and `mockSimulate` with the live API integration when it is available.
