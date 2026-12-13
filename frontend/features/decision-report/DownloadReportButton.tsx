"use client";

import { useState } from "react";
import { buildReport, isResultConsistent, reportFilename } from "./buildReport";
import { downloadReportPdf } from "./downloadReport";
import type { ProjectsResponse, SimulationResult } from "./types";

interface Props {
  /** Budget the `result` was computed for. Store them together when the API responds. */
  budgetRupees: number;
  result: SimulationResult | null;
  projects: ProjectsResponse | null;
  /** True while a new /api/simulate request is in flight. */
  loading?: boolean;
  unavailableReason?: string;
}

export default function DownloadReportButton({ budgetRupees, result, projects, loading, unavailableReason }: Props) {
  const [error, setError] = useState<string | null>(null);

  const ready = !!result && !!projects && !loading;
  // Guards against a stale result: plans must add up to the budget being reported.
  const consistent = ready && isResultConsistent({ budgetRupees, result, projects });

  const handleClick = async () => {
    if (!result || !projects) return;
    const input = { budgetRupees, result, projects };
    if (!isResultConsistent(input)) {
      setError("Results are updating. Try again in a moment.");
      return;
    }
    setError(null);
    try {
      await downloadReportPdf(reportFilename(budgetRupees), buildReport(input));
    } catch (cause) {
      setError(`Could not create the PDF: ${cause instanceof Error ? cause.message : String(cause)}`);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={!consistent}
        className="inline-flex min-h-11 items-center rounded-lg border border-[#163663]/30 bg-white px-4 text-sm font-semibold text-[#163663] transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:border-slate-300 disabled:bg-slate-100 disabled:text-slate-600"
      >
        {loading ? "Updating report…" : "Download PDF"}
      </button>
      {!loading && !consistent && unavailableReason && (
        <p className="mt-1 text-xs text-slate-600">{unavailableReason}</p>
      )}
      {error && <p role="alert" className="mt-1 text-sm text-rose-700">{error}</p>}
    </div>
  );
}