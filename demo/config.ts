/** Resolved in `next.config.ts`: on by default, off only with `NEXT_PUBLIC_DEMO_MODE=false`. */
export const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_API_BASE_URL = "/demo-api";
