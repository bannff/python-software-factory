---
name: evals-runner
description: Drive the Evals page - suites and cases, experiments, simulations, run results, regressions and failure clusters.
---
# Evals page

## Read
- `evals_get_dashboard_summary()` — page header numbers
- `evals_list_suites()`, `evals_get_suite(suite_id="...")`
- `evals_list_run_results()` — persisted runs, newest first
- `evals_get_run_result(run_id="...")` — full artifact
- `evals_get_run_regression(run_id="...")` — change vs the previous run
- `evals_get_failure_clusters(run_id="...")` — recurring failures
- `evals_list_evaluators()` — evaluator names for `evaluator_names`

## Suites and cases
```
evals_create_suite(suite_id="...", name="...")
evals_add_case(suite_id="...", case_id="...", name="...", input_data={"prompt": "..."})
```
`evals_seed_defaults()` adds demo suites (idempotent).

## Run
One-off scoring of an output:
```
evals_evaluate(input_text="...", output_text="...", evaluator_name="...")
```
An experiment over cases (persists a run you can read back):
```
evals_run_experiment(cases=[{"input": "...", "expected_output": "..."}], evaluator_names=["output"], experiment_name="...")
```
- Multi-turn agent runs: `evals_run_simulation(cases=[...], agent_id="...")`
- Save or reload a config: `evals_save_experiment(...)`, `evals_load_experiment(filename="...")`

## Guided evaluation of an agent (SOP)
`evals_sop_plan` → `evals_sop_generate_data` → `evals_sop_run` →
`evals_sop_report`, tracking with `evals_sop_status(session_id="...")`.

Report pass rate, verdict and any regression; link failures to their
cluster rather than listing every case.
