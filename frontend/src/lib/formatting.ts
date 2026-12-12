import type { ExclusionReason, Project, ProjectRatings } from "@/types/civic";

export function projectLabel({ ward, title }: Project): string {
  return title.startsWith(ward + ":") ? title : ward + " – " + title;
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatRupees(amount: number): string {
  return inrFormatter.format(amount);
}

export function formatRupeesCompact(amount: number): string {
  if (amount === 0) {
    return "₹0";
  }
  if (amount >= 100_000 && amount % 100_000 === 0) {
    return `₹${amount / 100_000} lakh`;
  }
  return formatRupees(amount);
}

export interface NeedScoreBreakdown {
  severityWeighted: number;
  householdsWeighted: number;
  gapWeighted: number;
  total: number;
}

export function computeNeedScoreBreakdown(
  ratings: ProjectRatings
): NeedScoreBreakdown | null {
  if (
    ratings.severity === null ||
    ratings.households_affected === null ||
    ratings.prior_investment_gap === null
  ) {
    return null;
  }

  const severityWeighted = 10 * ratings.severity;
  const householdsWeighted = 6 * ratings.households_affected;
  const gapWeighted = 4 * ratings.prior_investment_gap;

  return {
    severityWeighted,
    householdsWeighted,
    gapWeighted,
    total: severityWeighted + householdsWeighted + gapWeighted,
  };
}

const EXCLUSION_REASON_LABELS: Record<ExclusionReason, string> = {
  over_budget: "Over total budget",
  lower_score: "Lower total score",
  higher_spend: "Higher spend on tied score",
  project_id_tiebreak: "Deterministic tie-break",
};

export function getExclusionReasonLabel(reason: ExclusionReason): string {
  return EXCLUSION_REASON_LABELS[reason];
}
