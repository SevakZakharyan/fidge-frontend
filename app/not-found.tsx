import Link from "next/link";
import Image from "next/image";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
      <Image
        src="/icons/assets/not-found-assets.svg"
        width={160}
        height={160}
        alt="Page not found"
        className="mb-8"
      />
      <h2 className="text-2xl font-bold mb-4">Page Not Found</h2>
      <p className="text-gray-500 dark:text-gray-400 mb-6 text-center">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="bg-primary hover:bg-primary-dark text-white font-bold py-2 px-6 rounded-lg transition-colors"
      >
        Go to Home
      </Link>
    </div>
  );
}
