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
}

export default function DownloadReportButton({ budgetRupees, result, projects, loading }: Props) {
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
      <button type="button" onClick={handleClick} disabled={!ready || !consistent}>
        {loading ? "Updating…" : "Download PDF"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}