"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Info,
} from "lucide-react";
import type {
  DataSourceMode,
  Project,
  SimulateResponse,
} from "@/types/civic";
import { fetchProjects, simulateBudget } from "@/lib/api/client";
import { DEFAULT_BUDGET_RUPEES } from "@/lib/api/sampleData";
import { formatRupeesCompact } from "@/lib/formatting";
import { validateBudgetInput } from "@/lib/validation";
import { BudgetControl } from "@/components/BudgetControl";
import { PlanCard } from "@/components/PlanCard";
import { EvidencePanel } from "@/components/EvidencePanel";
import { ExclusionExplanation } from "@/components/ExclusionExplanation";
import { LoadingState } from "@/components/LoadingState";
import { ErrorState } from "@/components/ErrorState";

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

export function CivicBalanceDashboard() {
  const [inputValue, setInputValue] = useState<string>(
    String(DEFAULT_BUDGET_RUPEES)
  );
  const [activeBudget, setActiveBudget] = useState<number>(
    DEFAULT_BUDGET_RUPEES
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [simulation, setSimulation] = useState<SimulateResponse | null>(null);
  const [dataSource, setDataSource] = useState<DataSourceMode>("sample");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [highlightedProjectId, setHighlightedProjectId] = useState<
    string | null
  >(null);

  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const executeSimulation = useCallback(
    async (
      budgetRupees: number,
      shouldFetchProjects: boolean,
      controller: AbortController,
      requestSeq: number
    ) => {
      try {
        const [projectsResult, simResult] = await Promise.all([
          shouldFetchProjects
            ? fetchProjects(controller.signal)
            : Promise.resolve(null),
          simulateBudget(budgetRupees, controller.signal),
        ]);

        if (
          controller.signal.aborted ||
          requestSeq !== requestSeqRef.current
        ) {
          return;
        }

        if (projectsResult) {
          setProjects(projectsResult.data.projects);
        }
        setSimulation(simResult.data);
        setDataSource(simResult.source);
        setActiveBudget(budgetRupees);
      } catch (error) {
        if (
          isAbortError(error) ||
          controller.signal.aborted ||
          requestSeq !== requestSeqRef.current
        ) {
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : "An unexpected error occurred while running the simulation.";
        setApiError(message);
      } finally {
        if (requestSeq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  const runSimulation = useCallback(
    (budgetRupees: number, shouldFetchProjects: boolean) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const requestSeq = ++requestSeqRef.current;

      setIsLoading(true);
      setApiError(null);

      void executeSimulation(
        budgetRupees,
        shouldFetchProjects || projects.length === 0,
        controller,
        requestSeq
      );
    },
    [executeSimulation, projects.length]
  );

  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestSeq = ++requestSeqRef.current;

    void executeSimulation(
      DEFAULT_BUDGET_RUPEES,
      true,
      controller,
      requestSeq
    );

    return () => {
      controller.abort();
    };
  }, [executeSimulation]);

  const projectsById = useMemo<Record<string, Project>>(() => {
    return Object.fromEntries(projects.map((project) => [project.id, project]));
  }, [projects]);

  const fundedIds = useMemo<Set<string>>(() => {
    if (!simulation) return new Set();
    return new Set([
      ...simulation.requests_plan.selected_ids,
      ...simulation.need_plan.selected_ids,
    ]);
  }, [simulation]);

  function handleInputChange(nextValue: string) {
    setInputValue(nextValue);
    if (validationError) {
      const check = validateBudgetInput(nextValue);
      if (check.valid) {
        setValidationError(null);
      }
    }
  }

  function handleSubmitBudget() {
    const result = validateBudgetInput(inputValue);
    if (!result.valid) {
      setValidationError(result.error);
      return;
    }
    setValidationError(null);
    void runSimulation(result.budgetRupees, false);
  }

  function handleSelectPreset(budgetRupees: number) {
    setInputValue(String(budgetRupees));
    setValidationError(null);
    void runSimulation(budgetRupees, false);
  }

  function handleInspectEvidence(projectId: string) {
    setHighlightedProjectId(projectId);
    const target = document.getElementById(`evidence-card-${projectId}`);
    if (target && typeof target.scrollIntoView === "function") {
      target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  const isSynthetic = simulation?.synthetic_data ?? true;

  const pctHigher =
    simulation && simulation.requests_plan.score > 0
      ? Math.round(
          ((simulation.need_plan.score - simulation.requests_plan.score) /
            simulation.requests_plan.score) *
            100
        )
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#eef2f6] text-slate-900">
      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Hero Banner */}
        <header className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-r from-white via-[#edf4fc] to-[#d6e6f7]">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#12284c] sm:text-3xl">
                CIVIC-BALANCE
              </h1>
              <p className="text-sm font-semibold text-[#1e3a5f] sm:text-base">
                Municipal Flood Budget Simulator
              </p>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Compare funding strategies. Ensure fair and evidence-based
                allocation.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    dataSource === "api" ? "bg-emerald-500" : "bg-emerald-500"
                  }`}
                  aria-hidden="true"
                />
                {dataSource === "api" ? "Live API" : "Live Demo"}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {isSynthetic ? (
            <div
              role="note"
              className="flex items-center gap-2.5 rounded-lg border border-blue-200/80 bg-blue-50/90 px-4 py-2.5 text-xs text-blue-950"
            >
              <Info
                className="h-4 w-4 shrink-0 text-blue-700"
                aria-hidden="true"
              />
              <p>
                <strong className="font-semibold">
                  Synthetic Data Disclaimer:
                </strong>{" "}
                All proposals, complaint counts, ratings, and evidence notes are
                labeled synthetic sample data for reproducible demonstration.
              </p>
            </div>
          ) : null}

          <BudgetControl
            inputValue={inputValue}
            activeBudget={activeBudget}
            validationError={validationError}
            isLoading={isLoading}
            onInputChange={handleInputChange}
            onSubmitBudget={handleSubmitBudget}
            onSelectPreset={handleSelectPreset}
          />

          {apiError ? (
            <ErrorState
              message={apiError}
              onRetry={() =>
                runSimulation(activeBudget, projects.length === 0)
              }
            />
          ) : null}

          {isLoading && !simulation ? (
            <LoadingState />
          ) : simulation ? (
            <>
              {isLoading ? (
                <LoadingState message="Updating both allocation plans..." />
              ) : null}

              <div className="grid gap-5 lg:grid-cols-2">
                <PlanCard
                  title="Requests-Based Plan"
                  subtitle="Prioritizes resident requests"
                  policyKind="requests"
                  plan={simulation.requests_plan}
                  budgetRupees={activeBudget}
                  projectsById={projectsById}
                  onInspectEvidence={handleInspectEvidence}
                />

                <PlanCard
                  title="Need-Based Plan"
                  subtitle="Prioritizes severity and investment gaps"
                  policyKind="need"
                  plan={simulation.need_plan}
                  budgetRupees={activeBudget}
                  projectsById={projectsById}
                  onInspectEvidence={handleInspectEvidence}
                />
              </div>

              <EvidencePanel
                projects={projects}
                needsReview={simulation.needs_review}
                syntheticData={simulation.synthetic_data}
                fundedIds={fundedIds}
                highlightedProjectId={highlightedProjectId}
              />

              <div className="grid gap-5 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <ExclusionExplanation
                    exclusions={simulation.need_plan.exclusions}
                    selectedIds={simulation.need_plan.selected_ids}
                    winningScore={simulation.need_plan.score}
                    budgetRupees={activeBudget}
                    policyKind="need"
                    projectsById={projectsById}
                  />
                </div>

                <aside className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-4">
                  <div className="flex items-center gap-2">
                    <BarChart3
                      className="h-4 w-4 text-[#163663]"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold text-[#12284c]">
                      Key Insights
                    </h3>
                  </div>

                  <ul className="mt-4 space-y-3.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>
                        {pctHigher !== null
                          ? `Need-based policy achieves ${pctHigher}% higher score (${simulation.need_plan.score} vs ${simulation.requests_plan.score}).`
                          : `Need score ${simulation.need_plan.score} vs Requests score ${simulation.requests_plan.score}.`}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>
                        {simulation.need_plan.selected_ids.includes("drain") ? (
                          <>
                            <strong>Ward B – Drain</strong> addresses critical
                            flood risk.
                          </>
                        ) : (
                          <>
                            Active ceiling:{" "}
                            <strong>
                              {formatRupeesCompact(activeBudget)}
                            </strong>{" "}
                            limits high-cost drainage works.
                          </>
                        )}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>
                        {simulation.needs_review.length > 0
                          ? `${simulation.needs_review.length} proposal withheld for Needs review.`
                          : `${simulation.need_plan.selected_ids.length} of ${projects.length} proposals funded within ${formatRupeesCompact(activeBudget)}.`}
                      </span>
                    </li>
                  </ul>
                </aside>
              </div>
            </>
          ) : null}
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-xs text-slate-500 sm:px-6 lg:px-8">
            <span>
              <strong className="text-slate-700">Civic Balance</strong> |
              HackOdisha 6.0
            </span>
            <span>Built for a safer, more resilient Odisha</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
