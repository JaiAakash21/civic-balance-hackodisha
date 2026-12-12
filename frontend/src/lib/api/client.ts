import type {
  DataSourceMode,
  ProjectsResponse,
  SimulateRequest,
  SimulateResponse,
} from "@/types/civic";
import {
  getSampleSimulation,
  SAMPLE_PROJECTS_RESPONSE,
} from "@/lib/api/sampleData";

export interface ApiResult<T> {
  data: T;
  source: DataSourceMode;
}

export class ApiClientError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
}

function isSampleFallbackEnabled(): boolean {
  return process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_DISABLE_SAMPLE_FALLBACK !== "true";
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown; message?: unknown };
    if (typeof body.detail === "string" && body.detail.trim()) {
      return body.detail;
    }
    if (typeof body.message === "string" && body.message.trim()) {
      return body.message;
    }
  } catch {
    // Ignore non-JSON error bodies
  }
  return `Request failed with status ${response.status}.`;
}

export async function fetchProjects(
  signal?: AbortSignal
): Promise<ApiResult<ProjectsResponse>> {
  const url = `${getApiBaseUrl()}/api/projects`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
    });

    if (response.ok) {
      const data = (await response.json()) as ProjectsResponse;
      return {
        data: {
          ...data,
          projects: data.projects.map((project) => ({
            ...project,
            ratings: project.ratings ?? {
              severity: null,
              households_affected: null,
              prior_investment_gap: null,
            },
          })),
        },
        source: "api",
      };
    }

    // Fall back to sample dataset only when the API route is not mounted yet (404)
    if (response.status === 404 && isSampleFallbackEnabled()) {
      return { data: SAMPLE_PROJECTS_RESPONSE, source: "sample" };
    }

    throw new ApiClientError(await parseErrorDetail(response), response.status);
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (isSampleFallbackEnabled()) {
      return { data: SAMPLE_PROJECTS_RESPONSE, source: "sample" };
    }
    throw new ApiClientError("Unable to reach the CIVIC-BALANCE projects API.");
  }
}

export async function simulateBudget(
  budgetRupees: number,
  signal?: AbortSignal
): Promise<ApiResult<SimulateResponse>> {
  const url = `${getApiBaseUrl()}/api/simulate`;
  const payload: SimulateRequest = { budget_rupees: budgetRupees };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal,
    });

    if (response.ok) {
      const data = (await response.json()) as SimulateResponse;
      return { data, source: "api" };
    }

    if (response.status === 404 && isSampleFallbackEnabled()) {
      const sample = getSampleSimulation(budgetRupees);
      if (sample) {
        return { data: sample, source: "sample" };
      }
      throw new ApiClientError(
        "Backend API is not connected yet. Sample mode supports ₹0, ₹7,00,000, and ₹10,00,000.",
        404
      );
    }

    throw new ApiClientError(await parseErrorDetail(response), response.status);
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (isSampleFallbackEnabled()) {
      const sample = getSampleSimulation(budgetRupees);
      if (sample) {
        return { data: sample, source: "sample" };
      }
      throw new ApiClientError(
        "Backend API is offline. Sample mode supports ₹0, ₹7,00,000, and ₹10,00,000."
      );
    }
    throw new ApiClientError("Unable to reach the CIVIC-BALANCE simulation API.");
  }
}
