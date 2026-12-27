import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

/** Modules that would start a wallet SDK or need a server, and what replaces them in demo mode. */
const DEMO_MODULE_REPLACEMENTS: Record<string, string> = {
  "@/components/WalletSessionSync": "components/DemoWalletSessionSync.tsx",
  "@/context/MetaMaskContext": "providers/DemoMetaMaskProvider.tsx",
  "@/context/TonConnectContext": "providers/DemoTonConnectProvider.tsx",
  "@/context/WalletConnectContext": "providers/DemoWalletConnectProvider.tsx",
  "@/hooks/useWalletConnection": "wallet/useDemoWalletConnection.ts",
  "@/services/locale/locale": "locale.ts",
  "@/services/wallets/MetaMaskService": "wallet/DemoWalletService.ts",
  "@/services/wallets/TonWalletService": "wallet/DemoWalletService.ts",
  "@/services/wallets/WalletConnectService": "wallet/DemoWalletService.ts",
  "@/utils/wagmi-connections": "wallet/no-wallet-sdk.ts",
  "@reown/appkit-wallet-button/react": "wallet/no-wallet-sdk.ts",
};

const nextConfig: NextConfig = {
  basePath: "",
  reactStrictMode: false,
  // Keeps the development-only Next.js button off the demo badge.
  devIndicators: { position: "bottom-right" },
  experimental: {
    scrollRestoration: true,
  },
  // `*.live.ts` route handlers need a server, so the static demo build leaves them out.
  pageExtensions: ["js", "jsx", "ts", "tsx", ...(isDemoMode ? [] : ["live.ts"])],
  ...(isDemoMode && { output: "export" }),
  env: {
    NEXT_PUBLIC_DEMO_MODE: String(isDemoMode),
    // Overrides any backend URL still configured on the host.
    ...(isDemoMode && { NEXT_PUBLIC_API_BASE_URL: "/demo-api" }),
  },
  images: {
    unoptimized: isDemoMode,
    minimumCacheTTL: 2592000, // 30 days — token/chain logos are stable
    imageSizes: [16, 24, 32, 40, 48, 64, 96, 128],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    formats: ["image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "coin-images.coingecko.com",
      },
      {
        protocol: "https",
        hostname: "assets.coingecko.com",
      },
      {
        protocol: "https",
        hostname: "static.alchemyapi.io",
      },
      {
        protocol: "https",
        hostname: "**.moralis.io",
      },
      {
        protocol: "https",
        hostname: "tether.to",
      },
      {
        protocol: "https",
        hostname: "**.tonapi.io",
      },
      {
        protocol: "http",
        hostname: "localhost",
      },
    ],
  },
  ...(!isDemoMode && {
    async rewrites() {
      // Lets the browser reach a local backend through this server, without CORS. Used when
      // NEXT_PUBLIC_API_BASE_URL is `/bff`.
      const backendTarget = process.env.BACKEND_PROXY_TARGET || "http://localhost:3000";

      return [{ source: "/bff/:path*", destination: `${backendTarget}/:path*` }];
    },
    async redirects() {
      return [
        {
          // Apex (non-www) → www, 308 Permanent so Google consolidates
          // all ranking signals onto a single canonical host.
          source: "/:path*",
          has: [{ type: "host", value: "fidge.net" }],
          destination: "https://www.fidge.net/:path*",
          permanent: true,
        },
      ];
    },
  }),
  webpack: (config, { webpack }) => {
    config.externals.push("pino-pretty", "lokijs", "encoding");

    if (isDemoMode) {
      Object.entries(DEMO_MODULE_REPLACEMENTS).forEach(([moduleName, demoFile]) => {
        config.plugins.push(
          new webpack.NormalModuleReplacementPlugin(
            new RegExp(`^${moduleName}$`),
            path.join(__dirname, "demo", demoFile)
          )
        );
      });
    }

    return config;
  },
};

export default withNextIntl(nextConfig);
