import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { CivicBalanceDashboard } from "@/components/CivicBalanceDashboard";
import {
  SAMPLE_PROJECTS_RESPONSE,
  getSampleSimulation,
} from "@/lib/api/sampleData";
import type { ProjectsResponse, SimulateResponse } from "@/types/civic";

function createJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("CivicBalanceDashboard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders default ₹10 lakh simulation with 105 vs 144 scores and 56-point trade-off", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/projects")) {
        return createJsonResponse(SAMPLE_PROJECTS_RESPONSE);
      }
      if (url.endsWith("/api/simulate")) {
        const body = JSON.parse(String(init?.body)) as { budget_rupees: number };
        return createJsonResponse(getSampleSimulation(body.budget_rupees));
      }
      return createJsonResponse({ detail: "Not found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<CivicBalanceDashboard />);

    const requestsPlan = await screen.findByRole("region", {
      name: "Requests-Based Plan",
    });
    const needPlan = await screen.findByRole("region", {
      name: "Need-Based Plan",
    });

    expect(within(requestsPlan).getByText("105")).toBeInTheDocument();
    expect(within(requestsPlan).getByText(/Ward A – Park/i)).toBeInTheDocument();
    expect(within(requestsPlan).getByText(/Ward C – Lighting/i)).toBeInTheDocument();

    expect(within(needPlan).getByText("144")).toBeInTheDocument();
    expect(within(needPlan).getByText(/Ward B – Drain/i)).toBeInTheDocument();
    expect(within(needPlan).getByText(/Ward C – Lighting/i)).toBeInTheDocument();

    // 56-point trade-off and 88 alternative score in Exclusion explanation
    const exclusionSection = screen.getByRole("region", {
      name: "Exclusion explanation",
    });
    expect(
      within(exclusionSection).getByText(/56 points/i)
    ).toBeInTheDocument();
    expect(within(exclusionSection).getByText(/88 need pts/i)).toBeInTheDocument();

    expect(within(requestsPlan).getByText("Resident requests")).toBeInTheDocument();
    expect(within(needPlan).getByText("Need points")).toBeInTheDocument();
    expect(within(needPlan).getByRole("meter")).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText("Requests only")).toBeInTheDocument();
    expect(screen.getByText("Need only")).toBeInTheDocument();
    expect(screen.getByText("Both plans")).toBeInTheDocument();
    fireEvent.click(within(requestsPlan).getByRole("button", { name: /Park/i }));
    const evidence = screen.getByRole("article", { name: /Park/i });
    expect(evidence).toHaveFocus();
    expect(within(evidence).getByText("Households affected")).toBeInTheDocument();
    expect(within(evidence).getByText("Past investment gap")).toBeInTheDocument();
    const park = screen.getByRole("button", { name: "Hide Details" });
    fireEvent.click(park);
    expect(park).toHaveAttribute("aria-expanded", "false");

    // Synthetic data disclaimer
    expect(screen.getByText(/Synthetic Data Disclaimer/i)).toBeInTheDocument();
  });

  it("updates both plans for ₹7 lakh and ₹0 presets", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/api/projects")) {
        return createJsonResponse(SAMPLE_PROJECTS_RESPONSE);
      }
      if (url.endsWith("/api/simulate")) {
        const body = JSON.parse(String(init?.body)) as { budget_rupees: number };
        return createJsonResponse(getSampleSimulation(body.budget_rupees));
      }
      return createJsonResponse({ detail: "Not found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<CivicBalanceDashboard />);

    await screen.findAllByText("144");

    // Switch to ₹7 lakh
    fireEvent.click(screen.getByRole("button", { name: "₹7 lakh" }));

    const requestsPlan = await screen.findByRole("region", {
      name: "Requests-Based Plan",
    });
    const needPlan = await screen.findByRole("region", {
      name: "Need-Based Plan",
    });

    await waitFor(() => {
      expect(within(requestsPlan).getByText("80")).toBeInTheDocument();
      expect(within(needPlan).getByText("94")).toBeInTheDocument();
    });

    expect(within(requestsPlan).getByText(/Ward A – Park/i)).toBeInTheDocument();
    expect(within(needPlan).getByText(/Ward B – Drain/i)).toBeInTheDocument();

    const selectedBudget = screen.getByRole("button", { name: "₹7 lakh" });
    expect(selectedBudget).toHaveAttribute("aria-pressed", "true");
    const explanation = screen.getByRole("region", { name: "Exclusion explanation" });
    const projectSelect = within(explanation).getByRole("combobox", { name: /Excluded project/i });
    fireEvent.change(projectSelect, { target: { value: "park" } });
    expect(within(explanation).getByRole("heading", { name: /park was excluded|was.*park excluded/i })).toBeInTheDocument();
    expect(within(explanation).getByText("56 points")).toBeInTheDocument();

    // Switch to ₹0
    fireEvent.click(screen.getByRole("button", { name: "₹0" }));

    await waitFor(() => {
      expect(
        within(requestsPlan).getByText(/No projects funded/i)
      ).toBeInTheDocument();
      expect(
        within(needPlan).getByText(/No projects funded/i)
      ).toBeInTheDocument();
    });
  });

  it("validates negative and non-integer budgets before calling the API", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/projects")) {
        return createJsonResponse(SAMPLE_PROJECTS_RESPONSE);
      }
      return createJsonResponse(getSampleSimulation(1_000_000));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<CivicBalanceDashboard />);
    await screen.findAllByText("144");

    const callsBeforeValidation = fetchMock.mock.calls.length;
    const input = screen.getByLabelText("Budget in rupees");
    const submitButton = screen.getByRole("button", { name: /Run Simulation/i });

    fireEvent.change(input, { target: { value: "-100" } });
    fireEvent.click(submitButton);
    expect(screen.getByText(/Budget cannot be negative/i)).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "1000.5" } });
    fireEvent.click(submitButton);
    expect(
      screen.getByText(/Budget must be a whole integer in rupees/i)
    ).toBeInTheDocument();

    expect(fetchMock.mock.calls.length).toBe(callsBeforeValidation);
  });

  it("displays Needs review and missing evidence details", async () => {
    const projectsWithMissing: ProjectsResponse = {
      ...SAMPLE_PROJECTS_RESPONSE,
      projects: [
        ...SAMPLE_PROJECTS_RESPONSE.projects,
        {
          id: "culvert",
          ward: "Ward D",
          title: "Culvert",
          cost_rupees: 200_000,
          request_count: 15,
          ratings: {
            severity: null,
            households_affected: 3,
            prior_investment_gap: 2,
          },
          evidence_notes: null,
        },
      ],
    };

    const simWithReview: SimulateResponse = {
      ...(getSampleSimulation(1_000_000) as SimulateResponse),
      needs_review: [
        {
          project_id: "culvert",
          status: "Needs review",
          missing_fields: ["ratings.severity", "evidence_notes"],
        },
      ],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).endsWith("/api/projects")) {
          return createJsonResponse(projectsWithMissing);
        }
        return createJsonResponse(simWithReview);
      })
    );

    render(<CivicBalanceDashboard />);

    expect(
      await screen.findByText(/1 proposal withheld from allocation/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/ratings\.severity, evidence_notes/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Missing evidence notes — marked Needs review/i)
    ).toBeInTheDocument();
  });

  it("shows ErrorState on API failure and recovers on retry", async () => {
    let shouldFail = true;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (shouldFail) {
          return createJsonResponse({ detail: "Backend error 500" }, 500);
        }
        if (String(input).endsWith("/api/projects")) {
          return createJsonResponse(SAMPLE_PROJECTS_RESPONSE);
        }
        return createJsonResponse(getSampleSimulation(1_000_000));
      })
    );

    render(<CivicBalanceDashboard />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Backend error 500"
    );

    shouldFail = false;
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));

    expect((await screen.findAllByText("144")).length).toBeGreaterThan(0);
  });

  it("retries the failed budget rather than the last successful budget", async () => {
    const budgets: number[] = [];
    let failNext = true;
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith("/api/projects")) {
        return createJsonResponse(SAMPLE_PROJECTS_RESPONSE);
      }
      const { budget_rupees } = JSON.parse(String(init?.body)) as { budget_rupees: number };
      budgets.push(budget_rupees);
      if (budget_rupees === 700_000 && failNext) {
        failNext = false;
        return createJsonResponse({ detail: "Temporary failure" }, 500);
      }
      return createJsonResponse(getSampleSimulation(budget_rupees));
    }));

    render(<CivicBalanceDashboard />);
    await screen.findAllByText("144");
    fireEvent.click(screen.getByRole("button", { name: "\u20b97 lakh" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Temporary failure");
    expect(screen.getByRole("button", { name: "Download PDF" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));

    await waitFor(() => expect(budgets).toEqual([1_000_000, 700_000, 700_000]));
    expect(await screen.findByText("94")).toBeInTheDocument();
  });

  it("rejects a missing project even when the version matches", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) =>
      createJsonResponse(String(input).endsWith("/api/projects")
        ? { ...SAMPLE_PROJECTS_RESPONSE, projects: SAMPLE_PROJECTS_RESPONSE.projects.slice(1) }
        : getSampleSimulation(1_000_000))));
    render(<CivicBalanceDashboard />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/matching project data/i);
  });

  it("uses sample projects when the simulation falls back to sample mode", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).endsWith("/api/projects")) {
        return createJsonResponse({
          ...SAMPLE_PROJECTS_RESPONSE,
          dataset_version: "live-data",
          projects: SAMPLE_PROJECTS_RESPONSE.projects.map((project) => ({
            ...project,
            id: `live-${project.id}`,
          })),
        });
      }
      return createJsonResponse({}, 404);
    }));

    render(<CivicBalanceDashboard />);
    const requests = await screen.findByRole("region", { name: "Requests-Based Plan" });
    expect(screen.getByText("Live Demo")).toBeInTheDocument();
    expect(within(requests).getByText(/Ward A.*Park/i)).toBeInTheDocument();
  });

  it.each([404, 200])("rejects live plans with unavailable or mismatched projects (%s)", async (status) => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).endsWith("/api/projects")) {
        return createJsonResponse(status === 200 ? SAMPLE_PROJECTS_RESPONSE : {}, status);
      }
      return createJsonResponse({
        ...getSampleSimulation(1_000_000),
        dataset_version: "different-live-version",
      });
    }));

    render(<CivicBalanceDashboard />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/matching project data/i);
    expect(screen.queryByRole("region", { name: "Need-Based Plan" })).not.toBeInTheDocument();
  });

  it("ignores stale API responses when a newer budget request completes first", async () => {
    let resolveSlowRequest: ((value: Response) => void) | undefined;
    const slowPromise = new Promise<Response>((resolve) => {
      resolveSlowRequest = resolve;
    });

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/api/projects")) {
          return Promise.resolve(createJsonResponse(SAMPLE_PROJECTS_RESPONSE));
        }

        const body = JSON.parse(String(init?.body)) as { budget_rupees: number };
        if (body.budget_rupees === 700_000) {
          return slowPromise;
        }
        return Promise.resolve(
          createJsonResponse(getSampleSimulation(body.budget_rupees))
        );
      })
    );

    render(<CivicBalanceDashboard />);
    await screen.findAllByText("144");

    // Trigger slow ₹7 lakh request
    fireEvent.click(screen.getByRole("button", { name: "₹7 lakh" }));
    // Immediately trigger fast ₹0 request before ₹7 lakh resolves
    fireEvent.click(screen.getByRole("button", { name: "₹0" }));

    const needPlan = screen.getByRole("region", {
      name: "Need-Based Plan",
    });

    await waitFor(() => {
      expect(
        within(needPlan).getByText(/No projects funded/i)
      ).toBeInTheDocument();
    });

    // Now resolve the stale ₹7 lakh response and verify UI does NOT revert to 94
    resolveSlowRequest?.(createJsonResponse(getSampleSimulation(700_000)));
    await new Promise((r) => setTimeout(r, 20));

    expect(within(needPlan).queryByText("94")).not.toBeInTheDocument();
    expect(
      within(needPlan).getByText(/No projects funded/i)
    ).toBeInTheDocument();
  });
});
