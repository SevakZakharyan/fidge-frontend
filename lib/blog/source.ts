import "server-only";

import fs from "node:fs";
import path from "node:path";

import matter from "gray-matter";

import type { BlogPost, BlogPostMeta } from "./types";

/**
 * The only module that knows where posts are stored, so moving them to a CMS would change nothing
 * else.
 */

const POSTS_DIRECTORY = path.join(process.cwd(), "content", "blog");
const MDX_EXTENSION = ".mdx";

/** Returns `null` when there is no such post. */
function readPostFile(slug: string): BlogPost | null {
  const filePath = path.join(POSTS_DIRECTORY, `${slug}${MDX_EXTENSION}`);

  if (!fs.existsSync(filePath)) {
    return null;
  }

  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);

  return {
    slug,
    title: String(data.title ?? ""),
    excerpt: String(data.excerpt ?? ""),
    date: String(data.date ?? ""),
    readTime: String(data.readTime ?? ""),
    category: String(data.category ?? ""),
    coverGradient: String(data.coverGradient ?? ""),
    cover: data.cover ? String(data.cover) : undefined,
    metaTitle: data.metaTitle ? String(data.metaTitle) : undefined,
    metaDescription: data.metaDescription ? String(data.metaDescription) : undefined,
    keywords: Array.isArray(data.keywords) ? data.keywords.map(String) : undefined,
    author: data.author ? String(data.author) : undefined,
    content,
  };
}

/** All post slugs (filenames without the `.mdx` extension). */
export function getAllSlugs(): string[] {
  if (!fs.existsSync(POSTS_DIRECTORY)) {
    return [];
  }

  return fs
    .readdirSync(POSTS_DIRECTORY)
    .filter((file) => file.endsWith(MDX_EXTENSION))
    .map((file) => file.slice(0, -MDX_EXTENSION.length));
}

/** Listing metadata for every post, newest first. */
export function getAllPosts(): BlogPostMeta[] {
  return getAllSlugs()
    .map((slug) => readPostFile(slug))
    .filter((post): post is BlogPost => post !== null)
    .map(({ content, ...meta }) => meta)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** Full post (metadata + raw MDX body) for a slug, or null if it doesn't exist. */
export function getPostBySlug(slug: string): BlogPost | null {
  return readPostFile(slug);
}
