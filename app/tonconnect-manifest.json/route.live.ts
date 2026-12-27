import { NextRequest, NextResponse } from "next/server";

/**
 * Serves the TON Connect manifest with the address of the current host. A tunnel passes the
 * original host in the forwarding headers.
 */
export function GET(request: NextRequest) {
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "localhost:4000";
  const proto =
    request.headers.get("x-forwarded-proto") ??
    request.nextUrl.protocol.replace(":", "") ??
    "https";
  const origin = `${proto}://${host}`;

  return NextResponse.json({
    url: origin,
    name: "Fidge",
    // Some TON wallets cannot load an icon URL that has a query string.
    iconUrl: `${origin}/ton-icon.png`,
  });
}
