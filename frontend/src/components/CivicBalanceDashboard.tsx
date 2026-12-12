"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Info, Scale } from "lucide-react";
import type {
  DataSourceMode,
  Project,
  SimulateResponse,
} from "@/types/civic";
import { fetchProjects, simulateBudget } from "@/lib/api/client";
import { DEFAULT_BUDGET_RUPEES } from "@/lib/api/sampleData";
import { validateBudgetInput } from "@/lib/validation";
import { BudgetControl } from "@/components/BudgetControl";
import { BudgetSummary } from "@/components/BudgetSummary";
import { PlanCard } from "@/components/PlanCard";
import { EvidencePanel } from "@/components/EvidencePanel";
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

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-950">
      <header className="border-b border-slate-800 bg-[#0b1220] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-700 text-white">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-white">
                  CIVIC-BALANCE
                </h1>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-200">
                  Municipal Flood Budget Simulator
                </span>
              </div>
              <p className="text-xs text-slate-300 sm:text-sm">
                Compare complaint-driven and evidence-weighted ward allocations
                side by side.
              </p>
            </div>
          </div>

          <div className="text-xs font-medium text-slate-400">
            HackOdisha 6.0 · GoodFellas
          </div>
        </div>
      </header>

      {isSynthetic ? (
        <div
          role="note"
          className="border-b border-blue-200 bg-blue-50/90 text-blue-950"
        >
          <div className="mx-auto flex max-w-7xl items-start gap-2.5 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold">
                Synthetic Data Disclaimer:
              </strong>{" "}
              Proposals, complaint counts, severity ratings, and evidence notes
              are labeled synthetic sample data for reproducible demonstration —
              not live municipal records.
            </p>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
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
            onRetry={() => runSimulation(activeBudget, projects.length === 0)}
          />
        ) : null}

        {isLoading && !simulation ? (
          <LoadingState />
        ) : simulation ? (
          <>
            {isLoading ? (
              <LoadingState message="Updating both allocation plans..." />
            ) : null}

            <BudgetSummary
              budgetRupees={activeBudget}
              simulation={simulation}
              source={dataSource}
            />

            <div className="grid gap-6 lg:grid-cols-2">
              <PlanCard
                title="Requests-Based Allocation Plan"
                subtitle="Maximizes total resident request volume within the available budget."
                policyKind="requests"
                plan={simulation.requests_plan}
                budgetRupees={activeBudget}
                projectsById={projectsById}
                onInspectEvidence={handleInspectEvidence}
              />

              <PlanCard
                title="Need-Based Allocation Plan"
                subtitle="Maximizes total evidence-weighted need score within the available budget."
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
              highlightedProjectId={highlightedProjectId}
            />
          </>
        ) : null}
      </main>
    </div>
  );
}
