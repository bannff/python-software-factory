---
name: ml-training
description: Drive the ML page - train models, run fine-tuning jobs, control runs, track experiments, read passports and learning runs.
---
# ML page

All names are canonical `machine_learning_*` tools.

## Overview
- `machine_learning_ml_get_observatory_summary()` — header metrics and
  attention items. `overview.live_models` is a placeholder; never report it.
- `machine_learning_ml_get_observatory_lineage()` — lineage view

## Train a model
One training tool. `model_type` is `lightgbm` (tabular, binary 0/1 labels,
`.npy`/`.parquet`), `lstm` or `tcn`:
```
machine_learning_ml_train_timeseries(model_type="lightgbm", X_uri="...", y_uri="...")
```
Runs: `machine_learning_ml_list_training_runs()`,
`machine_learning_ml_get_training_run(run_id="...")`.

## Fine-tune a base model
```
machine_learning_ml_list_finetuning_methods()
machine_learning_ml_create_finetuning_job(method="lora", base_model="...")
machine_learning_ml_start_finetuning_job(job_id="...")
machine_learning_ml_get_job_status(job_id="...")
```
- Checkpoints: `machine_learning_ml_list_checkpoints(job_id="...")`
- Stop or delete: `machine_learning_ml_stop_finetuning_job(job_id="...")`, `machine_learning_ml_delete_finetuning_job(job_id="...")`
- Export: `machine_learning_ml_export_model(job_id="...", destination="...")`

Base models and datasets: `machine_learning_ml_list_base_models()`,
`machine_learning_ml_list_datasets()`,
`machine_learning_ml_get_dataset(dataset_id="...")`. Registering a base
model is an authoring tool; calling it asks the user to approve first.

## Run control
These take the training `attempt_id`:
```
machine_learning_ml_pause_training(attempt_id="...", reason="...")
machine_learning_ml_resume_training(attempt_id="...")
machine_learning_ml_stop_at_checkpoint(attempt_id="...")
```

## Experiments
```
machine_learning_tracking_create_experiment(name="...")
machine_learning_tracking_start_run(experiment_id="...")
machine_learning_tracking_log_metrics(run_id="...", metrics={"loss": 0.1})
machine_learning_tracking_end_run(run_id="...")
```
Read: `machine_learning_tracking_list_experiments()`,
`machine_learning_tracking_get_run(run_id="...")`.

## Models and learning runs
- Passport: `machine_learning_ml_get_model_passport_by_model(model_id="...", model_version="...", passport_revision=1)`
- Regression vs predecessor: `machine_learning_ml_get_run_regression(run_id="...")`
- Learning runs are receipts written by training, games and agent
  activity; nothing creates one directly. Read them with
  `machine_learning_ml_list_learning_runs()`,
  `machine_learning_ml_get_learning_run(run_id="...")`,
  `machine_learning_ml_get_learning_run_timeline(run_id="...")`.
