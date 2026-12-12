import React from "react";
import { CheckCircle2, FileText } from "lucide-react";
import type { PolicyKind, Project } from "@/types/civic";
import { computeNeedScoreBreakdown, formatRupees } from "@/lib/formatting";

interface ProjectCardProps {
  project: Project;
  policyKind: PolicyKind;
  onInspectEvidence?: (projectId: string) => void;
}

export function ProjectCard({
  project,
  policyKind,
  onInspectEvidence,
}: ProjectCardProps) {
  const needBreakdown = computeNeedScoreBreakdown(project.ratings);

  return (
    <article className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-slate-300">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <CheckCircle2
              className={`h-4 w-4 shrink-0 ${
                policyKind === "need" ? "text-emerald-600" : "text-sky-600"
              }`}
              aria-hidden="true"
            />
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {project.ward}
            </span>
          </div>
          <h4 className="mt-0.5 text-base font-semibold text-slate-900">
            {project.title}
          </h4>
        </div>

        <div className="text-right">
          <p className="text-sm font-bold text-slate-900">
            {formatRupees(project.cost_rupees)}
          </p>
          <p className="text-xs font-medium text-slate-600">
            {policyKind === "requests"
              ? `${project.request_count} requests`
              : needBreakdown
                ? `${needBreakdown.total} need pts`
                : "Needs review"}
          </p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-3 text-xs text-slate-600 sm:grid-cols-4">
        <div>
          <dt className="text-slate-500">Requests</dt>
          <dd className="font-semibold text-slate-900">
            {project.request_count}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Severity</dt>
          <dd className="font-semibold text-slate-900">
            {project.ratings.severity ?? "Missing"}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Households</dt>
          <dd className="font-semibold text-slate-900">
            {project.ratings.households_affected ?? "Missing"}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Prior Gap</dt>
          <dd className="font-semibold text-slate-900">
            {project.ratings.prior_investment_gap ?? "Missing"}
          </dd>
        </div>
      </dl>

      {onInspectEvidence ? (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => onInspectEvidence(project.id)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-slate-900"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Inspect evidence
          </button>
        </div>
      ) : null}
    </article>
  );
}
