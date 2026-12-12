import React from "react";
import { ArrowRightLeft, Ban } from "lucide-react";
import type { Exclusion, PolicyKind, Project } from "@/types/civic";
import { formatRupees, getExclusionReasonLabel } from "@/lib/formatting";

interface ExclusionExplanationProps {
  exclusions: Exclusion[];
  winningScore: number;
  budgetRupees: number;
  policyKind: PolicyKind;
  projectsById: Record<string, Project>;
}

export function ExclusionExplanation({
  exclusions,
  winningScore,
  budgetRupees,
  policyKind,
  projectsById,
}: ExclusionExplanationProps) {
  const unitLabel = policyKind === "need" ? "need pts" : "requests";

  if (exclusions.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        All eligible proposals are funded under this policy.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
        Excluded Proposals &amp; Trade-Offs ({exclusions.length})
      </h4>

      <ul className="divide-y divide-slate-200 border-t border-slate-200">
        {exclusions.map((exclusion) => {
          const project = projectsById[exclusion.project_id];
          const displayName = project
            ? `${project.ward} – ${project.title}`
            : exclusion.project_id;

          const alternativeNames = exclusion.alternative
            ? exclusion.alternative.selected_ids.map((id) => {
                const altProject = projectsById[id];
                return altProject ? altProject.title : id;
              })
            : [];

          const altBarPct =
            exclusion.alternative && winningScore > 0
              ? Math.min(
                  100,
                  Math.round((exclusion.alternative.score / winningScore) * 100)
                )
              : 0;

          return (
            <li key={exclusion.project_id} className="py-3.5 first:pt-3 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Ban
                    className="h-4 w-4 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-bold text-slate-950">
                    {displayName}
                  </span>
                  <span className="tabular-nums text-xs text-slate-500">
                    ({formatRupees(exclusion.cost_rupees)})
                  </span>
                </div>

                <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-950">
                  {getExclusionReasonLabel(exclusion.reason)}
                </span>
              </div>

              {exclusion.reason === "over_budget" ? (
                <p className="mt-1.5 text-xs text-slate-600">
                  Excluded because {formatRupees(exclusion.cost_rupees)} exceeds
                  the {formatRupees(budgetRupees)} budget ceiling.
                </p>
              ) : exclusion.alternative &&
                exclusion.score_loss !== undefined ? (
                <div className="mt-2.5 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-950">
                      <ArrowRightLeft
                        className="h-3.5 w-3.5 text-amber-700"
                        aria-hidden="true"
                      />
                      Trade-off: {exclusion.score_loss} {unitLabel} lower than
                      winning plan
                    </span>
                    <span className="tabular-nums font-semibold text-slate-600">
                      {exclusion.alternative.score} vs {winningScore} {unitLabel}
                    </span>
                  </div>

                  <div
                    className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
                    aria-hidden="true"
                  >
                    <div
                      className={`h-full ${
                        policyKind === "need" ? "bg-emerald-700" : "bg-blue-700"
                      }`}
                      style={{ width: `${altBarPct}%` }}
                    />
                  </div>

                  <p className="mt-2 leading-relaxed">
                    Best feasible plan including{" "}
                    <strong className="text-slate-950">
                      {project ? project.title : exclusion.project_id}
                    </strong>
                    :{" "}
                    <span className="font-semibold text-slate-950">
                      {alternativeNames.join(" + ")}
                    </span>{" "}
                    scores{" "}
                    <strong className="tabular-nums text-slate-950">
                      {exclusion.alternative.score} {unitLabel}
                    </strong>{" "}
                    (spend {formatRupees(exclusion.alternative.spent_rupees)},
                    remaining{" "}
                    {formatRupees(exclusion.alternative.remaining_rupees)}).
                  </p>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
