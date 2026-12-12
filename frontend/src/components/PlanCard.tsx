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

  const badgeClasses =
    policyKind === "need"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : "border-sky-200 bg-sky-50 text-sky-900";

  const barColor = policyKind === "need" ? "bg-emerald-600" : "bg-sky-600";

  const selectedProjects = plan.selected_ids
    .map((id) => projectsById[id])
    .filter((p): p is Project => Boolean(p));

  return (
    <section
      aria-label={title}
      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClasses}`}
          >
            {policyKind === "need"
              ? "Evidence-Weighted Policy"
              : "Complaint-Volume Policy"}
          </span>
          <h3 className="mt-2 text-lg font-bold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Total Score
          </p>
          <p className="text-xl font-bold text-slate-900">
            {plan.score}{" "}
            <span className="text-xs font-medium text-slate-600">
              {unitLabel}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-700">
            Spent:{" "}
            <strong className="text-slate-900">
              {formatRupees(plan.spent_rupees)}
            </strong>
          </span>
          <span className="font-medium text-slate-700">
            Remaining:{" "}
            <strong className="text-slate-900">
              {formatRupees(plan.remaining_rupees)}
            </strong>
          </span>
        </div>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200"
          aria-hidden="true"
        >
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${utilizationPct}%` }}
          />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Funded Proposals ({selectedProjects.length})
        </h4>

        {selectedProjects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-600">
            None — no eligible proposals fit within{" "}
            <span className="font-semibold text-slate-900">
              {formatRupees(budgetRupees)}
            </span>
            .
          </div>
        ) : (
          <div className="space-y-3">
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

      <div className="mt-6 border-t border-slate-200 pt-5">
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
