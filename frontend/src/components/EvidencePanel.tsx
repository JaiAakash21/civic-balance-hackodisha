import React from "react";
import { AlertCircle, ClipboardList } from "lucide-react";
import type { NeedsReviewItem, Project } from "@/types/civic";
import { computeNeedScoreBreakdown, formatRupees } from "@/lib/formatting";

interface EvidencePanelProps {
  projects: Project[];
  needsReview: NeedsReviewItem[];
  syntheticData: boolean;
  highlightedProjectId: string | null;
}

export function EvidencePanel({
  projects,
  needsReview,
  syntheticData,
  highlightedProjectId,
}: EvidencePanelProps) {
  const reviewByProjectId = Object.fromEntries(
    needsReview.map((item) => [item.project_id, item])
  );

  return (
    <section
      id="proposal-evidence-panel"
      aria-labelledby="evidence-panel-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList
              className="h-5 w-5 text-slate-700"
              aria-hidden="true"
            />
            <h2
              id="evidence-panel-heading"
              className="text-base font-semibold text-slate-900"
            >
              Proposal Evidence &amp; Scoring Breakdown
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Need score formula:{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              10 × severity + 6 × households affected + 4 × prior investment gap
            </code>{" "}
            (max 100).
          </p>
        </div>

        {syntheticData ? (
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            Synthetic Sample Evidence
          </span>
        ) : null}
      </div>

      {needsReview.length > 0 ? (
        <div
          role="status"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>
              {needsReview.length} proposal
              {needsReview.length === 1 ? "" : "s"} withheld from allocation (Needs
              review)
            </span>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-900">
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

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {projects.map((project) => {
          const breakdown = computeNeedScoreBreakdown(project.ratings);
          const reviewItem = reviewByProjectId[project.id];
          const hasMissingEvidence =
            !project.evidence_notes || !project.evidence_notes.trim();
          const isHighlighted = highlightedProjectId === project.id;

          return (
            <article
              key={project.id}
              id={`evidence-card-${project.id}`}
              className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                isHighlighted
                  ? "border-slate-900 bg-slate-50 ring-2 ring-slate-900/15"
                  : "border-slate-200 bg-slate-50/50"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {project.ward}
                    </p>
                    <h3 className="text-base font-bold text-slate-900">
                      {project.title}
                    </h3>
                  </div>
                  <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800">
                    {formatRupees(project.cost_rupees)}
                  </span>
                </div>

                {reviewItem ? (
                  <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                    Needs review
                  </div>
                ) : null}

                <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Resident Requests</span>
                    <span className="font-semibold text-slate-900">
                      {project.request_count}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-slate-600">Need Score</span>
                    <span className="font-semibold text-slate-900">
                      {breakdown ? `${breakdown.total} / 100` : "Incomplete"}
                    </span>
                  </div>
                  {breakdown ? (
                    <p className="mt-1.5 border-t border-slate-100 pt-1.5 font-mono text-[11px] text-slate-500">
                      10×{project.ratings.severity} ({breakdown.severityWeighted}
                      ) + 6×{project.ratings.households_affected} (
                      {breakdown.householdsWeighted}) + 4×
                      {project.ratings.prior_investment_gap} (
                      {breakdown.gapWeighted}) = {breakdown.total}
                    </p>
                  ) : (
                    <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-[11px] font-medium text-amber-800">
                      Missing rating fields; withheld until reviewed.
                    </p>
                  )}
                </div>

                <div className="mt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Evidence Notes
                  </p>
                  {hasMissingEvidence ? (
                    <p className="mt-1 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs font-medium text-amber-900">
                      Missing evidence notes — marked Needs review.
                    </p>
                  ) : (
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                      {project.evidence_notes}
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
