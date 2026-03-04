import Link from "next/link";

export default function DesignNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900">Article not found</h1>
        <p className="mt-2 text-gray-500">
          The article ID in the URL does not match any known article.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
        >
          Back to Browse
        </Link>
      </div>
    </main>
  );
}
