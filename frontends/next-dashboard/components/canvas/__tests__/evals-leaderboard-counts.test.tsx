import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mockUseToolData = vi.fn();
vi.mock("@companion-x/shared-renderer", () => ({ useToolData: (...a: unknown[]) => mockUseToolData(...a) }));

import { EvalsLeaderboardAggregate } from "../evals-leaderboard-aggregate";

const row = {
  experiment_name: "e1", runs: 1, latest_verdict: "PASS", latest_pass_rate: 1, avg_pass_rate: 1, latest_avg_score: 1,
  latest_timestamp: "2026-06-20T10:00:00Z", latest_run_id: "r1", latest_failed_cases: 0, evaluators_used: ["output"],
  agent: { model_id: "m" }, trend_direction: "flat", pass_rate_delta: 0, regression_state: "baseline",
  recent_pass_rates: [1], config_status: "saved",
};
const mount = (experiments: number, saved_configs: number) => {
  mockUseToolData.mockReturnValue({
    data: { overview: { experiments, saved_configs }, experiments: [row] }, loading: false, error: null,
  });
  return render(<EvalsLeaderboardAggregate />);
};

describe("Evals counts line", () => {
  it("says 1 experiment and 1 config in the singular", () => {
    const { container } = mount(1, 1);
    expect(container.textContent).toContain("1 experiment · 1 config");
    expect(container.textContent).not.toContain("1 experiments");
  });

  it("keeps the plural for other counts", () => {
    const { container } = mount(2, 0);
    expect(container.textContent).toContain("2 experiments · 0 configs");
    expect(screen.queryByText(/2 experiment ·/)).toBeNull();
  });
});
