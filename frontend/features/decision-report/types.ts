// Field names follow the CIVIC-BALANCE build plan (GET /api/projects, POST /api/simulate).
// If contracts/simulation-example.json differs, fix it HERE only.

export interface Project {
  id: string;
  ward: string;
  title: string;
  cost_rupees: number;
  request_count: number;
}

export interface ProjectsResponse {
  dataset_version: string;
  synthetic_data: boolean;
  projects: Project[];
}

export interface Exclusion {
  project_id: string;
  /** Human-readable reason from the engine, e.g. the 56-point trade-off. */
  reason: string;
}

export interface Plan {
  selected_ids: string[];
  spent_rupees: number;
  remaining_rupees: number;
  score: number;
  exclusions: Exclusion[];
}

export type NeedsReviewItem = string | { project_id: string; reason?: string };

export interface SimulationResult {
  requests_plan: Plan;
  need_plan: Plan;
  needs_review: NeedsReviewItem[];
}

export interface ReportInput {
  /** The budget this exact result was computed for. */
  budgetRupees: number;
  result: SimulationResult;
  projects: ProjectsResponse;
  /** Injectable so output is deterministic in tests. */
  generatedAt?: Date;
}