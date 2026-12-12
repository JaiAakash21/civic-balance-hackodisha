// Stand-in until contracts/simulation-example.json and the live API are available.
import type { ProjectsResponse, SimulationResult } from "./types";

export const sampleProjects: ProjectsResponse = {
  dataset_version: "demo-1",
  synthetic_data: true,
  projects: [
    { id: "ward-a-park", ward: "Ward A", title: "Park", cost_rupees: 700000, request_count: 80 },
    { id: "ward-b-drain", ward: "Ward B", title: "Drain", cost_rupees: 700000, request_count: 12 },
    { id: "ward-c-lighting", ward: "Ward C", title: "Lighting", cost_rupees: 300000, request_count: 25 },
  ],
};

export const sampleResult10Lakh: SimulationResult = {
  requests_plan: {
    selected_ids: ["ward-a-park", "ward-c-lighting"],
    spent_rupees: 1000000,
    remaining_rupees: 0,
    score: 105,
    exclusions: [
      { project_id: "ward-b-drain", reason: "Best requests plan including the drain scores 37 vs 105 (68 points lower)." },
    ],
  },
  need_plan: {
    selected_ids: ["ward-b-drain", "ward-c-lighting"],
    spent_rupees: 1000000,
    remaining_rupees: 0,
    score: 144,
    exclusions: [
      { project_id: "ward-a-park", reason: "Best need plan including the park scores 88 vs 144 (56 points lower)." },
    ],
  },
  needs_review: [],
};

const emptyPlan = {
  selected_ids: [] as string[],
  spent_rupees: 0,
  remaining_rupees: 0,
  score: 0,
};

export const sampleResultZero: SimulationResult = {
  requests_plan: {
    ...emptyPlan,
    exclusions: sampleProjects.projects.map((p) => ({
      project_id: p.id,
      reason: "Costs more than the entire budget.",
    })),
  },
  need_plan: {
    ...emptyPlan,
    exclusions: sampleProjects.projects.map((p) => ({
      project_id: p.id,
      reason: "Costs more than the entire budget.",
    })),
  },
  needs_review: [],
};

export const sampleResult7Lakh: SimulationResult = {
  requests_plan: {
    selected_ids: ["ward-a-park"],
    spent_rupees: 700000,
    remaining_rupees: 0,
    score: 80,
    exclusions: [
      { project_id: "ward-b-drain", reason: "Best requests plan including the drain scores 12 vs 80 (68 points lower)." },
      { project_id: "ward-c-lighting", reason: "Best requests plan including the lighting scores 25 vs 80 (55 points lower)." },
    ],
  },
  need_plan: {
    selected_ids: ["ward-b-drain"],
    spent_rupees: 700000,
    remaining_rupees: 0,
    score: 94,
    exclusions: [
      { project_id: "ward-a-park", reason: "Best need plan including the park scores 38 vs 94 (56 points lower)." },
      { project_id: "ward-c-lighting", reason: "Best need plan including the lighting scores 50 vs 94 (44 points lower)." },
    ],
  },
  needs_review: [],
};

const SAMPLES: Record<number, SimulationResult> = {
  0: sampleResultZero,
  700000: sampleResult7Lakh,
  1000000: sampleResult10Lakh,
};

/** Fake POST /api/simulate for local testing. Replace with the real fetch during integration. */
export async function mockSimulate(budgetRupees: number): Promise<SimulationResult> {
  await new Promise((r) => setTimeout(r, 400));
  const hit = SAMPLES[budgetRupees];
  if (!hit) throw new Error("Sample API only supports ₹0, ₹7 lakh and ₹10 lakh.");
  return hit;
}