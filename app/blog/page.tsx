import type { Metadata } from "next";
import Link from "next/link";

import { BLOG_BASE_URL } from "@/lib/blog/config";
import { BlogCover } from "@/lib/blog/BlogCover";
import { getAllPosts } from "@/lib/blog/source";

export const metadata: Metadata = {
  title: "Fidge Blog - Crypto Guides and Product Updates",
  description: "Read practical DeFi guides, swap strategy tips, and Fidge product updates.",
  alternates: {
    canonical: BLOG_BASE_URL,
  },
  openGraph: {
    title: "Fidge Blog",
    description: "Practical DeFi guides, swap strategy tips, and Fidge product updates.",
    url: BLOG_BASE_URL,
    siteName: "Fidge Blog",
    type: "website",
  },
};

export default function BlogPage() {
  const posts = getAllPosts();
  const [featuredPost, ...otherPosts] = posts;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 lg:px-10">
      <section className="rounded-3xl border border-[#E7E0F8] bg-gradient-to-br from-[#F7F2FF] to-[#FDFBFF] p-6 shadow-sm dark:border-[#24114D] dark:from-[#151037] dark:to-[#111322] lg:p-10">
        <span className="inline-flex rounded-full border border-[#D3C4F7] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#5C2FD3] dark:border-[#3A237A] dark:bg-[#19133F] dark:text-[#C9B5FF]">
          Fidge Blog
        </span>
        <h1 className="mt-5 text-3xl font-bold text-[#292C44] dark:text-[#F5F2FF] lg:text-5xl">
          Learn crypto with confidence
        </h1>
        <p className="mt-4 max-w-3xl text-base text-[#5E6073] dark:text-[#B9B7CC] lg:text-lg">
          Simple guides to help you understand wallets, transactions, networks, and Web3 tools.
        </p>
      </section>

      {featuredPost && (
        <section className="mt-10">
          <Link href={`/blog/${featuredPost.slug}`} className="group block">
            <article className="overflow-hidden rounded-3xl border border-[#E7E0F8] bg-white shadow-sm transition hover:shadow-lg dark:border-[#24114D] dark:bg-[#121326]">
              <BlogCover
                cover={featuredPost.cover}
                coverGradient={featuredPost.coverGradient}
                alt={featuredPost.title}
                className="h-48 lg:h-64"
                priority
              />
              <div className="p-6 lg:p-8">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#7D5AD8] dark:text-[#BCA8F5]">
                  Featured · {featuredPost.category}
                </p>
                <h2 className="mt-3 text-2xl font-bold text-[#292C44] transition group-hover:text-[#5C2FD3] dark:text-[#F5F2FF] dark:group-hover:text-[#C9B5FF]">
                  {featuredPost.title}
                </h2>
                <p className="mt-3 text-sm text-[#6A6C80] dark:text-[#AAA7C1]">
                  {featuredPost.excerpt}
                </p>
                <p className="mt-4 text-xs font-medium text-[#8B8DA2] dark:text-[#8F8CAB]">
                  {featuredPost.date} · {featuredPost.readTime}
                </p>
              </div>
            </article>
          </Link>
        </section>
      )}

      <section className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {otherPosts.map((post) => (
          <Link key={post.slug} href={`/blog/${post.slug}`} className="group block">
            <article className="h-full overflow-hidden rounded-3xl border border-[#E7E0F8] bg-white shadow-sm transition hover:shadow-lg dark:border-[#24114D] dark:bg-[#121326]">
              <BlogCover
                cover={post.cover}
                coverGradient={post.coverGradient}
                alt={post.title}
                className="h-36"
              />
              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#7D5AD8] dark:text-[#BCA8F5]">
                  {post.category}
                </p>
                <h3 className="mt-2 text-xl font-bold text-[#292C44] transition group-hover:text-[#5C2FD3] dark:text-[#F5F2FF] dark:group-hover:text-[#C9B5FF]">
                  {post.title}
                </h3>
                <p className="mt-3 text-sm text-[#6A6C80] dark:text-[#AAA7C1]">{post.excerpt}</p>
                <p className="mt-4 text-xs font-medium text-[#8B8DA2] dark:text-[#8F8CAB]">
                  {post.date} · {post.readTime}
                </p>
              </div>
            </article>
          </Link>
        ))}
      </section>
    </div>
  );
}
