import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Explore Etsy product research, keyword research, listing analysis, and competitor research tools.",
};

const services = [
  {
    number: "01",
    title: "Product Research",
    description:
      "Search Etsy using product keywords and inspect listing information returned by the live API, including available prices, tags, and favorites.",
    href: "/product-research",
    label: "Start product research",
  },
  {
    number: "02",
    title: "Keyword Research",
    description:
      "Explore product-related search terms and review the listings returned for each query. Keyword demand estimates require a reliable data source.",
    href: "/keyword-research",
    label: "Explore keyword research",
  },
  {
    number: "03",
    title: "Listing Analysis",
    description:
      "Review listing titles, descriptions, tags, and prices to identify potential opportunities for clearer product presentation and SEO.",
    href: "/listing-analyzer",
    label: "Analyze a listing",
  },
  {
    number: "04",
    title: "Competitor Research",
    description:
      "Examine available listing and shop information to compare competing products and understand observable marketplace patterns.",
    href: "/competitor-research",
    label: "Research competitors",
  },
  {
    number: "05",
    title: "Listing Comparison",
    description:
      "Compare selected listings side by side using fields actually available from Etsy, such as price, tags, and listing details.",
    href: "/listing-comparison",
    label: "Compare listings",
  },
  {
    number: "06",
    title: "Research History",
    description:
      "Revisit saved listing records from your application's database without treating stored results as a live marketplace response.",
    href: "/research-history",
    label: "View saved research",
  },
];

export default function ServicesPage() {
  return (
    <main className="flex-1">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Our services
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Practical research tools for Etsy sellers.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Explore product listings, compare available marketplace
            information, and organize your research in one workspace.
            Results depend on the data accessible through the Etsy API.
          </p>
          <Link
            href="/product-research"
            className="mt-8 inline-flex rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
          >
            Start researching →
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Explore the research toolkit
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            Each tool has a specific purpose. We will connect the tools
            incrementally to working API routes and saved database records.
          </p>
        </div>

        <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <article
              key={service.number}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-indigo-200 hover:shadow-md"
            >
              <span className="text-sm font-bold text-indigo-600">
                {service.number}
              </span>
              <h3 className="mt-4 text-xl font-bold">{service.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">
                {service.description}
              </p>
              <Link
                href={service.href}
                className="mt-6 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
              >
                {service.label} →
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
