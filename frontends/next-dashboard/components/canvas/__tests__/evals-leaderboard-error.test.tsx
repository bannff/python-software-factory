import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mockUseToolData = vi.fn();
vi.mock("@companion-x/shared-renderer", () => ({ useToolData: (...a: unknown[]) => mockUseToolData(...a) }));

import { EvalsLeaderboardAggregate } from "../evals-leaderboard-aggregate";

describe("Evals list when the read fails", () => {
  it("says Evals are unavailable and hides a raw code", () => {
    mockUseToolData.mockReturnValue({ data: null, loading: false, error: "tool_execution_failed", refetch: vi.fn() });
    render(<EvalsLeaderboardAggregate onRunSelect={vi.fn()} />);
    expect(screen.getByText(/Evals are unavailable right now/)).toBeTruthy();
    expect(screen.queryByText(/tool_execution_failed/)).toBeNull();
  });

  it("keeps a readable server message as the hint", () => {
    mockUseToolData.mockReturnValue({ data: null, loading: false, error: "eval store offline", refetch: vi.fn() });
    render(<EvalsLeaderboardAggregate onRunSelect={vi.fn()} />);
    expect(screen.getByText(/eval store offline/)).toBeTruthy();
  });
});

describe("Evals row model label", () => {
  it("shows the model without a 'brick:' prefix", () => {
    mockUseToolData.mockReturnValue({ data: { overview: { experiments: 1, saved_configs: 0 }, experiments: [{
      experiment_name: "check", runs: 1, latest_verdict: "PASS", latest_pass_rate: 1, avg_pass_rate: 1, latest_avg_score: 1,
      latest_timestamp: "2026-11-07T10:00:00Z", latest_run_id: "run-1", latest_failed_cases: 0, evaluators_used: [],
      agent: { model_id: "ollama:gemma4:12b" }, trend_direction: "flat", pass_rate_delta: null, regression_state: "baseline", recent_pass_rates: [1],
    }] }, loading: false, error: null, refetch: vi.fn() });
    render(<EvalsLeaderboardAggregate onRunSelect={vi.fn()} />);
    expect(screen.queryByText(/brick:/)).toBeNull();
    expect(screen.getByText("ollama:gemma4:12b")).toBeTruthy();
  });
});
