/** Each mounted session list holds its own copy; this tells them all to re-read. */
const listeners = new Set<() => void>();

export function sessionsChanged(): void {
  listeners.forEach((reload) => reload());
}

export function onSessionsChanged(reload: () => void): () => void {
  listeners.add(reload);
  return () => { listeners.delete(reload); };
}
