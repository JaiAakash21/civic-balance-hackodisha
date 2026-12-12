import type { ProjectsResponse, SimulateResponse } from "@/types/civic";

export const DEFAULT_BUDGET_RUPEES = 1_000_000;

export const SAMPLE_DATASET_VERSION = "demo-v1-synthetic";

export const SAMPLE_PROJECTS_RESPONSE: ProjectsResponse = {
  dataset_version: SAMPLE_DATASET_VERSION,
  synthetic_data: true,
  projects: [
    {
      id: "park",
      ward: "Ward A",
      title: "Park",
      cost_rupees: 700_000,
      request_count: 80,
      ratings: {
        severity: 1,
        households_affected: 4,
        prior_investment_gap: 1,
      },
      evidence_notes:
        "Synthetic example: high volume of resident beautification requests with minor seasonal puddling and recent prior investment.",
    },
    {
      id: "drain",
      ward: "Ward B",
      title: "Drain",
      cost_rupees: 700_000,
      request_count: 12,
      ratings: {
        severity: 5,
        households_affected: 4,
        prior_investment_gap: 5,
      },
      evidence_notes:
        "Synthetic example: documented severe flood exposure affecting lower-lying households with no comparable drainage investment in recent cycles.",
    },
    {
      id: "lighting",
      ward: "Ward C",
      title: "Lighting",
      cost_rupees: 300_000,
      request_count: 25,
      ratings: {
        severity: 2,
        households_affected: 3,
        prior_investment_gap: 3,
      },
      evidence_notes:
        "Synthetic example: safety and evening drainage-corridor visibility upgrade along primary ward access lanes.",
    },
  ],
};

const SAMPLE_SIMULATIONS_BY_BUDGET: Record<number, SimulateResponse> = {
  0: {
    dataset_version: SAMPLE_DATASET_VERSION,
    synthetic_data: true,
    requests_plan: {
      selected_ids: [],
      spent_rupees: 0,
      remaining_rupees: 0,
      score: 0,
      exclusions: [
        { project_id: "drain", cost_rupees: 700_000, reason: "over_budget" },
        { project_id: "lighting", cost_rupees: 300_000, reason: "over_budget" },
        { project_id: "park", cost_rupees: 700_000, reason: "over_budget" },
      ],
    },
    need_plan: {
      selected_ids: [],
      spent_rupees: 0,
      remaining_rupees: 0,
      score: 0,
      exclusions: [
        { project_id: "drain", cost_rupees: 700_000, reason: "over_budget" },
        { project_id: "lighting", cost_rupees: 300_000, reason: "over_budget" },
        { project_id: "park", cost_rupees: 700_000, reason: "over_budget" },
      ],
    },
    needs_review: [],
  },
  700_000: {
    dataset_version: SAMPLE_DATASET_VERSION,
    synthetic_data: true,
    requests_plan: {
      selected_ids: ["park"],
      spent_rupees: 700_000,
      remaining_rupees: 0,
      score: 80,
      exclusions: [
        {
          project_id: "drain",
          cost_rupees: 700_000,
          reason: "lower_score",
          alternative: {
            selected_ids: ["drain"],
            spent_rupees: 700_000,
            remaining_rupees: 0,
            score: 12,
          },
          score_loss: 68,
        },
        {
          project_id: "lighting",
          cost_rupees: 300_000,
          reason: "lower_score",
          alternative: {
            selected_ids: ["lighting"],
            spent_rupees: 300_000,
            remaining_rupees: 400_000,
            score: 25,
          },
          score_loss: 55,
        },
      ],
    },
    need_plan: {
      selected_ids: ["drain"],
      spent_rupees: 700_000,
      remaining_rupees: 0,
      score: 94,
      exclusions: [
        {
          project_id: "lighting",
          cost_rupees: 300_000,
          reason: "lower_score",
          alternative: {
            selected_ids: ["lighting"],
            spent_rupees: 300_000,
            remaining_rupees: 400_000,
            score: 50,
          },
          score_loss: 44,
        },
        {
          project_id: "park",
          cost_rupees: 700_000,
          reason: "lower_score",
          alternative: {
            selected_ids: ["park"],
            spent_rupees: 700_000,
            remaining_rupees: 0,
            score: 38,
          },
          score_loss: 56,
        },
      ],
    },
    needs_review: [],
  },
  1_000_000: {
    dataset_version: SAMPLE_DATASET_VERSION,
    synthetic_data: true,
    requests_plan: {
      selected_ids: ["lighting", "park"],
      spent_rupees: 1_000_000,
      remaining_rupees: 0,
      score: 105,
      exclusions: [
        {
          project_id: "drain",
          cost_rupees: 700_000,
          reason: "lower_score",
          alternative: {
            selected_ids: ["drain", "lighting"],
            spent_rupees: 1_000_000,
            remaining_rupees: 0,
            score: 37,
          },
          score_loss: 68,
        },
      ],
    },
    need_plan: {
      selected_ids: ["drain", "lighting"],
      spent_rupees: 1_000_000,
      remaining_rupees: 0,
      score: 144,
      exclusions: [
        {
          project_id: "park",
          cost_rupees: 700_000,
          reason: "lower_score",
          alternative: {
            selected_ids: ["lighting", "park"],
            spent_rupees: 1_000_000,
            remaining_rupees: 0,
            score: 88,
          },
          score_loss: 56,
        },
      ],
    },
    needs_review: [],
  },
};

export function getSampleSimulation(budgetRupees: number): SimulateResponse | null {
  return SAMPLE_SIMULATIONS_BY_BUDGET[budgetRupees] ?? null;
}
