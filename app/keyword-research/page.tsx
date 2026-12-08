
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type Listing = {
  listingId?: string | number;
  shopId?: string | number;
  title?: string;
  description?: string | null;
  url?: string | null;
  price?: number | string | null;
  currency?: string | null;
  views?: number | null;
  favorites?: number | null;
  quantity?: number | null;
  tags?: string[] | string | null;
  materials?: string[] | string | null;
};

type KeywordSignal = {
  keyword: string;
  occurrences: number;
};

function asText(value: unknown): string {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
}

function normalizeTags(value: Listing["tags"]): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((tag): tag is string => typeof tag === "string")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(/[,|]/)
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  return [];
}

function extractListings(payload: unknown): Listing[] {
  if (Array.isArray(payload)) {
    return payload as Listing[];
  }

  if (!payload || typeof payload !== "object") {
    throw new Error("The Etsy API returned an unexpected response.");
  }

  const object = payload as Record<string, unknown>;

  for (const key of ["listings", "results", "data", "items"]) {
    const value = object[key];

    if (Array.isArray(value)) {
      return value as Listing[];
    }

    if (value && typeof value === "object") {
      const nested = value as Record<string, unknown>;

      for (const nestedKey of ["listings", "results", "items"]) {
        if (Array.isArray(nested[nestedKey])) {
          return nested[nestedKey] as Listing[];
        }
      }
    }
  }

  throw new Error(
    "Could not identify the listings in the API response. Check the response structure."
  );
}

function displayPrice(listing: Listing): string {
  if (
    listing.price === null ||
    listing.price === undefined ||
    listing.price === ""
  ) {
    return "Not available";
  }

  const amount = Number(listing.price);

  if (!Number.isFinite(amount)) {
    return "Not available";
  }

  return `${listing.currency ? `${listing.currency} ` : ""}${amount.toFixed(2)}`;
}

export default function KeywordResearchPage() {
  const [keyword, setKeyword] = useState("");
  const [searchedKeyword, setSearchedKeyword] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [signals, setSignals] = useState<KeywordSignal[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = keyword.trim();

    if (!query) {
      setError("Enter a product keyword to begin.");
      return;
    }

    setLoading(true);
    setError("");
    setSearched(true);
    setSearchedKeyword(query);
    setListings([]);
    setSignals([]);

    try {
      const response = await fetch(
        `/api/etsy-normalized?keyword=${encodeURIComponent(query)}&limit=10`,
        { cache: "no-store" }
      );

      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Etsy research failed. Please try again.";

        throw new Error(message);
      }

      const results = extractListings(payload);
      setListings(results);

      // These are observed tag occurrences in the returned sample,
      // not estimates of total Etsy search volume.
      const counts = new Map<string, number>();

      for (const listing of results) {
        for (const tag of normalizeTags(listing.tags)) {
          const normalized = tag.toLowerCase();
          counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
        }
      }

      const topSignals = Array.from(counts.entries())
        .map(([tag, occurrences]) => ({
          keyword: tag,
          occurrences,
        }))
        .sort(
          (a, b) =>
            b.occurrences - a.occurrences ||
            a.keyword.localeCompare(b.keyword)
        )
        .slice(0, 12);

      setSignals(topSignals);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred during keyword research."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex-1 bg-slate-50">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Marketplace research
          </p>

          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Discover keywords through real Etsy listings.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Research a product phrase, inspect matching listings, and explore
            the tags returned by the Etsy integration.
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-8 flex max-w-3xl flex-col gap-3 sm:flex-row"
          >
            <label className="flex-1">
              <span className="sr-only">Product keyword</span>
              <input
                type="search"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="e.g. wooden wall decor"
                maxLength={200}
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-4 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-300"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-indigo-500 px-6 py-4 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Researching..." : "Research keyword"}
            </button>
          </form>

          <p className="mt-3 text-xs leading-5 text-slate-400">
            Results come from the application's Etsy API integration. The
            endpoint currently requests up to 10 listings per search.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
        {error && (
          <div
            role="alert"
            className="mb-7 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm leading-6 text-red-800"
          >
            <p className="font-semibold">Keyword research could not complete</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {searched && !loading && !error && (
          <>
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-950">
                Results for &quot;{searchedKeyword}&quot;
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {listings.length} listing
                {listings.length === 1 ? "" : "s"} returned by the API.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-lg font-bold text-slate-950">
                  Related listing tags
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  These tags appeared in the returned listings. Occurrence
                  counts describe this sample only, not total Etsy demand.
                </p>

                {signals.length === 0 ? (
                  <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    No usable listing tags were returned for this search.
                  </p>
                ) : (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {signals.map((signal) => (
                      <button
                        type="button"
                        key={signal.keyword}
                        onClick={() => setKeyword(signal.keyword)}
                        title={`Appeared in ${signal.occurrences} returned listing(s). Click to research this phrase.`}
                        className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-2 text-left text-sm text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100"
                      >
                        {signal.keyword}
                        <span className="ml-2 text-xs text-indigo-600">
                          {signal.occurrences}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <p className="mt-5 text-xs leading-5 text-slate-500">
                  Select a tag to place it in the search box. Submit the form
                  to run a new search.
                </p>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-lg font-bold text-slate-950">
                  Research summary
                </h3>

                <dl className="mt-5 divide-y divide-slate-100">
                  <div className="flex items-center justify-between gap-4 py-4">
                    <dt className="text-sm text-slate-600">
                      Search phrase
                    </dt>
                    <dd className="max-w-[60%] break-words text-right text-sm font-semibold text-slate-950">
                      {searchedKeyword}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-4">
                    <dt className="text-sm text-slate-600">
                      Listings returned
                    </dt>
                    <dd className="text-sm font-semibold text-slate-950">
                      {listings.length}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-4">
                    <dt className="text-sm text-slate-600">
                      Distinct tags observed
                    </dt>
                    <dd className="text-sm font-semibold text-slate-950">
                      {signals.length}
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  Search volume, ranking difficulty, conversion rates, and
                  sales estimates are not calculated by this page.
                </p>
              </section>
            </div>

            <section className="mt-9">
              <h3 className="text-xl font-bold text-slate-950">
                Matching Etsy listings
              </h3>

              {listings.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
                  The API returned no listings for this phrase. Try a broader
                  or different keyword.
                </div>
              ) : (
                <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {listings.map((listing, index) => {
                    const listingKey = asText(listing.listingId) ||
                      `${asText(listing.shopId)}-${index}`;

                    const tags = normalizeTags(listing.tags);

                    return (
                      <article
                        key={listingKey}
                        className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <h4 className="line-clamp-3 font-semibold leading-6 text-slate-950">
                          {listing.title || "Untitled listing"}
                        </h4>

                        <p className="mt-3 text-lg font-bold text-indigo-700">
                          {displayPrice(listing)}
                        </p>

                        <dl className="mt-4 grid grid-cols-2 gap-3">
                          <div className="rounded-xl bg-slate-50 p-3">
                            <dt className="text-xs text-slate-500">
                              Favorites
                            </dt>
                            <dd className="mt-1 font-semibold text-slate-900">
                              {listing.favorites ?? "N/A"}
                            </dd>
                          </div>
                          <div className="rounded-xl bg-slate-50 p-3">
                            <dt className="text-xs text-slate-500">Views</dt>
                            <dd className="mt-1 font-semibold text-slate-900">
                              {listing.views ?? "N/A"}
                            </dd>
                          </div>
                        </dl>

                        {tags.length > 0 && (
                          <div className="mt-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Listing tags
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {tags.slice(0, 6).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="mt-auto pt-5">
                          {listing.url &&
                          /^https:\/\/(www\.)?etsy\.com\//i.test(listing.url) ? (
                            <a
                              href={listing.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex text-sm font-semibold text-indigo-700 hover:text-indigo-900"
                            >
                              View listing on Etsy ↗
                            </a>
                          ) : (
                            <p className="text-xs text-slate-500">
                              Listing URL unavailable
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {!searched && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <h2 className="text-xl font-bold text-slate-950">
              Start with a product keyword
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
              Try phrases such as &quot;wooden wall decor&quot;,
              &quot;personalized gifts&quot;, or &quot;ceramic planters&quot;.
              SellerIntel will show the listing information returned by the
              connected Etsy API.
            </p>
            <Link
              href="/product-research"
              className="mt-6 inline-flex text-sm font-semibold text-indigo-700 hover:text-indigo-900"
            >
              Open Product Research instead →
            </Link>
          </div>
        )}

        {loading && (
          <div
            role="status"
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center"
          >
            <p className="font-semibold text-slate-900">
              Researching Etsy listings...
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Waiting for the API response.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
