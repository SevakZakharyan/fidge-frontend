/**
 * Remembers that the user chose to disconnect. AppKit closes sessions in the background and can
 * report the old account as connected in the meantime. Without this flag the session sync would
 * bring that account back. It is cleared when the user starts a new connection.
 */
let pending = false;

export function markUserDisconnect(): void {
  pending = true;
}

export function clearUserDisconnect(): void {
  pending = false;
}

export function isUserDisconnectPending(): boolean {
  return pending;
}
