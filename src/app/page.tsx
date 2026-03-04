import { loadArticles } from "@/lib/articles";
import BrowsePage from "@/components/BrowsePage";

export default async function Home() {
  const articles = await loadArticles();

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">
              ABTC Content Platform
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              News &amp; investor materials &mdash; American Battery Technology
              Company
            </p>
          </div>
        </div>
      </header>

      <BrowsePage articles={articles} />
    </main>
  );
}
