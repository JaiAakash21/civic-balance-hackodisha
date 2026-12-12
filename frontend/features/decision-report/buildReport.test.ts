import { test } from "vitest";
import projectsFixture from "../../../data/demo-projects.json";
import simulationFixture from "../../../contracts/simulation-example.json";
import assert from "node:assert/strict";
import { buildReport, isResultConsistent, reportFilename } from "./buildReport";
import { sampleProjects, sampleResult10Lakh, sampleResult7Lakh, sampleResultZero } from "./sampleData";

const at = new Date("2026-12-12T00:00:00Z");

test("₹10 lakh report has budget, both plans, spend, remaining and exclusion reasons", () => {
  const md = buildReport({ budgetRupees: 1000000, result: sampleResult10Lakh, projects: sampleProjects, generatedAt: at });
  assert.match(md, /\*\*Budget:\*\* ₹10,00,000 \(₹10 lakh\)/);
  assert.match(md, /\| Funded \| Park \+ Lighting \| Drain \+ Lighting \|/);
  assert.match(md, /\*\*Spent:\*\* ₹10,00,000/);
  assert.match(md, /\*\*Remaining:\*\* ₹0/);
  assert.match(md, /56 points lower/);
  assert.match(md, /Synthetic data/);
});

test("₹0 report shows no funded projects and every exclusion reason", () => {
  const md = buildReport({ budgetRupees: 0, result: sampleResultZero, projects: sampleProjects, generatedAt: at });
  assert.match(md, /_No projects funded\._/);
  assert.equal((md.match(/Costs more than the entire budget\./g) ?? []).length, 6);
});

test("same inputs give identical output", () => {
  const i = { budgetRupees: 1000000, result: sampleResult10Lakh, projects: sampleProjects, generatedAt: at };
  assert.equal(buildReport(i), buildReport(i));
});

test("stale result is detected after a budget change", () => {
  const i = { budgetRupees: 700000, result: sampleResult10Lakh, projects: sampleProjects };
  assert.equal(isResultConsistent(i), false);
  assert.equal(isResultConsistent({ ...i, budgetRupees: 1000000 }), true);
});

test("needs-review projects are listed and not called 'left out'; pipes are escaped", () => {
  const projects = { ...sampleProjects, projects: [...sampleProjects.projects, { id: "x", ward: "Ward D", title: "A|B", cost_rupees: 100000, request_count: 3 }] };
  const result = { ...sampleResult10Lakh, needs_review: ["x"] };
  const md = buildReport({ budgetRupees: 1000000, result, projects, generatedAt: at });
  assert.match(md, /## Needs review/);
  assert.match(md, /A\\\|B \(Ward D\)/);
  // Not listed as "left out" in either plan section; only under Needs review.
  assert.equal(md.split("## Needs review")[0].includes("A\\|B"), false);
});

test("PDF filename includes budget", () => {
  assert.equal(reportFilename(700000), "civic-balance-decision-report-700000.pdf");
});

test("₹7 lakh report: park vs drain, with both lighting exclusions", () => {
  const md = buildReport({ budgetRupees: 700000, result: sampleResult7Lakh, projects: sampleProjects, generatedAt: at });
  assert.match(md, /\| Funded \| Park \| Drain \|/);
  assert.match(md, /\*\*Budget:\*\* ₹7,00,000 \(₹7 lakh\)/);
  assert.equal(isResultConsistent({ budgetRupees: 700000, result: sampleResult7Lakh, projects: sampleProjects }), true);
});

test("the shared API fixture produces an explained need trade-off", () => {
  const report = buildReport({
    budgetRupees: simulationFixture.request.budget_rupees,
    result: simulationFixture.response,
    projects: projectsFixture,
    generatedAt: at,
  });

  assert.match(report, /Score 88, loss 56/);
  assert.match(report, /Ward A: park/);
});
