const SESSION_ALREADY_GONE =
  /failed to disconnect|record was recently deleted|missing or invalid|no matching key/i;

/** Whether closing a session failed only because it was closed already. */
export function isSessionAlreadyGone(error: unknown): boolean {
  const message = (error as { message?: unknown } | null | undefined)?.message ?? error;

  return SESSION_ALREADY_GONE.test(String(message ?? ""));
}

/**
 * Whether the user backed out of connecting, for example by closing the dialog. That is not a
 * failure and needs no error message.
 */
export function isWalletUserRejection(err: unknown): boolean {
  if (err === null || err === undefined) return true;
  // AppKit dismissals sometimes reject with an empty object rather than an Error.
  if (typeof err === "object" && !(err instanceof Error) && Object.keys(err as object).length === 0)
    return true;

  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();

  return (
    msg.includes("connection rejected") ||
    msg.includes("user rejected") ||
    msg.includes("user denied") ||
    msg.includes("modal closed") ||
    msg.includes("user closed") ||
    msg.includes("user cancel") ||
    msg.includes("request reset") // AppKit emits this when the connect flow is aborted
  );
}
