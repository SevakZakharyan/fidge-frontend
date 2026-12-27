import "@/styles/pages/home.css";
import type { Metadata } from "next";
import HomeSection1 from "@/app/_home/HomeSection1";
import HomeSection2 from "@/app/_home/HomeSection2";
import HomeSection3 from "@/app/_home/HomeSection3";
import HomeSection4 from "@/app/_home/HomeSection4";
import HomeSection5 from "@/app/_home/HomeSection5";
import HomeSection6 from "@/app/_home/HomeSection6";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("SEO.home");

  return {
    title: t("title"),
    description: t("description"),
    keywords: [
      "fidge",
      "fidge swap",
      "fidge bridge",
      "crypto swap",
      "cross-chain swap",
      "multichain swap",
      "defi bridge",
    ],
    alternates: {
      canonical: "https://www.fidge.net/",
    },
    openGraph: {
      title: t("title"),
      description: t("ogDescription"),
      url: "https://www.fidge.net/",
      siteName: "Fidge",
      images: [
        {
          url: "https://www.fidge.net/logo-purple.svg",
          alt: "Fidge Swap",
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("twitterDescription"),
      images: ["https://www.fidge.net/logo-purple.svg"],
    },
  };
}

export default async function Home() {
  const t = await getTranslations("SEO.home");
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Fidge",
    url: "https://www.fidge.net",
    description:
      "Interactive portfolio demo of a multichain crypto swap app, using simulated data.",
  };

  return (
    <>
      <script
        id="fidge-website-ld-json"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <div className="text-white lg:pl-[80px] lg:pr-[80px] flex flex-col gap-[100px] lg:gap-[210px] flex-grow">
        <section className="sr-only" aria-label={t("ariaLabel")}>
          <h1>{t("srTitle")}</h1>
          <p>
            {t("srDescription")}
            <Link href="/about-fidge"> {t("learnMore")}</Link>.
          </p>
        </section>
        <section className="home-s1 lg:px-0 px-4">
          <HomeSection1 />
        </section>

        <section className="home-s2">
          <HomeSection2 />
        </section>

        <section className="home-s3 h-[200px]">
          <HomeSection3 />
        </section>

        <section className="home-s4 pb-[30px] lg:px-0 px-4">
          <HomeSection4 />
        </section>

        <section className="home-s5 pb-[30px] lg:px-0 px-4">
          <HomeSection5 />
        </section>

        <section className="home-s4 pb-10 md:pb-20 lg:pb-40 flex justify-center lg:px-0 px-4">
          <HomeSection6 />
        </section>
      </div>
    </>
  );
}
