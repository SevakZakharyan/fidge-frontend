/** Everything except the body. It comes from the frontmatter of the MDX file. */
export type BlogPostMeta = {
  slug: string;
  title: string;
  excerpt: string;
  /** ISO date, `YYYY-MM-DD`. */
  date: string;
  readTime: string;
  category: string;
  /** Tailwind gradient classes for the cover block — the fallback when no `cover` image is set. */
  coverGradient: string;
  /** Optional cover image path (served from `public/`, e.g. `/blog/my-post.png`). Used for the card,
   *  the article header, OpenGraph/Twitter cards, and JSON-LD. Falls back to {@link coverGradient}. */
  cover?: string;
  /** Optional SEO overrides; fall back to `title`/`excerpt` when absent. */
  metaTitle?: string;
  metaDescription?: string;
  /** Comma/array keywords for the post (informational; used in metadata when present). */
  keywords?: string[];
  author?: string;
};

/** A full post: metadata plus the raw MDX body to render. */
export type BlogPost = BlogPostMeta & {
  /** Raw MDX/Markdown source (frontmatter already stripped). */
  content: string;
};
