import React, { useId, useState } from "react";
import { Lightbulb } from "lucide-react";
import type { Exclusion, PolicyKind, Project } from "@/types/civic";
import { formatRupees, projectLabel } from "@/lib/formatting";

interface ExclusionExplanationProps {
  exclusions: Exclusion[];
  selectedIds: string[];
  winningScore: number;
  budgetRupees: number;
  policyKind: PolicyKind;
  projectsById: Record<string, Project>;
}

export function ExclusionExplanation({
  exclusions,
  selectedIds,
  winningScore,
  budgetRupees,
  policyKind,
  projectsById,
}: ExclusionExplanationProps) {
  const unitLabel = policyKind === "need" ? "need pts" : "requests";
  const policyTitle = policyKind === "need" ? "Need Policy" : "Requests Policy";

  const selectId = useId();
  const [selectedExclusion, setSelectedExclusion] = useState<string | null>(null);
  const primary = exclusions.find((item) => item.project_id === selectedExclusion) ?? exclusions[0];

  if (!primary) {
    return (
      <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <h3 className="text-base font-bold text-[#12284c]">
          Exclusion Trade-Off Analysis
        </h3>
        <p className="mt-2 text-sm text-slate-600">
          All eligible proposals are funded within {formatRupees(budgetRupees)}{" "}
          under {policyTitle}.
        </p>
      </section>
    );
  }

  const primaryProject = projectsById[primary.project_id];
  const primaryTitle = primaryProject
    ? projectLabel(primaryProject)
    : primary.project_id;
  const primaryShortName = primaryProject
    ? primaryProject.title
    : primary.project_id;

  const winningNames =
    selectedIds.length > 0
      ? selectedIds
          .map((id) => projectsById[id]?.title ?? id)
          .join(" + ")
      : "None";

  return (
    <section
      aria-label={policyKind === "need" ? "Exclusion explanation" : "Requests exclusion explanation"}
      className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm"
    >
      {exclusions.length > 1 && (
        <div className="mb-4">
          <label htmlFor={selectId} className="block text-sm font-semibold text-slate-700">
            Excluded project <span className="font-normal">({policyTitle})</span>
          </label>
          <select
            id={selectId}
            value={primary.project_id}
            onChange={(event) => setSelectedExclusion(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163663]"
          >
            {exclusions.map(({ project_id }) => (
              <option key={project_id} value={project_id}>
                {projectsById[project_id]?.title ?? project_id}
              </option>
            ))}
          </select>
        </div>
      )}
      <div aria-live="polite">
        <div>
          <h3 className="text-base font-bold text-[#12284c]">
            Why was {primaryTitle} excluded under {policyTitle}?
          </h3>
          {primary.reason === "over_budget" ? (
            <p className="mt-1 text-sm text-slate-600">
              Excluded because {formatRupees(primary.cost_rupees)} exceeds the{" "}
              {formatRupees(budgetRupees)} budget ceiling.
            </p>
          ) : primary.reason === "higher_spend" || primary.reason === "project_id_tiebreak" ? (
            <p className="mt-1 text-sm text-slate-600">
              Both plans have the same score. {primary.reason === "higher_spend"
                ? "The winning plan spends less."
                : "Both plans spend the same amount. The sorted project IDs break the tie."}
            </p>
          ) : primary.alternative && primary.score_loss !== undefined ? (
            <p className="mt-1 text-sm text-slate-600">
              Including {primaryShortName} would reduce the score by{" "}
              <strong className="text-slate-900">
                {primary.score_loss} {unitLabel === "need pts" ? "points" : unitLabel}
              </strong>{" "}
              ({primary.score_loss} {unitLabel} lower than winning plan).
            </p>
          ) : null}
        </div>
      </div>

      {primary.alternative && primary.score_loss !== undefined ? (
        <div className="mt-4 space-y-3">
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm"
              aria-label={`Plan comparison for ${primaryShortName}`}>
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Plan</th>
                  <th className="px-3.5 py-2.5 font-semibold">
                    Selected Projects
                  </th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">
                    Score
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="bg-emerald-50/70">
                  <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                    Current {policyKind === "need" ? "Need-Based" : "Requests-Based"}{" "}
                    Plan
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-800">
                    {winningNames}
                  </td>
                  <td className="tabular-nums px-3.5 py-2.5 text-right font-bold text-slate-950">
                    {winningScore} {unitLabel}
                  </td>
                </tr>
                <tr className="bg-white">
                  <td className="px-3.5 py-2.5 font-medium text-slate-700">
                    Best Plan with {primaryShortName}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700">
                    {primary.alternative.selected_ids
                      .map((id) => projectsById[id]?.title ?? id)
                      .join(" + ")}
                  </td>
                  <td className="tabular-nums px-3.5 py-2.5 text-right font-semibold text-slate-900">
                    {primary.alternative.score} {unitLabel}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-baseline gap-2 rounded-lg bg-slate-50 px-4 py-2">
            <span className="text-xs font-medium text-slate-600">
              Difference
            </span>
            <span className="tabular-nums text-lg font-bold text-slate-950">
              {primary.score_loss}
            </span>
            <span className="text-xs font-semibold text-slate-600">
              {policyKind === "need" ? "points" : "requests"}
            </span>
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-amber-200/70 bg-amber-50/80 px-3.5 py-2.5 text-xs font-medium text-slate-800">
        <Lightbulb
          className="h-4 w-4 shrink-0 text-amber-600"
          aria-hidden="true"
        />
        <span>
          Each alternative uses the same budget and is scored under the same policy.
        </span>
      </div>
    </section>
  );
}
