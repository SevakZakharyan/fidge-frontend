const MOBILE_USER_AGENT = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;

/** True in a phone or tablet browser, where browser-extension wallets are not available. */
export function isMobileWeb(): boolean {
  return typeof window !== "undefined" && MOBILE_USER_AGENT.test(window.navigator.userAgent);
}
