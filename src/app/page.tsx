import { Calculator } from "@/components/calculator";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50">
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="max-w-3xl">
          <p className="text-sm font-semibold tracking-wide text-emerald-700">SQUEEZE</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
            See where your LLM spend is leaking.
          </h1>
          <p className="mt-4 text-lg leading-8 text-zinc-600">
            A deterministic cost calculator for real workloads. Model downgrade, routing, prompt caching, batching — and an honest Meterline option when it actually makes sense.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm text-zinc-600">
            <span className="rounded-full bg-white px-3 py-1 border border-zinc-200">No LLM in pricing math</span>
            <span className="rounded-full bg-white px-3 py-1 border border-zinc-200">Verified pricing sources</span>
            <span className="rounded-full bg-white px-3 py-1 border border-zinc-200">Shareable report</span>
          </div>
        </header>

        <div className="mt-10">
          <Calculator />
        </div>

        <footer className="mt-16 border-t border-zinc-200 pt-6 text-sm text-zinc-500 flex flex-wrap gap-4 justify-between">
          <p>Squeeze by Meterline-minded builders. Deterministic estimates, not a bill.</p>
          <div className="flex gap-4">
            <a className="hover:text-zinc-900" href="/PRICING_SOURCES.md">Sources</a>
            <a className="hover:text-zinc-900" href="https://meterline.ai" target="_blank" rel="noreferrer">Meterline</a>
          </div>
        </footer>
      </main>
    </div>
  );
}