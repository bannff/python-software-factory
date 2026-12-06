---
name: sandbox-console
description: Drive the Sandbox page - provision, inspect, run commands in, move files to and terminate sandbox environments.
---
# Sandbox page

For AWS/LocalStack pentesting use the `sandbox-ops` skill instead.

## Read
- `sandbox_get_dashboard_summary()` — page header numbers
- `sandbox_list_environments()` — running and persisted environments
- `sandbox_get_status(env_id="...")`
- `sandbox_get_environment_activity(env_id="...")`
- `sandbox_list_profiles()` — provisionable targets (webgoat, dvwa, ...)
- `sandbox_list_device_presets()`

## Lifecycle
```
sandbox_provision(profile="webgoat")
sandbox_get_status(env_id="...")
sandbox_terminate(env_id="...")
```
`sandbox_provision` with a `profile` replaces any existing sandbox; say so
before calling it. Terminate environments you started when the work ends.

## Work inside an environment
```
sandbox_execute(env_id="...", command="ls -la")
sandbox_write_file(env_id="...", remote_path="/tmp/x.txt", content="...")
sandbox_diff(env_id="...", path="/workspace")
```
A nonzero exit from `sandbox_execute` is data in the result, not a tool
failure: read `exit_code` and `stderr`.

- Files to and from the host: `sandbox_upload_file(...)`, `sandbox_download_file(...)`
- Artifact staging: `sandbox_workspace_dir(env_id="...")`
- Templates (`sandbox_authoring_*`) are authoring tools; calling one asks the user to approve first.
