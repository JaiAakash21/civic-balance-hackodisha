import React from "react";
import { CheckCircle2, Coins, ShieldCheck, Users } from "lucide-react";
import type { AllocationPlan, PolicyKind, Project } from "@/types/civic";
import { formatRupees, projectLabel } from "@/lib/formatting";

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
  const isNeed = policyKind === "need";
  const headerBg = isNeed ? "bg-[#1f6a37]" : "bg-[#163663]";
  const borderClass = isNeed ? "border-[#1f6a37]/30" : "border-[#163663]/25";
  const badgeBg = isNeed ? "bg-[#2e8549]" : "bg-[#244d85]";

  const selectedProjects = plan.selected_ids
    .map((id) => projectsById[id])
    .filter((p): p is Project => Boolean(p));

  return (
    <section
      aria-label={title}
      className={`flex flex-col overflow-hidden rounded-xl border ${borderClass} bg-white shadow-sm`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-white ${headerBg}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
            {isNeed ? (
              <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
            ) : (
              <Users className="h-5 w-5 text-white" aria-hidden="true" />
            )}
          </div>
          <div>
            <h3 className="text-base font-bold leading-tight text-white">
              {title}
            </h3>
            <p className="mt-0.5 text-xs text-white/85">{subtitle}</p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-white ${badgeBg}`}
        >
          {isNeed ? "Evidence-Based" : "Popular Choice"}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-4">
            <p className="tabular-nums text-2xl font-extrabold tracking-tight text-[#12284c] sm:text-3xl">
              {formatRupees(plan.spent_rupees)}
            </p>
            <div className="text-right">
              <p className="text-[11px] font-semibold text-slate-500">
                {isNeed ? "Need points" : "Resident requests"}
              </p>
              <p className="tabular-nums text-2xl font-extrabold leading-none text-slate-950">
                {plan.score}
              </p>
            </div>
          </div>

          {selectedProjects.length === 0 ? (
            <div className="my-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-slate-600">
              None — no eligible proposals fit within{" "}
              <strong className="tabular-nums text-slate-900">
                {formatRupees(budgetRupees)}
              </strong>
              .
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 py-1">
              {selectedProjects.map((project) => (
                <li
                  key={project.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => onInspectEvidence?.(project.id)}
                      className="break-words text-left text-sm font-semibold text-slate-800 hover:text-[#163663] hover:underline"
                    >
                      {projectLabel(project)}
                    </button>
                  </div>
                  <span className="tabular-nums shrink-0 text-sm font-bold text-slate-900">
                    {formatRupees(project.cost_rupees)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-3 text-sm">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <Coins
              className={`h-4 w-4 ${
                isNeed ? "text-amber-500" : "text-[#163663]"
              }`}
              aria-hidden="true"
            />
            <span>Remaining Budget</span>
          </div>
          <span className="tabular-nums font-bold text-slate-950">
            {formatRupees(plan.remaining_rupees)}
          </span>
        </div>
      </div>
    </section>
  );
}
