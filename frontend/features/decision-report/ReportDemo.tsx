"use client";

// Throwaway test page: proves the report follows the latest result when the budget changes.
// Delete (or ignore) after the real dashboard is connected.
import { useEffect, useRef, useState } from "react";
import DownloadReportButton from "./DownloadReportButton";
import { buildReport } from "./buildReport";
import { mockSimulate, sampleProjects } from "./sampleData";
import type { SimulationResult } from "./types";

const BUDGETS = [1000000, 700000, 0];

export default function ReportDemo() {
  // Budget and result live in ONE state object so they can never disagree.
  const [state, setState] = useState<{ budget: number; result: SimulationResult } | null>(null);
  const [budget, setBudget] = useState(1000000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  useEffect(() => {
    const id = ++latest.current; // ignore out-of-order responses
    setLoading(true);
    setError(null);
    mockSimulate(budget)
      .then((result) => id === latest.current && setState({ budget, result }))
      .catch((e) => id === latest.current && setError(e.message))
      .finally(() => id === latest.current && setLoading(false));
  }, [budget]);

  return (
    <main style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>Decision report demo (sample API)</h1>
      <label>
        Budget:{" "}
        <select value={budget} onChange={(e) => setBudget(Number(e.target.value))}>
          {BUDGETS.map((b) => (
            <option key={b} value={b}>{b === 0 ? "₹0" : `₹${b / 100000} lakh`}</option>
          ))}
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      <DownloadReportButton
        budgetRupees={state?.budget ?? budget}
        result={state?.result ?? null}
        projects={sampleProjects}
        loading={loading}
      />
      <h2>Report preview (Markdown source)</h2>
      <pre style={{ whiteSpace: "pre-wrap", background: "#f4f4f4", padding: 12 }}>
        {state ? buildReport({ budgetRupees: state.budget, result: state.result, projects: sampleProjects }) : "Loading…"}
      </pre>
    </main>
  );
}