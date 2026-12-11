import { callTool } from "@/lib/api";
import { parseResolvedCrew, type ResolvedCrew } from "@/components/crews/crew-types";
import { parseSession, type SessionSummary } from "@/lib/hooks/use-session-list";
import { requestQuestion } from "@/lib/mcp-question";
import { sessionsChanged } from "@/lib/session-changes";
import { parseAllowedRoots } from "@/lib/project-roots";

type Caller = typeof callTool;

const CREW_NOT_FOUND = "crew_not_found";
const CREW_GONE = "Crew no longer exists";

export interface StartedCrewSession {
  crew: ResolvedCrew;
  session: SessionSummary;
}

/**
 * Ask the user which allowed project root to use instead, when the crew's
 * stored project falls outside `COMPANION_X_PROJECT_ALLOWED_ROOTS` (the
 * live "New session could not be created" dead end found and diagnosed
 * cycle 65; this closes it with a real choice instead of a bare failure).
 * Returns `null` if the user cancels or no alternative roots are configured.
 */
async function pickReplacementProject(caller: Caller): Promise<string | null> {
  const roots = parseAllowedRoots(await caller("devtools_list_allowed_project_roots", {}));
  if (roots.length === 0) return null;
  const decision = await requestQuestion(
    "This crew's saved project is outside the allowed roots. Pick one to use instead:",
    "project", roots,
  );
  return decision.action === "answer" ? decision.value : null;
}

/** Resolve a Crew by id, then materialize it through Session's sole create path. */
export async function startCrewSession(
  crewId: string, caller: Caller = callTool,
): Promise<StartedCrewSession> {
  let crew: ResolvedCrew;
  try {
    crew = parseResolvedCrew(await caller("agent_resolve_crew", {
      crew_id: crewId,
    }));
  } catch (error) {
    throw new Error(error instanceof Error && error.message === CREW_NOT_FOUND
      ? CREW_GONE : "Crew unavailable");
  }
  const create = (project: string) => caller("session_create", {
    title: "New session", agent_id: crew.persona_id, model: crew.model_id,
    workspace: crew.workspace, project, crew_id: crew.crew_id,
    memory_scope: crew.memory_scope, origin: "user",
  });
  try {
    const session = parseSession(await create(crew.project));
    sessionsChanged();
    return { crew, session };
  } catch (error) {
    // The crew was deleted between resolve and create; retrying cannot help.
    if (error instanceof Error && error.message === CREW_NOT_FOUND) {
      throw new Error(CREW_GONE);
    }
    if (!(error instanceof Error) || error.message !== "session_project_path_refused") {
      throw new Error("Crew session could not be created");
    }
    const replacement = await pickReplacementProject(caller);
    if (!replacement) throw new Error("Crew session could not be created");
    try {
      const session = parseSession(await create(replacement));
      sessionsChanged();
      return { crew, session };
    } catch {
      throw new Error("Crew session could not be created");
    }
  }
}
