import TemplateComparePage from "@/components/TemplateComparePage";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <h1 className="text-lg font-semibold text-gray-900">
            Template Comparison
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Compare inpainting vs overlay for each template and select a winner.
          </p>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <TemplateComparePage />
      </div>
    </main>
  );
}
