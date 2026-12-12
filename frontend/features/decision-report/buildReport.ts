import type {
  Plan,
  Project,
  ReportInput,
  NeedsReviewItem,
} from "./types";

export const formatRupees = (n: number): string => {
  const base = `₹${n.toLocaleString("en-IN")}`;
  return n > 0 && n % 100000 === 0 ? `${base} (₹${n / 100000} lakh)` : base;
};

/** Keep user/data text from breaking Markdown tables. */
const cell = (s: string): string => s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

const reviewId = (i: NeedsReviewItem) => (typeof i === "string" ? i : i.project_id);
const reviewNote = (i: NeedsReviewItem) =>
  typeof i === "string"
    ? "Missing ratings or evidence."
    : i.missing_fields?.join(", ") || i.reason || "Missing ratings or evidence.";

/**
 * The result must belong to the budget being reported. Both plans always satisfy
 * spent + remaining = budget, so a mismatch means the result is stale.
 */
export function isResultConsistent({ budgetRupees, result }: ReportInput): boolean {
  return [result.requests_plan, result.need_plan].every(
    (p) => p.spent_rupees + p.remaining_rupees === budgetRupees,
  );
}

function planSection(
  title: string,
  plan: Plan,
  byId: Map<string, Project>,
  reviewIds: Set<string>,
  all: Project[],
): string[] {
  const label = (id: string) => {
    const p = byId.get(id);
    return p ? `${p.title} (${p.ward})` : id;
  };
  const out: string[] = [`## ${title}`, ""];

  out.push(`**Total score:** ${plan.score}  `);
  out.push(`**Spent:** ${formatRupees(plan.spent_rupees)}  `);
  out.push(`**Remaining:** ${formatRupees(plan.remaining_rupees)}`, "");

  out.push("### Funded projects", "");
  if (plan.selected_ids.length === 0) {
    out.push("_No projects funded._", "");
  } else {
    out.push("| ID | Project | Ward | Cost | Requests |", "| --- | --- | --- | --- | --- |");
    for (const id of plan.selected_ids) {
      const p = byId.get(id);
      out.push(
        p
          ? `| ${cell(p.id)} | ${cell(p.title)} | ${cell(p.ward)} | ${formatRupees(p.cost_rupees)} | ${p.request_count} |`
          : `| ${cell(id)} | _unknown project_ | | | |`,
      );
    }
    out.push("");
  }

  const selected = new Set(plan.selected_ids);
  const left = all.filter((p) => !selected.has(p.id) && !reviewIds.has(p.id));
  out.push("### Projects left out", "");
  if (left.length === 0) {
    out.push("_Every eligible project was funded._", "");
  } else {
    const exclusions = new Map(plan.exclusions.map((item) => [item.project_id, item]));
    out.push("| Project | Cost | Why it was left out |", "| --- | --- | --- |");
    for (const p of left) {
      const exclusion = exclusions.get(p.id);
      let why = exclusion?.reason ?? "No reason was returned by the engine.";
      if (exclusion?.reason === "over_budget") {
        why = "Project cost exceeds the budget.";
      } else if (exclusion?.alternative) {
        const alternative = exclusion.alternative;
        const tieBreak = exclusion.reason === "higher_spend"
          ? " The winning plan spends less."
          : exclusion.reason === "project_id_tiebreak"
            ? " Project IDs break the tie."
            : "";
        why = `Best plan including it: ${alternative.selected_ids.map(label).join(" + ")}. ` +
          `Score ${alternative.score}, loss ${exclusion.score_loss ?? 0}. ` +
          `Spent ${formatRupees(alternative.spent_rupees)}, remaining ${formatRupees(alternative.remaining_rupees)}.${tieBreak}`;
      }
      out.push(`| ${cell(label(p.id))} | ${formatRupees(p.cost_rupees)} | ${cell(why)} |`);
    }
    out.push("");
  }
  return out;
}

export function buildReport(input: ReportInput): string {
  const { budgetRupees, result, projects } = input;
  const when = (input.generatedAt ?? new Date()).toISOString();
  const byId = new Map(projects.projects.map((p) => [p.id, p]));
  const reviewIds = new Set(result.needs_review.map(reviewId));
  const { requests_plan: rp, need_plan: np } = result;

  const lines: string[] = [
    "# CIVIC-BALANCE Decision Report",
    "",
    `- **Generated:** ${when}`,
    `- **Dataset version:** ${projects.dataset_version}`,
    `- **Budget:** ${formatRupees(budgetRupees)}`,
    "",
  ];
  if (projects.synthetic_data) {
    lines.push("> **Synthetic data.** All proposals and evidence in this report are labeled synthetic demo data.", "");
  }

  const names = (p: Plan) =>
    p.selected_ids.length ? p.selected_ids.map((id) => byId.get(id)?.title ?? id).join(" + ") : "None";
  lines.push(
    "## Summary",
    "",
    "| | Requests plan | Need plan |",
    "| --- | --- | --- |",
    `| Funded | ${cell(names(rp))} | ${cell(names(np))} |`,
    `| Spent | ${formatRupees(rp.spent_rupees)} | ${formatRupees(np.spent_rupees)} |`,
    `| Remaining | ${formatRupees(rp.remaining_rupees)} | ${formatRupees(np.remaining_rupees)} |`,
    `| Score | ${rp.score} | ${np.score} |`,
    "",
    "_Each plan is scored by its own policy (request count vs. need score), so compare funded projects and trade-offs rather than raw scores across plans._",
    "",
  );

  lines.push(...planSection("Requests-based plan", rp, byId, reviewIds, projects.projects));
  lines.push(...planSection("Need-based plan", np, byId, reviewIds, projects.projects));

  if (result.needs_review.length) {
    lines.push("## Needs review", "", "Excluded from both plans until ratings or evidence are completed.", "");
    lines.push("| Project | Note |", "| --- | --- |");
    for (const item of result.needs_review) {
      const id = reviewId(item);
      const p = byId.get(id);
      lines.push(`| ${cell(p ? `${p.title} (${p.ward})` : id)} | ${cell(reviewNote(item))} |`);
    }
    lines.push("");
  }

  lines.push("---", "", "The planner makes the final decision. This report is decision support only.", "");
  return lines.join("\n");
}

export function reportFilename(budgetRupees: number): string {
  return `civic-balance-decision-report-${budgetRupees}.pdf`;
}
