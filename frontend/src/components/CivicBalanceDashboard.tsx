"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Info } from "lucide-react";
import type {
  DataSourceMode,
  Project,
  SimulateResponse,
} from "@/types/civic";
import { fetchProjects, simulateBudget } from "@/lib/api/client";
import { DEFAULT_BUDGET_RUPEES, SAMPLE_PROJECTS_RESPONSE } from "@/lib/api/sampleData";
import { formatRupeesCompact } from "@/lib/formatting";
import { validateBudgetInput } from "@/lib/validation";
import { BudgetControl } from "@/components/BudgetControl";
import { PlanCard } from "@/components/PlanCard";
import { EvidencePanel } from "@/components/EvidencePanel";
import { ExclusionExplanation } from "@/components/ExclusionExplanation";
import { LoadingState } from "@/components/LoadingState";
import { ErrorState } from "@/components/ErrorState";
import DownloadReportButton from "../../features/decision-report/DownloadReportButton";

function matchesProjects(projects: Project[], result: SimulateResponse) {
  const ids = new Set(projects.map((project) => project.id));
  const review = result.needs_review.map((item) => item.project_id);
  return ids.size === projects.length && [result.requests_plan, result.need_plan].every((plan) => {
    const accounted = [...review, ...plan.selected_ids, ...plan.exclusions.map((item) => item.project_id)];
    return accounted.length === ids.size &&
      new Set(accounted).size === ids.size &&
      accounted.every((id) => ids.has(id)) &&
      plan.exclusions.every((item) => !item.alternative ||
        item.alternative.selected_ids.every((id) => ids.has(id)));
  });
}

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
  const [apiError, setApiError] = useState<{
    message: string;
    budgetRupees: number;
  } | null>(null);
  const [highlightedProjectId, setHighlightedProjectId] = useState<
    string | null
  >(null);

  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const executeSimulation = useCallback(
    async (
      budgetRupees: number,
      controller: AbortController,
      requestSeq: number
    ) => {
      try {
        const [projectsResult, simResult] = await Promise.all([
          fetchProjects(controller.signal),
          simulateBudget(budgetRupees, controller.signal),
        ]);

        if (
          controller.signal.aborted ||
          requestSeq !== requestSeqRef.current
        ) {
          return;
        }

        const dataset = simResult.source === "sample"
          ? SAMPLE_PROJECTS_RESPONSE
          : projectsResult.data;
        if (
          (simResult.source === "api" && projectsResult.source !== "api") ||
          dataset.dataset_version !== simResult.data.dataset_version ||
          dataset.synthetic_data !== simResult.data.synthetic_data ||
          !matchesProjects(dataset.projects, simResult.data)
        ) {
          throw new Error("The simulation could not load matching project data. Please retry.");
        }

        setProjects(dataset.projects);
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
        setApiError({ message, budgetRupees });
      } finally {
        if (requestSeq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  const runSimulation = useCallback(
    (budgetRupees: number) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const requestSeq = ++requestSeqRef.current;

      setIsLoading(true);
      setApiError(null);

      void executeSimulation(budgetRupees, controller, requestSeq);
    },
    [executeSimulation]
  );

  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestSeq = ++requestSeqRef.current;

    void executeSimulation(
      DEFAULT_BUDGET_RUPEES,
      controller,
      requestSeq
    );

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [executeSimulation]);

  const projectsById = useMemo<Record<string, Project>>(() => {
    return Object.fromEntries(projects.map((project) => [project.id, project]));
  }, [projects]);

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
    runSimulation(result.budgetRupees);
  }

  function handleSelectPreset(budgetRupees: number) {
    setInputValue(String(budgetRupees));
    setValidationError(null);
    runSimulation(budgetRupees);
  }

  function handleInspectEvidence(projectId: string) {
    setHighlightedProjectId(projectId);
    const target = document.getElementById(`evidence-card-${projectId}`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: "nearest" });
  }

  const isSynthetic = simulation?.synthetic_data ?? true;

  const parsedBudget = validateBudgetInput(inputValue);
  const reportIsCurrent =
    parsedBudget.valid && parsedBudget.budgetRupees === activeBudget && !apiError;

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
              <p className="mt-1 text-sm text-slate-600">
                Compare what gets funded when resident requests and documented need guide the same budget.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    dataSource === "api" ? "bg-emerald-500" : "bg-amber-500"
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
              message={apiError.message}
              onRetry={() => runSimulation(apiError.budgetRupees)}
            />
          ) : null}

          {isLoading && !simulation ? (
            <LoadingState />
          ) : simulation ? (
            <>
              {isLoading ? (
                <LoadingState message="Updating both allocation plans..." />
              ) : null}

              <section id="comparison" aria-labelledby="comparison-heading" className="scroll-mt-4">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 id="comparison-heading" className="text-2xl font-extrabold tracking-tight text-[#12284c]">
                      Compare funding plans
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Budget {formatRupeesCompact(activeBudget)}
                    </p>
                  </div>
                  <DownloadReportButton
                    budgetRupees={activeBudget}
                    result={reportIsCurrent ? simulation : null}
                    projects={{
                      dataset_version: simulation.dataset_version,
                      synthetic_data: simulation.synthetic_data,
                      projects,
                    }}
                    loading={isLoading}
                    unavailableReason={apiError ? "Retry the simulation to download an updated report." : "Run the edited budget to download its report."}
                  />
                </div>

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
                <nav aria-label="Explore the results" className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold text-[#163663]">
                  <a className="rounded underline underline-offset-4 focus-visible:outline-2" href="#trade-offs">See funding trade-offs</a>
                  <a className="rounded underline underline-offset-4 focus-visible:outline-2" href="#proposal-evidence-panel">See project evidence</a>
                </nav>
              </section>

              <section id="trade-offs" aria-labelledby="trade-offs-heading" className="scroll-mt-4">
                <h2 id="trade-offs-heading" className="mb-3 text-lg font-bold tracking-tight text-[#12284c]">
                  Funding trade-offs
                </h2>
                <div className="grid min-w-0 gap-4 lg:grid-cols-2">
                  <ExclusionExplanation
                    exclusions={simulation.need_plan.exclusions}
                    selectedIds={simulation.need_plan.selected_ids}
                    winningScore={simulation.need_plan.score}
                    budgetRupees={activeBudget}
                    policyKind="need"
                    projectsById={projectsById}
                  />
                  {simulation.requests_plan.exclusions.length > 0 && (
                    <ExclusionExplanation
                      exclusions={simulation.requests_plan.exclusions}
                      selectedIds={simulation.requests_plan.selected_ids}
                      winningScore={simulation.requests_plan.score}
                      budgetRupees={activeBudget}
                      policyKind="requests"
                      projectsById={projectsById}
                    />
                  )}
                </div>
              </section>

              <EvidencePanel
                projects={projects}
                needsReview={simulation.needs_review}
                syntheticData={simulation.synthetic_data}
                requestsIds={simulation.requests_plan.selected_ids}
                needIds={simulation.need_plan.selected_ids}
                clearHighlight={() => setHighlightedProjectId(null)}
                highlightedProjectId={highlightedProjectId}
              />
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
