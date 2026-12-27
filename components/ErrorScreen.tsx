import Link from "next/link";

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@fidge.net";

export interface ErrorScreenProps {
  error: Error & { digest?: string };
  reset: () => void;
}

const ErrorScreen = ({ error, reset }: ErrorScreenProps) => (
  <main className="grid min-h-full place-items-center bg-white px-6 py-24 sm:py-32 lg:px-8">
    <div className="text-center">
      <div className="mx-auto mb-4 h-16 w-16 text-blue-500">
        <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
          />
        </svg>
      </div>

      <h1 className="mt-4 text-5xl font-semibold tracking-tight text-balance text-gray-900 sm:text-7xl">
        We&#39;ll be right back!
      </h1>
      <p className="mt-6 text-lg font-medium text-pretty text-gray-500 sm:text-xl/8">
        Something&#39;s not quite working as expected. This is usually temporary and resolves
        quickly.
      </p>

      {process.env.NODE_ENV === "development" && (
        <div className="mt-6 p-4 bg-gray-100 rounded-lg text-left max-w-2xl mx-auto">
          <p className="text-sm font-medium text-gray-700 mb-2">Development Error Details:</p>
          <p className="text-xs text-gray-600 font-mono break-words">{error.message}</p>
          {error.digest && <p className="text-xs text-gray-500 mt-2">Error ID: {error.digest}</p>}
        </div>
      )}

      <div className="mt-10 flex items-center justify-center gap-x-6">
        <button
          onClick={reset}
          className="rounded-md bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-md bg-gray-100 px-3.5 py-2.5 text-sm font-semibold text-gray-900 shadow-xs hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-500"
        >
          Go back home
        </Link>
      </div>

      <p className="mt-8 text-sm text-gray-400">
        Still having trouble?{" "}
        <Link
          href={`mailto:${SUPPORT_EMAIL}?subject=Fidge App Issue&body=Hi Fidge team! I'm experiencing an issue with the app. It shows a "We'll be right back" message when I try to use it.`}
          className="text-indigo-600 hover:text-indigo-500 underline"
        >
          Get in touch
        </Link>
      </p>
    </div>
  </main>
);

export default ErrorScreen;
