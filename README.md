# CIVIC-BALANCE

Team GoodFellas · HackOdisha Open Track

Compare requests-based and needs-based municipal flood mitigation proposals under the same funding ceiling. The dashboard shows both plans, evidence, and why proposals were excluded. Export the current decision as a PDF.

## Run the integrated demo

Use Python 3.11+ and Node.js 24.15+ within the Node 24 release line. Run these commands from the repository root.

```sh
python -m pip install -r backend/api/requirements.txt
npm --prefix frontend ci --legacy-peer-deps
npm --prefix frontend run build
npm --prefix frontend start
```

Open http://127.0.0.1:8000. The dashboard and API share the same origin. The three proposals and their evidence are synthetic. Try ₹0, ₹7 lakh, and ₹10 lakh, then download the decision report. The API contract example is in `contracts/simulation-example.json`.

## Test

```sh
python -m pytest -q backend
npm --prefix frontend test
```
