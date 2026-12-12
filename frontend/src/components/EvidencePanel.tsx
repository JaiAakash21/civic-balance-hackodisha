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
      className="border border-slate-300/80 bg-white shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 p-5 sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList
              className="h-5 w-5 text-slate-700"
              aria-hidden="true"
            />
            <h2
              id="evidence-panel-heading"
              className="text-base font-bold tracking-tight text-slate-950"
            >
              Proposal Evidence &amp; Need Score Matrix
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Need formula:{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-900">
              10 × severity + 6 × households affected + 4 × prior investment gap
            </code>{" "}
            (max 100).
          </p>
        </div>

        {syntheticData ? (
          <span className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-900">
            Synthetic Sample Evidence
          </span>
        ) : null}
      </div>

      {needsReview.length > 0 ? (
        <div
          role="status"
          className="border-b border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-950 sm:px-6"
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle
              className="h-4 w-4 text-amber-700"
              aria-hidden="true"
            />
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

      <div className="grid divide-y divide-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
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
              className={`flex flex-col justify-between p-5 transition sm:p-6 ${
                isHighlighted ? "bg-blue-50/50" : "bg-white"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {project.ward}
                    </p>
                    <h3 className="mt-0.5 text-lg font-bold text-slate-950">
                      {project.title}
                    </h3>
                  </div>
                  <span className="tabular-nums rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-900">
                    {formatRupees(project.cost_rupees)}
                  </span>
                </div>

                {reviewItem ? (
                  <div className="mt-2 inline-flex items-center rounded-md border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-950">
                    Needs review
                  </div>
                ) : null}

                <div className="mt-4 space-y-2.5 border-y border-slate-200 py-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Resident Requests</span>
                    <span className="tabular-nums font-bold text-slate-950">
                      {project.request_count}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Need Score</span>
                      <span className="tabular-nums font-bold text-slate-950">
                        {breakdown ? `${breakdown.total} / 100` : "Incomplete"}
                      </span>
                    </div>

                    {breakdown ? (
                      <>
                        <div
                          className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-100"
                          aria-hidden="true"
                        >
                          <div
                            className="bg-emerald-700"
                            style={{ width: `${breakdown.severityWeighted}%` }}
                            title={`Severity: ${breakdown.severityWeighted}`}
                          />
                          <div
                            className="bg-teal-500"
                            style={{ width: `${breakdown.householdsWeighted}%` }}
                            title={`Households: ${breakdown.householdsWeighted}`}
                          />
                          <div
                            className="bg-sky-500"
                            style={{ width: `${breakdown.gapWeighted}%` }}
                            title={`Prior gap: ${breakdown.gapWeighted}`}
                          />
                        </div>
                        <p className="tabular-nums mt-1.5 font-mono text-[11px] text-slate-500">
                          10×{project.ratings.severity} (
                          {breakdown.severityWeighted}) + 6×
                          {project.ratings.households_affected} (
                          {breakdown.householdsWeighted}) + 4×
                          {project.ratings.prior_investment_gap} (
                          {breakdown.gapWeighted})
                        </p>
                      </>
                    ) : (
                      <p className="mt-1 text-[11px] font-medium text-amber-800">
                        Missing rating fields; withheld until reviewed.
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Evidence Notes
                  </p>
                  {hasMissingEvidence ? (
                    <p className="mt-1.5 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs font-medium text-amber-900">
                      Missing evidence notes — marked Needs review.
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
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
