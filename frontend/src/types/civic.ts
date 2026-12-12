export interface ProjectRatings {
  severity: number | null;
  households_affected: number | null;
  prior_investment_gap: number | null;
}

export interface Project {
  id: string;
  ward: string;
  title: string;
  cost_rupees: number;
  request_count: number;
  ratings: ProjectRatings;
  evidence_notes: string | null;
}

export interface ProjectsResponse {
  dataset_version: string;
  synthetic_data: boolean;
  projects: Project[];
}

export interface SimulateRequest {
  budget_rupees: number;
}

export type ExclusionReason =
  | "over_budget"
  | "lower_score"
  | "higher_spend"
  | "project_id_tiebreak";

export interface AlternativePlan {
  selected_ids: string[];
  spent_rupees: number;
  remaining_rupees: number;
  score: number;
}

export interface Exclusion {
  project_id: string;
  cost_rupees: number;
  reason: ExclusionReason;
  alternative?: AlternativePlan;
  score_loss?: number;
}

export interface AllocationPlan {
  selected_ids: string[];
  spent_rupees: number;
  remaining_rupees: number;
  score: number;
  exclusions: Exclusion[];
}

export interface NeedsReviewItem {
  project_id: string;
  status: "Needs review";
  missing_fields: string[];
}

export interface SimulateResponse {
  dataset_version: string;
  synthetic_data: boolean;
  requests_plan: AllocationPlan;
  need_plan: AllocationPlan;
  needs_review: NeedsReviewItem[];
}

export type PolicyKind = "requests" | "need";

export type DataSourceMode = "api" | "sample";
