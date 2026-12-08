
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Explore proposed SellerIntel plans for Etsy product research, listing analysis, and marketplace insights.",
};

const plans = [
  {
    name: "Starter",
    price: "Free",
    description: "For students and sellers beginning their research.",
    features: [
      "Live Etsy product search",
      "View available listing details",
      "Explore product prices and tags",
      "Access the core research interface",
    ],
    action: "Try product research",
    href: "/product-research",
    featured: false,
  },
  {
    name: "Professional",
    price: "Coming soon",
    description: "For sellers who need a more organized research workflow.",
    features: [
      "Everything in Starter",
      "Advanced keyword research",
      "Listing comparison tools",
      "Competitor research workspace",
      "Organized research history",
    ],
    action: "Explore the tools",
    href: "/services",
    featured: true,
  },
  {
    name: "Business",
    price: "Coming soon",
    description: "For teams managing broader product research workflows.",
    features: [
      "Everything in Professional",
      "Expanded research workflows",
      "Advanced reporting concepts",
      "Team-oriented features",
      "Priority support, when available",
    ],
    action: "Contact us",
    href: "/contact",
    featured: false,
  },
];

export default function PricingPage() {
  return (
    <main className="flex-1">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-16 text-center sm:px-8 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Simple, transparent plans
          </p>

          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Research smarter with SellerIntel.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Start with the research tools currently available and explore the
            capabilities planned for future releases.
          </p>

          <p className="mt-5 text-sm text-slate-400">
            Plans are proposals. Paid subscriptions and billing are not yet
            available.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid items-stretch gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.name}
              className={`relative flex flex-col rounded-3xl border p-7 ${
                plan.featured
                  ? "border-indigo-500 bg-indigo-50 shadow-lg"
                  : "border-slate-200 bg-white"
              }`}
            >
              {plan.featured && (
                <span className="mb-4 w-fit rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
                  Planned plan
                </span>
              )}

              <h2 className="text-2xl font-bold text-slate-950">
                {plan.name}
              </h2>

              <p className="mt-3 min-h-12 text-sm leading-6 text-slate-600">
                {plan.description}
              </p>

              <div className="mt-6 border-b border-slate-200 pb-6">
                <p className="text-3xl font-bold tracking-tight text-slate-950">
                  {plan.price}
                </p>
                {plan.name === "Starter" && (
                  <p className="mt-2 text-xs text-slate-500">
                    Current core research access
                  </p>
                )}
              </div>

              <ul className="mt-6 flex-1 space-y-4">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3 text-sm leading-6 text-slate-700"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 font-bold text-indigo-600"
                    >
                      ✓
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={plan.href}
                className={`mt-8 inline-flex min-h-12 items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  plan.featured
                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                    : "border border-slate-300 bg-white text-slate-800 hover:border-indigo-300 hover:text-indigo-700"
                }`}
              >
                {plan.action}
              </Link>
            </article>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-950">
            What should you know?
          </h2>

          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
            Available features depend on the current implementation and the
            data accessible through the Etsy API. Planned features may require
            additional development. No paid subscription or payment processing
            is offered on this page.
          </p>

          <Link
            href="/faqs"
            className="mt-4 inline-flex text-sm font-semibold text-indigo-700 hover:text-indigo-900"
          >
            Read frequently asked questions →
          </Link>
        </div>
      </section>
    </main>
  );
}
