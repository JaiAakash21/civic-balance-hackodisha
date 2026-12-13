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
      id="budget"
      aria-labelledby="budget-control-heading"
      className="rounded-xl border border-slate-200/90 bg-white shadow-sm"
    >
      <div className="grid items-center gap-4 p-5 sm:px-6 lg:grid-cols-12">
        <div className="border-b border-slate-200 pb-4 lg:col-span-5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
          <p
            id="budget-control-heading"
            className="text-xs font-semibold text-slate-600"
          >
            Available Municipal Budget
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
            <span className="tabular-nums text-3xl font-extrabold tracking-tight text-[#12284c]">
              {formatRupees(activeBudget)}
            </span>
            <span className="text-xs font-medium text-slate-500">
              ({formatRupeesCompact(activeBudget)})
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {BUDGET_PRESETS.map((preset) => {
              const isSelected = activeBudget === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectPreset(preset.value)}
                  className={`min-h-11 tabular-nums rounded-lg px-3.5 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163663] ${
                    isSelected
                      ? "bg-[#163663] text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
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
          className="lg:col-span-7 lg:pl-2"
        >
          <label
            htmlFor="budget-rupees-input"
            className="block text-xs font-semibold text-slate-600"
          >
            Custom budget
          </label>
          <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-start">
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
                  aria-label="Budget in rupees"
                  value={inputValue}
                  onChange={(event) => onInputChange(event.target.value)}
                  aria-invalid={validationError ? "true" : "false"}
                  aria-describedby={
                    validationError
                      ? "budget-validation-error"
                      : "budget-help-text"
                  }
                  placeholder="1000000"
                  className={`tabular-nums w-full rounded-lg border bg-white py-2.5 pl-9 pr-4 font-mono text-base font-semibold text-slate-900 outline-none transition ${
                    validationError
                      ? "border-rose-500 bg-rose-50/40 ring-2 ring-rose-100"
                      : "border-slate-300 focus:border-[#163663] focus:ring-2 focus:ring-blue-100"
                  }`}
                />
              </div>
              {validationError ? (
                <p
                  id="budget-validation-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-rose-600"
                >
                  {validationError}
                </p>
              ) : (
                <p id="budget-help-text" className="mt-1 text-[11px] text-slate-500">
                  Enter or paste a whole-rupee amount, such as 10,00,000.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#163663] px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#10294c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163663]"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{isLoading ? "Simulating..." : "Run Simulation"}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
