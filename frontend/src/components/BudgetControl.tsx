"use client";

import React from "react";
import { IndianRupee, Play } from "lucide-react";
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
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2
            id="budget-control-heading"
            className="text-base font-semibold text-slate-900"
          >
            Municipal Flood Budget
          </h2>
          <p className="text-sm text-slate-600">
            Enter a whole-rupee budget to compare both allocation policies on the
            same proposal set. Active budget:{" "}
            <span className="font-semibold text-slate-900">
              {formatRupees(activeBudget)}
            </span>{" "}
            ({formatRupeesCompact(activeBudget)}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Demo presets:
          </span>
          {BUDGET_PRESETS.map((preset) => {
            const isSelected = activeBudget === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => onSelectPreset(preset.value)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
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
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start"
      >
        <div className="flex-1">
          <label htmlFor="budget-rupees-input" className="sr-only">
            Budget in rupees
          </label>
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
                validationError ? "budget-validation-error" : "budget-help-text"
              }
              placeholder="1000000"
              className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 font-mono text-sm text-slate-900 outline-none transition ${
                validationError
                  ? "border-rose-500 ring-2 ring-rose-100"
                  : "border-slate-300 focus:border-slate-900 focus:ring-2 focus:ring-slate-200"
              }`}
            />
          </div>
          {validationError ? (
            <p
              id="budget-validation-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-rose-600"
            >
              {validationError}
            </p>
          ) : (
            <p id="budget-help-text" className="mt-1.5 text-xs text-slate-500">
              Whole rupees only (default: 1000000 for ₹10,00,000). Negative and
              decimal values are rejected.
            </p>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {isLoading ? "Simulating..." : "Compare Plans"}
        </button>
      </form>
    </section>
  );
}
