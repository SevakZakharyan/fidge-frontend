"use client";

import "@/styles/global.css";

import ErrorScreen, { type ErrorScreenProps } from "@/components/ErrorScreen";

/** Shown when the root layout itself fails, so it has to bring its own document. */
export default function GlobalError(props: ErrorScreenProps) {
  return (
    <html lang="en">
      <body>
        <ErrorScreen {...props} />
      </body>
    </html>
  );
}
