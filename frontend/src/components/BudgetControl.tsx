"use client";

import React from "react";
import { ArrowRight, IndianRupee } from "lucide-react";
import { formatRupees, formatRupeesCompact } from "@/lib/formatting";

const BUDGET_PRESETS = [
  { label: "₹0", value: 0 },
  { label: "₹7 lakh", value: 700_000 },
  { label: "₹10 lakh", value: 1_000_000 },
] as const;

interface BudgetControlProps {
  inputValue: string;
  activeBudget: number;
  validationError: string | null;
  isLoading: boolean;
  onInputChange: (nextValue: string) => void;
  onSubmitBudget: () => void;
  onSelectPreset: (budgetRupees: number) => void;
}

export function BudgetControl({
  inputValue,
  activeBudget,
  validationError,
  isLoading,
  onInputChange,
  onSubmitBudget,
  onSelectPreset,
}: BudgetControlProps) {
  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmitBudget();
  }

  return (
    <section
      aria-labelledby="budget-control-heading"
      className="border border-slate-300/80 bg-white shadow-xs"
    >
      <div className="grid gap-0 lg:grid-cols-12">
        <div className="border-b border-slate-200 p-5 sm:p-6 lg:col-span-5 lg:border-b-0 lg:border-r">
          <h2
            id="budget-control-heading"
            className="text-lg font-bold tracking-tight text-slate-950"
          >
            Municipal Flood Budget
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Active allocation ceiling:{" "}
            <strong className="tabular-nums font-bold text-slate-950">
              {formatRupees(activeBudget)}
            </strong>{" "}
            <span className="text-slate-500">
              ({formatRupeesCompact(activeBudget)})
            </span>
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-slate-500">
              Presets:
            </span>
            {BUDGET_PRESETS.map((preset) => {
              const isSelected = activeBudget === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onSelectPreset(preset.value)}
                  className={`tabular-nums rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    isSelected
                      ? "bg-slate-950 text-white"
                      : "border border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-slate-100"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleFormSubmit}
          noValidate
          className="flex flex-col justify-center p-5 sm:p-6 lg:col-span-7"
        >
          <label
            htmlFor="budget-rupees-input"
            className="text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Budget in rupees
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <div className="relative">
                <IndianRupee
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  id="budget-rupees-input"
                  name="budget_rupees"
                  type="text"
                  inputMode="numeric"
                  value={inputValue}
                  onChange={(event) => onInputChange(event.target.value)}
                  aria-invalid={validationError ? "true" : "false"}
                  aria-describedby={
                    validationError
                      ? "budget-validation-error"
                      : "budget-help-text"
                  }
                  placeholder="1000000"
                  className={`tabular-nums w-full rounded-lg border bg-slate-50/70 py-2.5 pl-10 pr-4 font-mono text-base font-semibold text-slate-950 outline-none transition ${
                    validationError
                      ? "border-rose-600 bg-rose-50/40 ring-2 ring-rose-100"
                      : "border-slate-300 focus:border-blue-700 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  }`}
                />
              </div>
              {validationError ? (
                <p
                  id="budget-validation-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-rose-700"
                >
                  {validationError}
                </p>
              ) : (
                <p
                  id="budget-help-text"
                  className="mt-1.5 text-xs text-slate-500"
                >
                  Whole rupees only (default 1000000). Both policies simulate
                  against this exact ceiling.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <span>{isLoading ? "Simulating..." : "Compare Plans"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
