"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { callTool } from "@/lib/api";
import { failureText, saveFailureText } from "./workflow-errors";
import {
  parseAuthoringEnabled, parseDefinitions, parseOk, parseRuns, parseStartRun,
  type WorkflowDefinitionSummary, type WorkflowRun,
} from "./workflow-library-types";

/**
 * Workflow library (feature-map row 42): saved dynamic-workflow definitions
 * and their runs. Backed entirely by tools that already existed —
 * ``workflow_get_workflow_registry`` (real definitions loaded from on-disk
 * YAML at process start) / ``workflow_start_run`` / ``workflow_list_runs`` /
 * ``workflow_cancel_run`` / ``workflow_authoring_upsert_workflow_definition``
 * / ``workflow_authoring_delete_workflow_definition`` — this view was the
 * only missing piece, same shape as Memory/Knowledge's own history.
 *
 * Authoring (create/delete a definition) is hidden unless
 * ``workflow_authoring_get_status`` says it is enabled: the tools are always
 * in the catalog, but they only work when the server opts in.
 */
export function useWorkflowLibrary() {
  const [definitions, setDefinitions] = useState<WorkflowDefinitionSummary[]>([]);
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [canAuthor, setCanAuthor] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [defs, runsRaw, authoring] = await Promise.all([
        callTool("workflow_get_workflow_registry", {}),
        callTool("workflow_list_runs", {}),
        callTool("workflow_authoring_get_status", {}).then(parseAuthoringEnabled, () => false),
      ]);
      if (!mounted.current) return;
      setDefinitions(parseDefinitions(defs));
      setRuns(parseRuns(runsRaw));
      setCanAuthor(authoring);
      setError(null);
    } catch {
      if (mounted.current) setError("Workflow library unavailable");
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => { mounted.current = false; };
  }, [refresh]);

  const createDefinition = useCallback(async (id: string, yamlText: string): Promise<string | null> => {
    try {
      const result = await callTool("workflow_authoring_upsert_workflow_definition", {
        id, yaml_or_object: yamlText,
      });
      if (!parseOk(result)) return "That definition was rejected.";
      await refresh();
      return null;
    } catch (cause) {
      return saveFailureText(cause);
    }
  }, [refresh]);

  /** Each action resolves to the failure text to show where the user acted, or null on success. */
  const deleteDefinition = useCallback(async (id: string): Promise<string | null> => {
    try {
      const result = await callTool("workflow_authoring_delete_workflow_definition", { id });
      if (!parseOk(result)) return "The workflow definition was not deleted.";
      await refresh();
      return null;
    } catch (cause) {
      return failureText("Couldn’t delete the workflow definition.", cause);
    }
  }, [refresh]);

  const startRun = useCallback(async (workflowNameOrId: string): Promise<string | null> => {
    try {
      const started = parseStartRun(await callTool("workflow_start_run", {
        workflow_name_or_id: workflowNameOrId, input: {},
      }));
      if (!started) return "The workflow did not start: no run was created.";
      await refresh();
      return null;
    } catch (cause) {
      return failureText("Couldn’t start the workflow.", cause);
    }
  }, [refresh]);

  const cancelRun = useCallback(async (runId: string): Promise<string | null> => {
    try {
      await callTool("workflow_cancel_run", { run_id: runId });
      await refresh();
      return null;
    } catch (cause) {
      return failureText("Couldn’t cancel the run.", cause);
    }
  }, [refresh]);

  return {
    definitions, runs, canAuthor, loading, error,
    refresh, createDefinition, deleteDefinition, startRun, cancelRun,
  };
}
