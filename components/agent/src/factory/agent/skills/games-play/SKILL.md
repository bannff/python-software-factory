---
name: games-play
description: Drive the Games page - create, play, inspect and reset games of every type (Connect Four, CTF, security findings).
---
# Games page

Every game type has its own move tool. Pick it from the type, never guess:

| game_type | move tool |
|---|---|
| `connect_four` | `games_move` (column drop, two players) |
| `ctf_challenge` | `games_ctf_move` (actions: execute, read_file, write_file, submit_flag) |
| `sql_injection`, `xss_hunter`, `command_injection`, `ssti`, `idor_detective`, `path_traversal`, `finding_triage` | `games_security_move` (actions: analyze_code, trace_dataflow, check_config, test_endpoint, read_file, submit_finding) |

`games_create` rejects any other `game_type`.

## Read
- `games_list(status="active")` — games on the page
- `games_get_state(game_id="...")` — board, players, history, status
- `games_legal_moves(game_id="...")` — what is allowed right now
- `games_evaluate(game_id="...")` — score breakdown
- `games_get_dashboard_summary()` — page header numbers

## Play
Connect Four:
```
games_create(game_type="connect_four")
games_move(game_id="...", player=1, column=3)
```

CTF: the flag is checked against `config.flag_hash` (sha256 of the flag).
```
games_create(game_type="ctf_challenge", config={"description": "...", "flag_hash": "<sha256>"})
games_ctf_move(game_id="...", action="submit_flag", flag="FLAG{...}")
```
`execute` / `read_file` / `write_file` are recorded moves; run the real
command in the sandbox (see the `sandbox-console` skill).

Security games are empty until you supply ground truth. A finding scores
when its `finding_type` matches a vulnerability's `type` and its
`location` (`file:line`) matches that vulnerability's location:
```
games_create(game_type="sql_injection", config={"ground_truth": {"vulnerabilities": [{"id": "v1", "type": "sqli", "location": "app.py:42"}], "false_positives": []}})
games_security_move(game_id="...", action="submit_finding", finding_type="sqli", location="app.py:42")
```
`finding_triage` instead classifies a finding: `action="submit_finding"`,
`finding_id`, `classification` in `tp` / `fp` / `needs_info`.

## Manage
- `games_reset(game_id="...")` — restart with the same config and players
- `games_delete(game_id="...")` — remove (ask the user first)

Only Connect Four is complete on creation, so it is the only type the page
offers to people; the other types need the config above.
