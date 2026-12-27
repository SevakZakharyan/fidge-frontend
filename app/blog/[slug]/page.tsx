import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";

import { absoluteUrl, blogPostUrl } from "@/lib/blog/config";
import { BlogCover } from "@/lib/blog/BlogCover";
import { mdxComponents } from "@/lib/blog/mdx-components";
import { getAllSlugs, getPostBySlug } from "@/lib/blog/source";

type BlogPostPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

// Only the MDX files that exist at build time are valid posts; any other slug should hard-404
// (not soft-render a not-found page with a 200), which is cleaner for SEO.
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return { title: "Post not found" };
  }

  const title = post.metaTitle ?? post.title;
  const description = post.metaDescription ?? post.excerpt;
  const url = blogPostUrl(post.slug);
  // OpenGraph/Twitter need an absolute image URL; `cover` is a site-relative public path.
  const ogImages = post.cover ? [absoluteUrl(post.cover)] : undefined;

  return {
    title,
    description,
    keywords: post.keywords,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Fidge Blog",
      type: "article",
      publishedTime: post.date,
      ...(post.author ? { authors: [post.author] } : {}),
      ...(ogImages ? { images: ogImages } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(ogImages ? { images: ogImages } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const url = blogPostUrl(post.slug);
  // JSON-LD structured data — helps search engines render rich results for articles.
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.metaTitle ?? post.title,
    description: post.metaDescription ?? post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: { "@type": "Organization", name: post.author ?? "Fidge" },
    publisher: { "@type": "Organization", name: "Fidge" },
    ...(post.cover ? { image: absoluteUrl(post.cover) } : {}),
    ...(post.keywords ? { keywords: post.keywords.join(", ") } : {}),
  };

  return (
    <article className="mx-auto max-w-4xl px-4 pb-20 pt-10 lg:px-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <Link
        href="/blog"
        className="inline-flex items-center text-sm font-medium text-[#5C2FD3] transition hover:text-[#3E1D98] dark:text-[#BDAAF4] dark:hover:text-[#D8C9FF]"
      >
        ← Back to blog
      </Link>

      <header className="mt-6 rounded-3xl border border-[#E7E0F8] bg-white p-6 shadow-sm dark:border-[#24114D] dark:bg-[#121326] lg:p-10">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#7D5AD8] dark:text-[#BCA8F5]">
          {post.category}
        </p>
        <h1 className="mt-3 text-3xl font-bold text-[#292C44] dark:text-[#F5F2FF] lg:text-5xl">
          {post.title}
        </h1>
        <p className="mt-4 text-sm text-[#8B8DA2] dark:text-[#8F8CAB]">
          {post.date} · {post.readTime}
        </p>
        <p className="mt-4 text-base text-[#5E6073] dark:text-[#B9B7CC] lg:text-lg">
          {post.excerpt}
        </p>
      </header>

      <BlogCover
        cover={post.cover}
        coverGradient={post.coverGradient}
        alt={post.title}
        className="mt-8 h-56 rounded-3xl lg:h-72"
        priority
      />

      <section className="mt-10 rounded-3xl border border-[#E7E0F8] bg-white p-6 shadow-sm dark:border-[#24114D] dark:bg-[#121326] lg:p-10">
        <MDXRemote source={post.content} components={mdxComponents} />
      </section>
    </article>
  );
}
