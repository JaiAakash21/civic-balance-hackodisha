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
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-xs text-slate-600">
        All eligible proposals are funded under this policy.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Excluded Proposals &amp; Trade-Offs ({exclusions.length})
      </h4>

      <ul className="space-y-2.5">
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

          return (
            <li
              key={exclusion.project_id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Ban
                    className="h-4 w-4 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-slate-900">
                    {displayName}
                  </span>
                  <span className="text-xs text-slate-500">
                    ({formatRupees(exclusion.cost_rupees)})
                  </span>
                </div>

                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                  {getExclusionReasonLabel(exclusion.reason)}
                </span>
              </div>

              {exclusion.reason === "over_budget" ? (
                <p className="mt-2 text-xs text-slate-600">
                  Excluded because {formatRupees(exclusion.cost_rupees)} exceeds
                  the total available budget of {formatRupees(budgetRupees)}.
                </p>
              ) : exclusion.alternative &&
                exclusion.score_loss !== undefined ? (
                <div className="mt-2.5 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-slate-700">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <ArrowRightLeft
                      className="h-3.5 w-3.5 text-slate-500"
                      aria-hidden="true"
                    />
                    <span>
                      Trade-off: {exclusion.score_loss} {unitLabel} lower than
                      winning plan
                    </span>
                  </div>
                  <p className="mt-1">
                    Best feasible plan including{" "}
                    <span className="font-semibold">
                      {project ? project.title : exclusion.project_id}
                    </span>
                    :{" "}
                    <span className="font-medium text-slate-900">
                      {alternativeNames.join(" + ")}
                    </span>{" "}
                    scores{" "}
                    <span className="font-semibold text-slate-900">
                      {exclusion.alternative.score} {unitLabel}
                    </span>{" "}
                    vs. winning{" "}
                    <span className="font-semibold text-slate-900">
                      {winningScore} {unitLabel}
                    </span>{" "}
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
