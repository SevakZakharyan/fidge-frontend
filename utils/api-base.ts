/**
 * Base URL for requests made on the server. The browser may use a relative URL that the dev server
 * forwards, which does not work on the server.
 */
export function serverApiBaseUrl(): string {
  const explicitServerBase = process.env.SERVER_API_BASE_URL?.trim();
  if (explicitServerBase) return explicitServerBase;

  const publicBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  if (publicBase.startsWith("http")) return publicBase;

  return "http://localhost:3000";
}
