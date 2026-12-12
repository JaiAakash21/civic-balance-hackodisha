import React from "react";
import type { AllocationPlan, PolicyKind, Project } from "@/types/civic";
import { formatRupees } from "@/lib/formatting";
import { ProjectCard } from "@/components/ProjectCard";
import { ExclusionExplanation } from "@/components/ExclusionExplanation";

interface PlanCardProps {
  title: string;
  subtitle: string;
  policyKind: PolicyKind;
  plan: AllocationPlan;
  budgetRupees: number;
  projectsById: Record<string, Project>;
  onInspectEvidence?: (projectId: string) => void;
}

export function PlanCard({
  title,
  subtitle,
  policyKind,
  plan,
  budgetRupees,
  projectsById,
  onInspectEvidence,
}: PlanCardProps) {
  const unitLabel = policyKind === "need" ? "need pts" : "requests";
  const utilizationPct =
    budgetRupees > 0
      ? Math.min(100, Math.round((plan.spent_rupees / budgetRupees) * 100))
      : 0;

  const topRule =
    policyKind === "need" ? "border-t-emerald-700" : "border-t-blue-700";
  const barColor = policyKind === "need" ? "bg-emerald-700" : "bg-blue-700";
  const policyTagClasses =
    policyKind === "need"
      ? "bg-emerald-50 text-emerald-900 border-emerald-200"
      : "bg-blue-50 text-blue-900 border-blue-200";

  const selectedProjects = plan.selected_ids
    .map((id) => projectsById[id])
    .filter((p): p is Project => Boolean(p));

  return (
    <section
      aria-label={title}
      className={`flex flex-col border border-slate-300/80 border-t-4 ${topRule} bg-white shadow-xs`}
    >
      <div className="border-b border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span
              className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${policyTagClasses}`}
            >
              {policyKind === "need"
                ? "Evidence-Weighted Policy"
                : "Complaint-Volume Policy"}
            </span>
            <h3 className="mt-2 text-lg font-bold tracking-tight text-slate-950">
              {title}
            </h3>
            <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>
          </div>

          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Plan Score
            </p>
            <p className="tabular-nums text-2xl font-bold tracking-tight text-slate-950">
              {plan.score}{" "}
              <span className="text-xs font-semibold text-slate-600">
                {unitLabel}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-4">
          <div className="tabular-nums flex items-center justify-between text-xs text-slate-600">
            <span>
              Spent:{" "}
              <strong className="text-slate-950">
                {formatRupees(plan.spent_rupees)}
              </strong>
            </span>
            <span>
              Remaining:{" "}
              <strong className="text-slate-950">
                {formatRupees(plan.remaining_rupees)}
              </strong>
            </span>
          </div>
          <div
            className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100"
            aria-hidden="true"
          >
            <div
              className={`h-full transition-all ${barColor}`}
              style={{ width: `${utilizationPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Funded Proposals ({selectedProjects.length})
        </h4>

        {selectedProjects.length === 0 ? (
          <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-600">
            None — no eligible proposals fit within{" "}
            <strong className="tabular-nums text-slate-950">
              {formatRupees(budgetRupees)}
            </strong>
            .
          </div>
        ) : (
          <div className="mt-3 divide-y divide-slate-200">
            {selectedProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                policyKind={policyKind}
                onInspectEvidence={onInspectEvidence}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-auto border-t border-slate-200 bg-slate-50/40 p-5 sm:p-6">
        <ExclusionExplanation
          exclusions={plan.exclusions}
          winningScore={plan.score}
          budgetRupees={budgetRupees}
          policyKind={policyKind}
          projectsById={projectsById}
        />
      </div>
    </section>
  );
}
