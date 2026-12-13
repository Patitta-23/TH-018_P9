import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import App from "./App";

describe("Sprint 2 & 3 UI Tests (F-08 Skip, F-09 Category, BR-05 Reset, F-10 Analytics)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders Skip, Daily Reset, and Analytics summary on Operator Dashboard", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/auth/me") {
        return {
          ok: true,
          json: async () => ({ id: 3, email: "operator1@test.com", role: "OPERATOR" }),
        } as Response;
      }
      if (url === "/api/counters/my-counter") {
        return {
          ok: true,
          json: async () => ({
            counter: { id: 1, name: "Counter A", status: "OPEN", currentServing: 2, waitingCount: 1, category: "GENERAL" },
          }),
        } as Response;
      }
      if (url === "/api/counters/1/analytics") {
        return {
          ok: true,
          json: async () => ({
            analytics: { counterId: 1, servedCount: 4, skippedCount: 1, cancelledCount: 0, waitingCount: 1, avgWaitMinutes: 2.5 },
          }),
        } as Response;
      }
      if (url === "/api/counters/1/skip") {
        return {
          ok: true,
          json: async () => ({ ticket: { id: 10, queueNumber: 2, status: "SKIPPED", counterId: 1 } }),
        } as Response;
      }
      return { ok: false, status: 404, json: async () => ({}) } as Response;
    });

    render(<App />);

    expect(await screen.findByTestId("skip-btn")).toBeInTheDocument();
    expect(screen.getByTestId("daily-reset-btn")).toBeInTheDocument();
    expect(await screen.findByTestId("operator-analytics")).toHaveTextContent("4");

    fireEvent.click(screen.getByTestId("skip-btn"));
    await waitFor(() => {
      expect(screen.getByText(/SKIPPED/i)).toBeInTheDocument();
    });
  });

  it("renders category filter and Join Best Counter button on Customer Dashboard", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/auth/me") {
        return {
          ok: true,
          json: async () => ({ id: 1, email: "customer1@test.com", role: "CUSTOMER" }),
        } as Response;
      }
      if (url.startsWith("/api/board")) {
        return {
          ok: true,
          json: async () => ({
            counters: [{ id: 1, name: "Counter A", status: "OPEN", currentServing: 0, category: "BILLING" }],
          }),
        } as Response;
      }
      if (url === "/api/queues/my-ticket") {
        return { ok: true, json: async () => ({ tickets: [] }) } as Response;
      }
      return { ok: false, status: 404, json: async () => ({}) } as Response;
    });

    render(<App />);

    expect(await screen.findByTestId("category-select")).toBeInTheDocument();
    expect(screen.getByTestId("join-category-btn")).toBeInTheDocument();
  });

  it("clears hasInService on Daily Reset and decrements waitingCount on Call Next", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/auth/me") {
        return {
          ok: true,
          json: async () => ({ id: 3, email: "operator1@test.com", role: "OPERATOR" }),
        } as Response;
      }
      if (url === "/api/counters/my-counter") {
        return {
          ok: true,
          json: async () => ({
            counter: {
              id: 1,
              name: "Counter A",
              status: "OPEN",
              currentServing: 1,
              waitingCount: 2,
              hasInService: false,
              category: "GENERAL",
            },
          }),
        } as Response;
      }
      if (url === "/api/counters/1/analytics") {
        return {
          ok: true,
          json: async () => ({
            analytics: { counterId: 1, servedCount: 0, skippedCount: 0, cancelledCount: 0, waitingCount: 2, avgWaitMinutes: 0 },
          }),
        } as Response;
      }
      if (url === "/api/counters/1/next") {
        return {
          ok: true,
          json: async () => ({ ticket: { id: 11, queueNumber: 2, status: "IN_SERVICE", counterId: 1 } }),
        } as Response;
      }
      if (url === "/api/counters/1/reset-daily") {
        return {
          ok: true,
          json: async () => ({
            counter: { id: 1, currentServing: 0, serviceDate: "2026-12-13T00:00:00.000Z" },
            archivedTicketsCount: 2,
          }),
        } as Response;
      }
      return { ok: false, status: 404, json: async () => ({}) } as Response;
    });

    render(<App />);

    expect(await screen.findByTestId("waiting-count")).toHaveTextContent("2");
    expect(screen.getByTestId("close-counter-btn")).toBeEnabled();

    fireEvent.click(screen.getByTestId("call-next-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("close-counter-btn")).toBeDisabled();
      expect(screen.getByTestId("waiting-count")).toHaveTextContent("1");
    });

    fireEvent.click(screen.getByTestId("daily-reset-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("waiting-count")).toHaveTextContent("0");
      expect(screen.getByTestId("close-counter-btn")).toBeEnabled();
    });
  });
});
