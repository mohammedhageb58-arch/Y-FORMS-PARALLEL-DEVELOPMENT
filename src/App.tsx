export default function App() {
  const directories = [
    { path: 'src/modules/', role: 'Isolated, standalone module work' },
    { path: 'src/contracts/', role: 'Draft interface boundary types' },
    { path: 'src/fixtures/', role: 'Strictly synthetic test placeholders' },
    { path: 'tests/', role: 'Independent automated test suites' },
    { path: 'docs/', role: 'Boundaries, checklists, and handoff notes' },
  ];

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-16">
      <section className="w-full max-w-2xl border border-stone-200 bg-white p-10">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500">
          Y-FORMS Training Management
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-900">
          Parallel Development Workspace
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-stone-600">
          Isolated workspace for independent module development, synthetic
          testing, and controlled integration review. This is not the production
          Y-FORMS repository, and no compatibility with existing production
          interfaces is claimed until those source files are provided.
        </p>

        <div className="mt-8 border-t border-stone-200 pt-6">
          <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-stone-500">
            Workspace Layout
          </h2>
          <dl className="mt-4 divide-y divide-stone-100 border border-stone-200">
            {directories.map((dir) => (
              <div
                key={dir.path}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <dt className="font-mono text-xs font-medium text-stone-900">
                  {dir.path}
                </dt>
                <dd className="text-xs text-stone-600">{dir.role}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
