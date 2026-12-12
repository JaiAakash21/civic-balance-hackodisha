import React from "react";
import { Database, ShieldAlert } from "lucide-react";
import type { DataSourceMode, SimulateResponse } from "@/types/civic";
import { formatRupees, formatRupeesCompact } from "@/lib/formatting";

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
  const { requests_plan, need_plan, needs_review, dataset_version, synthetic_data } =
    simulation;

  return (
    <section
      aria-labelledby="budget-summary-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="budget-summary-heading"
          className="text-base font-semibold text-slate-900"
        >
          Budget Summary
        </h2>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700">
            <Database className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Dataset: <code className="font-mono">{dataset_version}</code>
          </span>
          <span
            className={`rounded-full px-2.5 py-1 font-medium ${
              source === "api"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-amber-50 text-amber-800 border border-amber-200"
            }`}
          >
            {source === "api" ? "Live API" : "Sample Fixture Fallback"}
          </span>
          {synthetic_data ? (
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-medium text-indigo-800">
              Synthetic Data
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Available Budget
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatRupees(budgetRupees)}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {formatRupeesCompact(budgetRupees)}
          </p>
        </div>

        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-sky-800">
            Requests Plan
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {requests_plan.score} requests
          </p>
          <p className="mt-0.5 text-xs text-slate-700">
            Spent {formatRupees(requests_plan.spent_rupees)} · Remaining{" "}
            {formatRupees(requests_plan.remaining_rupees)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
            Need Plan
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {need_plan.score} need pts
          </p>
          <p className="mt-0.5 text-xs text-slate-700">
            Spent {formatRupees(need_plan.spent_rupees)} · Remaining{" "}
            {formatRupees(need_plan.remaining_rupees)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Needs Review
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-slate-900">
            {needs_review.length > 0 ? (
              <ShieldAlert
                className="h-5 w-5 text-amber-600"
                aria-hidden="true"
              />
            ) : null}
            {needs_review.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {needs_review.length === 0
              ? "All proposals have complete evidence"
              : "Withheld pending missing evidence"}
          </p>
        </div>
      </div>
    </section>
  );
}
