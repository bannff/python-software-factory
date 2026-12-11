import type { ArtifactVersion } from "./artifact-types";

const ACTOR: Readonly<Record<ArtifactVersion["actor_kind"], string>> = { human: "you", agent: "an agent" };
const EVENT: Readonly<Record<ArtifactVersion["event_type"], string>> = {
  created: "Created", updated: "Updated", reverted: "Restored",
};

/** "Created by you" — the stored codes are not words a person would use. */
export const versionByline = (version: Pick<ArtifactVersion, "event_type" | "actor_kind">): string =>
  `${EVENT[version.event_type]} by ${ACTOR[version.actor_kind]}`;

export const commentAuthor = (actor: ArtifactVersion["actor_kind"]): string =>
  actor === "human" ? "You" : "Agent";
