import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo Disclaimer",
  description:
    "Fidge is a portfolio demo. All wallets, balances, prices and transactions are simulated.",
  alternates: {
    canonical: "https://www.fidge.net/terms-of-service",
  },
};

const SECTIONS = [
  {
    heading: "This is a portfolio demo",
    text: "Fidge Network was a multichain DeFi aggregator that is no longer in operation. This site preserves its interface to show how the product worked. It does not offer any financial product or service.",
  },
  {
    heading: "Everything is simulated",
    text: "Wallets, balances, prices, fees, quotes and transactions are sample data. The demo never connects to a real wallet, asks for a signature or sends anything to a blockchain.",
  },
  {
    heading: "Please do not send funds",
    text: "The wallet addresses shown are placeholders that nobody controls. Anything sent to them would be lost. Never enter a seed phrase, private key or password here.",
  },
  {
    heading: "No advice or warranty",
    text: "Nothing here is financial advice, and prices do not reflect the market. The demo is provided as is, without any warranty.",
  },
  {
    heading: "Names and logos",
    text: "Third-party names and logos belong to their owners. They appear only to identify networks, tokens and wallets, and do not imply a partnership or endorsement.",
  },
];

const DemoDisclaimer = () => {
  return (
    <div className="flex justify-center dark:text-white text-[#333755] pb-20">
      <div className="flex w-10/12 max-w-3xl pt-[120px] text-left flex-col">
        <h1 className="text-4xl lg:text-5xl font-normal font-inter">Demo Disclaimer</h1>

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

export default DemoDisclaimer;
