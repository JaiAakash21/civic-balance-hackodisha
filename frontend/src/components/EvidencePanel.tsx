"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Info,
  Lightbulb,
  Trees,
  Waves,
} from "lucide-react";
import type { NeedsReviewItem, Project } from "@/types/civic";
import { computeNeedScoreBreakdown, formatRupees, projectLabel } from "@/lib/formatting";

interface EvidencePanelProps {
  projects: Project[];
  needsReview: NeedsReviewItem[];
  syntheticData: boolean;
  requestsIds: string[];
  needIds: string[];
  clearHighlight: () => void;
  highlightedProjectId: string | null;
}

function ProjectThumbnail({ projectId }: { projectId: string }) {
  if (projectId === "park" || projectId === "P-A-PARK") {
    return (
      <div className="flex h-12 w-12 shrink-0 xl:h-14 xl:w-14 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-600 via-green-500 to-lime-400 text-white shadow-xs">
        <Trees className="h-6 w-6 drop-shadow-xs" aria-hidden="true" />
      </div>
    );
  }
  if (projectId === "drain" || projectId === "P-B-DRAIN") {
    return (
      <div className="flex h-12 w-12 shrink-0 xl:h-14 xl:w-14 items-center justify-center rounded-lg bg-gradient-to-br from-slate-700 via-sky-700 to-cyan-500 text-white shadow-xs">
        <Waves className="h-6 w-6 drop-shadow-xs" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="flex h-12 w-12 shrink-0 xl:h-14 xl:w-14 items-center justify-center rounded-lg bg-gradient-to-br from-slate-900 via-blue-900 to-amber-500 text-white shadow-xs">
      <Lightbulb className="h-6 w-6 drop-shadow-xs" aria-hidden="true" />
    </div>
  );
}

export function EvidencePanel({
  projects,
  needsReview,
  syntheticData,
  requestsIds,
  needIds,
  clearHighlight,
  highlightedProjectId,
}: EvidencePanelProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const reviewByProjectId = Object.fromEntries(
    needsReview.map((item) => [item.project_id, item])
  );

  function toggleExpand(projectId: string, expanded: boolean) {
    if (highlightedProjectId === projectId) clearHighlight();
    setExpandedIds((prev) => ({
      ...prev,
      [projectId]: !expanded,
    }));
  }

  return (
    <section id="proposal-evidence-panel" aria-labelledby="evidence-panel-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="evidence-panel-heading"
          className="text-lg font-bold tracking-tight text-[#12284c]"
        >
          Municipal Projects &amp; Evidence
        </h2>

        {syntheticData ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-2xs">
            <Info className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            All data is synthetic for demonstration
          </span>
        ) : null}
      </div>

      {needsReview.length > 0 ? (
        <div
          role="status"
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>
              {needsReview.length} proposal
              {needsReview.length === 1 ? "" : "s"} withheld from allocation
              (Needs review)
            </span>
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-amber-900">
            {needsReview.map((item) => (
              <li key={item.project_id}>
                <span className="font-semibold">{item.project_id}</span> —{" "}
                {item.status}; missing:{" "}
                <code className="font-mono">
                  {item.missing_fields.join(", ")}
                </code>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => {
          const breakdown = computeNeedScoreBreakdown(project.ratings);
          const reviewItem = reviewByProjectId[project.id];
          const requests = requestsIds.includes(project.id);
          const need = needIds.includes(project.id);
          const hasMissingEvidence =
            !project.evidence_notes || !project.evidence_notes.trim();
          const isExpanded =
            highlightedProjectId === project.id ||
            (expandedIds[project.id] ?? (hasMissingEvidence || Boolean(reviewItem)));

          return (
            <article
              key={project.id}
              id={`evidence-card-${project.id}`}
              tabIndex={-1}
              aria-labelledby={`evidence-title-${project.id}`}
              className={`flex flex-col justify-between rounded-xl border bg-white p-4 shadow-sm transition ${
                highlightedProjectId === project.id
                  ? "border-[#163663] ring-2 ring-[#163663]/20"
                  : "border-slate-200/90"
              }`}
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <ProjectThumbnail projectId={project.id} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 id={`evidence-title-${project.id}`} className="text-sm font-bold text-slate-950">
                        {projectLabel(project)}
                      </h3>
                      {reviewItem ? (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          Needs review
                        </span>
                      ) : requests || need ? (
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          {requests && need ? "Both plans" : requests ? "Requests only" : "Need only"}
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          Unfunded
                        </span>
                      )}
                    </div>

                    <p className="tabular-nums mt-1.5 text-xs text-slate-600">
                      Cost:{" "}
                      <strong className="text-slate-900">
                        {formatRupees(project.cost_rupees)}
                      </strong>{" "}
                      | Requests:{" "}
                      <strong className="text-slate-900">
                        {project.request_count}
                      </strong>
                    </p>
                    <p className="tabular-nums mt-1 text-xs text-slate-600">
                      Need Score:{" "}
                      <strong className="text-slate-950">
                        {breakdown ? `${breakdown.total} / 100` : "Incomplete"}
                      </strong>
                    </p>
                  </div>
                </div>

                {isExpanded ? (
                  <div id={`evidence-details-${project.id}`} className="mt-3.5 space-y-3 border-t border-slate-100 pt-3 text-sm">
                    {breakdown ? (
                      <dl aria-label="Need score breakdown" className="divide-y divide-slate-200 rounded-lg bg-slate-50 px-3 text-xs text-slate-700">
                        {[
                          { label: "Severity", rating: project.ratings.severity, weight: 10, points: breakdown.severityWeighted },
                          { label: "Households affected", rating: project.ratings.households_affected, weight: 6, points: breakdown.householdsWeighted },
                          { label: "Past investment gap", rating: project.ratings.prior_investment_gap, weight: 4, points: breakdown.gapWeighted },
                        ].map(({ label, rating, weight, points }) => (
                          <div key={label} className="flex flex-wrap justify-between gap-x-2 gap-y-1 py-2">
                            <dt className="font-medium">{label}</dt>
                            <dd className="tabular-nums">{rating} × {weight} = <strong>{points}</strong></dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="font-medium text-amber-800">
                        Missing rating fields; withheld until reviewed.
                      </p>
                    )}

                    {hasMissingEvidence ? (
                      <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 font-medium text-amber-900">
                        Missing evidence notes — marked Needs review.
                      </p>
                    ) : (
                      <p className="leading-relaxed text-slate-700">
                        {project.evidence_notes}
                      </p>
                    )}
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                aria-expanded={isExpanded}
                aria-controls={isExpanded ? `evidence-details-${project.id}` : undefined}
                onClick={() => toggleExpand(project.id, isExpanded)}
                className="mt-3 flex min-h-11 w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm font-semibold text-[#163663] transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span>{isExpanded ? "Hide Details" : "View Details"}</span>
                {isExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
