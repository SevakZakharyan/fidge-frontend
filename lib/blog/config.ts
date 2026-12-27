const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://www.fidge.net";

export const BLOG_BASE_URL = `${SITE_URL}/blog`;

export function blogPostUrl(slug: string): string {
  return `${BLOG_BASE_URL}/${slug}`;
}

/** Absolute URL for a site-relative public asset (e.g. a `/blog/cover.png` path) — for OG/Twitter/JSON-LD. */
export function absoluteUrl(pathFromRoot: string): string {
  return `${SITE_URL}${pathFromRoot}`;
}
