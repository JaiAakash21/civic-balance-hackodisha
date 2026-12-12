import React from "react";
import { Database, ShieldAlert } from "lucide-react";
import type { DataSourceMode, SimulateResponse } from "@/types/civic";
import { formatRupees } from "@/lib/formatting";

interface BudgetSummaryProps {
  budgetRupees: number;
  simulation: SimulateResponse;
  source: DataSourceMode;
}

export function BudgetSummary({
  budgetRupees,
  simulation,
  source,
}: BudgetSummaryProps) {
  const { requests_plan, need_plan, needs_review, dataset_version } =
    simulation;

  const reqUtil =
    budgetRupees > 0
      ? Math.min(100, Math.round((requests_plan.spent_rupees / budgetRupees) * 100))
      : 0;
  const needUtil =
    budgetRupees > 0
      ? Math.min(100, Math.round((need_plan.spent_rupees / budgetRupees) * 100))
      : 0;

  return (
    <section
      aria-labelledby="budget-summary-heading"
      className="border border-slate-300/80 bg-white shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 sm:px-6">
        <h2
          id="budget-summary-heading"
          className="text-sm font-bold uppercase tracking-wider text-slate-700"
        >
          Policy Comparison Summary
        </h2>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700">
            <Database className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <code className="font-mono">{dataset_version}</code>
          </span>
          <span
            className={`rounded-md border px-2.5 py-1 font-semibold ${
              source === "api"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {source === "api" ? "Live API" : "Sample Fixture Fallback"}
          </span>
          {needs_review.length > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-100 px-2.5 py-1 font-semibold text-amber-950">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              {needs_review.length} Needs review
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid divide-y divide-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="p-5 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Budget Ceiling
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
            {formatRupees(budgetRupees)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {needs_review.length === 0
              ? "All proposals verified for comparison"
              : `${needs_review.length} proposal withheld pending evidence`}
          </p>
        </div>

        <div className="p-5 sm:px-6">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Requests Policy
            </p>
            <span className="tabular-nums text-xs font-semibold text-slate-500">
              {reqUtil}% utilized
            </span>
          </div>
          <p className="tabular-nums mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
            {requests_plan.score}{" "}
            <span className="text-sm font-medium text-slate-600">requests</span>
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-blue-700 transition-all"
              style={{ width: `${reqUtil}%` }}
            />
          </div>
          <p className="tabular-nums mt-1.5 text-xs text-slate-600">
            Spent {formatRupees(requests_plan.spent_rupees)} · Remaining{" "}
            {formatRupees(requests_plan.remaining_rupees)}
          </p>
        </div>

        <div className="p-5 sm:px-6">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Need Policy
            </p>
            <span className="tabular-nums text-xs font-semibold text-slate-500">
              {needUtil}% utilized
            </span>
          </div>
          <p className="tabular-nums mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
            {need_plan.score}{" "}
            <span className="text-sm font-medium text-slate-600">need pts</span>
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-emerald-700 transition-all"
              style={{ width: `${needUtil}%` }}
            />
          </div>
          <p className="tabular-nums mt-1.5 text-xs text-slate-600">
            Spent {formatRupees(need_plan.spent_rupees)} · Remaining{" "}
            {formatRupees(need_plan.remaining_rupees)}
          </p>
        </div>
      </div>
    </section>
  );
}
