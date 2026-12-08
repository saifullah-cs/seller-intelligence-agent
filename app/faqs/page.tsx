import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQs",
  description:
    "Frequently asked questions about SellerIntel, Etsy product research, listing data, and saved research.",
};

const faqs = [
  {
    category: "Getting started",
    question: "What is SellerIntel?",
    answer:
      "SellerIntel is a marketplace research application designed to help users explore Etsy listings, review available product information, and organize research for future analysis.",
  },
  {
    category: "Getting started",
    question: "Who can use SellerIntel?",
    answer:
      "Etsy sellers, aspiring entrepreneurs, students, and product researchers can use the available tools to investigate product listings and understand observable marketplace information.",
  },
  {
    category: "Product research",
    question: "How does product research work?",
    answer:
      "Enter a product keyword in the Product Research tool. The application requests matching listing information through its Etsy API integration and displays the fields returned by the API.",
  },
  {
    category: "Product research",
    question: "Is the listing information real?",
    answer:
      "The live research feature retrieves listing information from Etsy's API. The fields available depend on the API response, permissions, and the specific listing. Results should not be interpreted as a complete view of the marketplace.",
  },
  {
    category: "Product research",
    question: "Does SellerIntel show exact sales and revenue?",
    answer:
      "Not currently. Listing prices, favorites, views, and other available fields must not be treated as sales volume or revenue. Reliable sales estimates require an appropriate data source and a clearly documented estimation method.",
  },
  {
    category: "Saved research",
    question: "Can I save listings?",
    answer:
      "The application includes a feature that saves retrieved Etsy listing records to its MySQL database. Saved records can be retrieved separately from live search results.",
  },
  {
    category: "Saved research",
    question: "Are saved listings always up to date?",
    answer:
      "No. A saved record represents the information stored when the listing was retrieved or updated. To check current information, run a fresh search and save updated results when supported.",
  },
  {
    category: "Privacy and access",
    question: "Does SellerIntel require my Etsy password?",
    answer:
      "The current public research workflow uses the application's Etsy API integration. Never enter your Etsy password into an untrusted form. Any future account connection should use an appropriate, secure authorization flow.",
  },
  {
    category: "Features and pricing",
    question: "Are all research tools available now?",
    answer:
      "No. Live product research and database-backed saving are implemented. Other tools displayed across the website may still require development and should not be considered functional until verified.",
  },
  {
    category: "Features and pricing",
    question: "Can I purchase a subscription?",
    answer:
      "Paid subscriptions and payment processing are not currently available. The pricing page describes proposed plans rather than active paid services.",
  },
];

const categories = Array.from(new Set(faqs.map((faq) => faq.category)));

export default function FAQsPage() {
  return (
    <main className="flex-1">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Help center
          </p>

          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Frequently asked questions.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Learn how SellerIntel works, where its data comes from, and which
            features are currently available.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-14 sm:px-8 sm:py-16">
        {categories.map((category) => (
          <section key={category} className="mb-10">
            <h2 className="mb-4 text-xl font-bold text-slate-950">
              {category}
            </h2>

            <div className="space-y-3">
              {faqs
                .filter((faq) => faq.category === category)
                .map((faq) => (
                  <details
                    key={faq.question}
                    className="group rounded-2xl border border-slate-200 bg-white p-5 open:border-indigo-200 open:bg-indigo-50/40"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900">
                      <span>{faq.question}</span>
                      <span
                        aria-hidden="true"
                        className="text-xl text-indigo-600 transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>

                    <p className="mt-4 text-sm leading-7 text-slate-600">
                      {faq.answer}
                    </p>
                  </details>
                ))}
            </div>
          </section>
        ))}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-950">
            Still have questions?
          </h2>

          <p className="mt-3 text-sm leading-7 text-slate-600">
            Visit the contact page to find out how to reach the project team.
          </p>

          <Link
            href="/contact"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Contact us →
          </Link>
        </div>
      </section>
    </main>
  );
}
