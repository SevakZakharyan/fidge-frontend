import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: "How the Fidge portfolio demo handles data.",
  alternates: {
    canonical: "https://www.fidge.net/privacy-policy",
  },
};

const SECTIONS = [
  {
    heading: "What this demo collects",
    text: "The demo has no accounts, analytics, advertising or tracking, and it does not set cookies of its own.",
  },
  {
    heading: "What stays in your browser",
    text: "Your theme, language, favorite tokens and simulated wallet activity are saved in your browser's local storage so the demo works between visits. This data is not sent to us. You can clear the demo data with the reset button in the demo panel, or clear everything in your browser settings.",
  },
  {
    heading: "Hosting",
    text: "The site is hosted by Vercel, which may process standard request data, such as your IP address and browser type, to deliver and protect the site.",
  },
  {
    heading: "Links and email",
    text: "Links to other sites follow those sites' own policies. If you email us, we receive your address and whatever you choose to include.",
  },
];

const PrivacyNotice = () => {
  return (
    <div className="flex justify-center dark:text-white text-[#333755] pb-20">
      <div className="flex w-10/12 max-w-3xl pt-[120px] text-left flex-col">
        <h1 className="text-4xl lg:text-5xl font-normal font-inter">Privacy Notice</h1>

        {SECTIONS.map((section) => (
          <section key={section.heading} className="mt-8">
            <h2 className="text-lg font-semibold font-inter leading-7">{section.heading}</h2>
            <p className="mt-2 text-lg font-normal font-inter leading-7">{section.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
};

export default PrivacyNotice;
