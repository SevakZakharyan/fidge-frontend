import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import TranslatedText from "@/components/TranslatedText";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("SEO.about");

  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: "https://www.fidge.net/about-fidge",
    },
    openGraph: {
      title: t("title"),
      description: t("ogDescription"),
      url: "https://www.fidge.net/about-fidge",
      siteName: "Fidge",
      type: "article",
    },
  };
}

export default function AboutFidgePage() {
  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-12 lg:py-16">
      <h1 className="text-3xl lg:text-4xl font-semibold text-[#333755] dark:text-[#f7f5fd]">
        <TranslatedText messageKey="SEO.about.heading" />
      </h1>
      <p className="mt-4 text-base lg:text-lg text-[#707388] dark:text-[#999baa] leading-relaxed">
        <TranslatedText messageKey="SEO.about.p1" />
      </p>
      <p className="mt-4 text-base lg:text-lg text-[#707388] dark:text-[#999baa] leading-relaxed">
        <TranslatedText messageKey="SEO.about.p2" />
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/swap"
          className="inline-flex items-center rounded-md bg-[#5C2FD3] px-4 py-2 text-sm font-medium text-white"
        >
          <TranslatedText messageKey="SEO.about.openSwap" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center rounded-md border border-[#5C2FD3] px-4 py-2 text-sm font-medium text-[#5C2FD3] dark:text-[#c3b4ee]"
        >
          <TranslatedText messageKey="SEO.about.backHome" />
        </Link>
      </div>
    </section>
  );
}
