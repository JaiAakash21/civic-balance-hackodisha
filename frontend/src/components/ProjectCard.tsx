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
    <article className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className={`h-4 w-4 shrink-0 ${
                policyKind === "need" ? "text-emerald-700" : "text-blue-700"
              }`}
              aria-hidden="true"
            />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {project.ward}
            </span>
          </div>
          <h4 className="mt-0.5 text-base font-bold text-slate-950">
            {project.title}
          </h4>
        </div>

        <div className="text-right">
          <p className="tabular-nums text-sm font-bold text-slate-950">
            {formatRupees(project.cost_rupees)}
          </p>
          <p className="tabular-nums text-xs font-semibold text-slate-600">
            {policyKind === "requests"
              ? `${project.request_count} requests`
              : needBreakdown
                ? `${needBreakdown.total} need pts`
                : "Needs review"}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <dl className="tabular-nums flex flex-wrap items-center gap-x-4 gap-y-1">
          <div className="flex items-center gap-1">
            <dt className="text-slate-500">Requests:</dt>
            <dd className="font-semibold text-slate-900">
              {project.request_count}
            </dd>
          </div>
          <div className="flex items-center gap-1">
            <dt className="text-slate-500">Severity:</dt>
            <dd className="font-semibold text-slate-900">
              {project.ratings.severity ?? "Missing"}
            </dd>
          </div>
          <div className="flex items-center gap-1">
            <dt className="text-slate-500">Households:</dt>
            <dd className="font-semibold text-slate-900">
              {project.ratings.households_affected ?? "Missing"}
            </dd>
          </div>
          <div className="flex items-center gap-1">
            <dt className="text-slate-500">Gap:</dt>
            <dd className="font-semibold text-slate-900">
              {project.ratings.prior_investment_gap ?? "Missing"}
            </dd>
          </div>
        </dl>

        {onInspectEvidence ? (
          <button
            type="button"
            onClick={() => onInspectEvidence(project.id)}
            className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Inspect evidence
          </button>
        ) : null}
      </div>
    </article>
  );
}
