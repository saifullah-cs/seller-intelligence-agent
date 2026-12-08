
import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Product research",
    description:
      "Search Etsy for products and inspect listing details returned by the live API.",
    href: "/product-research",
    action: "Explore products",
  },
  {
    number: "02",
    title: "Keyword research",
    description:
      "Explore keyword ideas and the marketplace listings associated with your searches.",
    href: "/keyword-research",
    action: "Research keywords",
  },
  {
    number: "03",
    title: "Listing analysis",
    description:
      "Review listing titles, descriptions, tags, and pricing to identify possible improvements.",
    href: "/listing-analyzer",
    action: "Analyze a listing",
  },
  {
    number: "04",
    title: "Competitor research",
    description:
      "Inspect available shop and listing information to understand competing products.",
    href: "/competitor-research",
    action: "Research competitors",
  },
];

export default function HomePage() {
  return (
    <main className="flex-1">
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 left-1/4 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex rounded-full border border-indigo-400/30 bg-indigo-400/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-indigo-200">
              ETSY SELLER RESEARCH WORKSPACE
            </span>

            <h1 className="mt-7 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
              Make smarter decisions with{" "}
              <span className="text-indigo-300">
                marketplace intelligence.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              Research Etsy products, explore listing details, and organize
              your findings in one workspace powered by live marketplace
              data and your saved research.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/product-research"
                className="rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
              >
                Start product research →
              </Link>
              <Link
                href="/services"
                className="rounded-xl border border-slate-700 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/5"
              >
                Explore features
              </Link>
            </div>

            <p className="mt-5 text-xs leading-6 text-slate-400">
              Marketplace data availability depends on Etsy's API and the
              information returned for each listing.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-2xl backdrop-blur sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-sm font-semibold">Research workspace</p>
                <p className="mt-1 text-xs text-slate-400">
                  Your marketplace research starts here
                </p>
              </div>
              <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                API connected
              </span>
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-slate-900/80 p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Product research
              </p>
              <h2 className="mt-2 text-xl font-semibold">
                What are you researching today?
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Search for a product to retrieve available Etsy listing data.
              </p>

              <Link
                href="/product-research"
                className="mt-5 flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-200 transition hover:border-indigo-400"
              >
                <span>Open product research</span>
                <span aria-hidden="true">↗</span>
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-sm font-semibold">Live search</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  Retrieve current API results
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-sm font-semibold">Saved research</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  Keep findings in your database
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-indigo-600">
            RESEARCH TOOLS
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Everything starts with better research.
          </h2>
          <p className="mt-4 leading-7 text-slate-600">
            Use focused tools to investigate products, listings, and
            competitors using data the platform makes available.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <article
              key={feature.number}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
            >
              <span className="text-sm font-bold text-indigo-600">
                {feature.number}
              </span>
              <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">
                {feature.description}
              </p>
              <Link
                href={feature.href}
                className="mt-6 text-sm font-semibold text-indigo-700 group-hover:text-indigo-800"
              >
                {feature.action} →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold">
              Ready to explore the marketplace?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Start with a real Etsy search and build your research from there.
            </p>
          </div>
          <Link
            href="/product-research"
            className="inline-flex shrink-0 justify-center rounded-xl bg-slate-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Open research workspace →
          </Link>
        </div>
      </section>

      <footer className="bg-slate-950 text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-sm sm:px-8 md:flex-row md:items-center md:justify-between">
         <p>© 2026 SellerIntel. Marketplace research workspace.</p>
          <div className="flex flex-wrap gap-5">
            <Link href="/services" className="hover:text-white">
              Services
            </Link>
            <Link href="/pricing" className="hover:text-white">
              Pricing
            </Link>
            <Link href="/faqs" className="hover:text-white">
              FAQs
            </Link>
            <Link href="/contact" className="hover:text-white">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
