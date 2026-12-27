import { ConnectorController, CoreHelperUtil } from "@reown/appkit-controllers";

export function isMobileBrowser(): boolean {
  return CoreHelperUtil.isMobile();
}

/**
 * Wallets without WalletConnect support. On a phone they open the site in their own browser
 * instead, through a universal link. AppKit does the same internally but does not export it. Keyed
 * by WalletConnect explorer id.
 */
const CUSTOM_DEEPLINK_WALLETS: Record<
  string,
  { injectedKey: string; buildUrl: (encodedHref: string, href: string) => string }
> = {
  // Phantom
  a797aa35c0fadbfc1a53e7f675162ed5226968b44a19ee3d24385c64d1d3c393: {
    injectedKey: "phantom",
    buildUrl: (encodedHref, href) => {
      const protocol = href.startsWith("https") ? "https" : "http";
      const host = href.split("/")[2];
      const encodedRef = encodeURIComponent(`${protocol}://${host}`);

      return `https://phantom.app/ul/browse/${encodedHref}?ref=${encodedRef}`;
    },
  },
  // Solflare
  "1ca0bdd4747578705b1939af023d120677c64fe6ca76add81fda36e350605e79": {
    injectedKey: "solflare",
    buildUrl: (encodedHref) =>
      `https://solflare.com/ul/v1/browse/${encodedHref}?ref=${encodedHref}`,
  },
};

/**
 * Query parameter naming the wallet to connect once the site opens inside that wallet's browser.
 */
export const CONNECT_MARKER_PARAM = "fidge_connect";

/**
 * Opens the site inside the wallet's own browser, when the wallet needs that and we are not there
 * yet. Returns whether the page is navigating away, in which case the caller should stop.
 */
export function redirectToWalletInAppBrowser(explorerId: string, connectMarker: string): boolean {
  if (typeof window === "undefined") return false;

  const wallet = CUSTOM_DEEPLINK_WALLETS[explorerId];
  if (!wallet) return false;

  if (wallet.injectedKey in window) return false;

  const url = new URL(window.location.href);
  url.searchParams.set(CONNECT_MARKER_PARAM, connectMarker);
  const markedHref = url.toString();

  window.location.href = wallet.buildUrl(encodeURIComponent(markedHref), markedHref);

  return true;
}

/** Whether the site is running inside this wallet's own browser. */
export function isInsideWalletInAppBrowser(explorerId: string): boolean {
  if (typeof window === "undefined") return false;

  const wallet = CUSTOM_DEEPLINK_WALLETS[explorerId];

  return wallet ? wallet.injectedKey in window : false;
}

/**
 * Whether AppKit knows this wallet yet. A wallet's own browser registers it shortly after the page
 * loads, and connecting before that would fall back to WalletConnect, which these wallets lack.
 */
export function hasWalletConnector(explorerId: string): boolean {
  return ConnectorController.state.allConnectors.some(
    (connector) => connector.explorerId === explorerId
  );
}
