
"use client";

import { useState, type FormEvent } from "react";

type Listing = {
  listingId?: string | number;
  shopId?: string | number;
  title?: string | null;
  description?: string | null;
  url?: string | null;
  price?: number | string | null;
  currency?: string | null;
  favorites?: number | null;
  views?: number | null;
  quantity?: number | null;
  tags?: string[] | string | null;
};

function extractListings(payload: unknown): Listing[] {
  if (Array.isArray(payload)) return payload as Listing[];

  if (!payload || typeof payload !== "object") {
    throw new Error("The API returned an unexpected response.");
  }

  const object = payload as Record<string, unknown>;

  for (const key of ["listings", "results", "data", "items"]) {
    const value = object[key];

    if (Array.isArray(value)) return value as Listing[];

    if (value && typeof value === "object") {
      const nested = value as Record<string, unknown>;

      for (const nestedKey of ["listings", "results", "items"]) {
        if (Array.isArray(nested[nestedKey])) {
          return nested[nestedKey] as Listing[];
        }
      }
    }
  }

  throw new Error("Could not identify the listings in the API response.");
}

function getTags(value: Listing["tags"]): string[] {
  if (Array.isArray(value)) {
    return value.filter((tag): tag is string => typeof tag === "string");
  }

  if (typeof value === "string") {
    return value.split(/[,|]/).map((tag) => tag.trim()).filter(Boolean);
  }

  return [];
}

function formatPrice(listing: Listing): string {
  if (
    listing.price === null ||
    listing.price === undefined ||
    listing.price === ""
  ) {
    return "Not available";
  }

  const amount = Number(listing.price);

  if (!Number.isFinite(amount)) return "Not available";

  return `${listing.currency ? `${listing.currency} ` : ""}${amount.toFixed(2)}`;
}

function validEtsyUrl(url?: string | null): boolean {
  return Boolean(url && /^https:\/\/(www\.)?etsy\.com\//i.test(url));
}

export default function CompetitorResearchPage() {
  const [keyword, setKeyword] = useState("");
  const [searchedKeyword, setSearchedKeyword] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [sortBy, setSortBy] = useState("favorites");

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = keyword.trim();

    if (!query) {
      setError("Enter a product keyword or niche.");
      return;
    }

    setLoading(true);
    setError("");
    setSearched(true);
    setSearchedKeyword(query);
    setListings([]);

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
            : "Competitor research failed.";

        throw new Error(message);
      }

      setListings(extractListings(payload));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred during research."
      );
    } finally {
      setLoading(false);
    }
  }

  const shops = new Set(
    listings
      .map((listing) => listing.shopId)
      .filter((id) => id !== null && id !== undefined && String(id).trim() !== "")
      .map(String)
  );

  const prices = listings
    .map((listing) => ({
      amount: Number(listing.price),
      currency: listing.currency || "",
    }))
    .filter(
      (item) =>
        Number.isFinite(item.amount) &&
        item.amount >= 0
    );

  const currencies = new Set(prices.map((item) => item.currency));
  const sameCurrency = currencies.size <= 1;

  const sortedListings = [...listings].sort((a, b) => {
    if (sortBy === "price-asc" || sortBy === "price-desc") {
      const aPrice = Number(a.price);
      const bPrice = Number(b.price);

      const aValid =
        a.price !== null &&
        a.price !== undefined &&
        a.price !== "" &&
        Number.isFinite(aPrice);
      const bValid =
        b.price !== null &&
        b.price !== undefined &&
        b.price !== "" &&
        Number.isFinite(bPrice);

      if (!aValid && !bValid) return 0;
      if (!aValid) return 1;
      if (!bValid) return -1;

      return sortBy === "price-asc"
        ? aPrice - bPrice
        : bPrice - aPrice;
    }

    if (sortBy === "title") {
      return (a.title || "").localeCompare(b.title || "");
    }

    return (b.favorites ?? -1) - (a.favorites ?? -1);
  });

  const validPrices = sameCurrency
    ? prices.map((item) => item.amount)
    : [];

  const averagePrice =
    validPrices.length > 0
      ? validPrices.reduce((sum, price) => sum + price, 0) /
        validPrices.length
      : null;

  const priceRange =
    validPrices.length > 0
      ? {
          min: Math.min(...validPrices),
          max: Math.max(...validPrices),
        }
      : null;

  return (
    <main className="min-h-screen flex-1 bg-slate-50">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Market intelligence
          </p>

          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Research competing Etsy listings.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Explore products in your niche and compare their available prices,
            shop identifiers, tags, and listing engagement signals.
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-8 flex max-w-3xl flex-col gap-3 sm:flex-row"
          >
            <label className="flex-1">
              <span className="sr-only">Competitor niche</span>
              <input
                type="search"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="e.g. handmade ceramic mugs"
                required
                maxLength={200}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-4 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-300"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-indigo-500 px-6 py-4 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Researching..." : "Research competitors"}
            </button>
          </form>

          <p className="mt-3 text-xs leading-5 text-slate-400">
            This page inspects up to 10 listings returned by your existing Etsy
            integration. It does not crawl every competing shop.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800"
          >
            <p className="font-semibold">Research failed</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {loading && (
          <div role="status" className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-slate-900">
              Loading competitor listings...
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Waiting for the Etsy API response.
            </p>
          </div>
        )}

        {searched && !loading && !error && (
          <>
            <div className="mb-7">
              <h2 className="text-2xl font-bold text-slate-950">
                Results for &quot;{searchedKeyword}&quot;
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Review the available data below. A shop ID identifies a shop
                in the returned records; it does not by itself establish
                competitor performance.
              </p>
            </div>

            {listings.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <h3 className="font-semibold text-slate-950">
                  No listings returned
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Try a broader keyword or a different product phrase.
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  <article className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Listings returned</p>
                    <p className="mt-3 text-3xl font-bold text-slate-950">
                      {listings.length}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Current search sample
                    </p>
                  </article>

                  <article className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Distinct shops</p>
                    <p className="mt-3 text-3xl font-bold text-slate-950">
                      {shops.size}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Based on returned shop IDs
                    </p>
                  </article>

                  <article className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Average listed price</p>
                    <p className="mt-3 text-2xl font-bold text-slate-950">
                      {averagePrice === null
                        ? "N/A"
                        : `${currencies.values().next().value || ""}${currencies.size ? " " : ""}${averagePrice.toFixed(2)}`}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {sameCurrency
                        ? `Calculated from ${validPrices.length} priced listing(s)`
                        : "Not calculated: mixed currencies"}
                    </p>
                  </article>

                  <article className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Listed price range</p>
                    <p className="mt-3 text-xl font-bold text-slate-950">
                      {priceRange === null || !sameCurrency
                        ? "N/A"
                        : `${priceRange.min.toFixed(2)} – ${priceRange.max.toFixed(2)}`}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {priceRange && sameCurrency
                        ? "Same currency only"
                        : "Insufficient comparable price data"}
                    </p>
                  </article>
                </div>

                <section className="mt-9 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div>
                      <h3 className="text-xl font-bold text-slate-950">
                        Competitor listing comparison
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Sort the returned listings to inspect the available
                        fields.
                      </p>
                    </div>

                    <label className="flex items-center gap-3 text-sm text-slate-600">
                      Sort by
                      <select
                        value={sortBy}
                        onChange={(event) => setSortBy(event.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
                      >
                        <option value="favorites">Favorites</option>
                        <option value="price-asc">Price: low to high</option>
                        <option value="price-desc">Price: high to low</option>
                        <option value="title">Title: A to Z</option>
                      </select>
                    </label>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-5 py-4 font-semibold">Listing</th>
                          <th className="px-5 py-4 font-semibold">Shop ID</th>
                          <th className="px-5 py-4 font-semibold">Price</th>
                          <th className="px-5 py-4 font-semibold">Favorites</th>
                          <th className="px-5 py-4 font-semibold">Views</th>
                          <th className="px-5 py-4 font-semibold">Tags</th>
                          <th className="px-5 py-4 font-semibold">Link</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {sortedListings.map((listing, index) => (
                          <tr
                            key={String(
                              listing.listingId ??
                                `${listing.shopId ?? "shop"}-${index}`
                            )}
                            className="align-top hover:bg-slate-50"
                          >
                            <td className="max-w-xs px-5 py-4">
                              <p className="line-clamp-3 font-semibold leading-6 text-slate-900">
                                {listing.title || "Untitled listing"}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                ID: {listing.listingId ?? "N/A"}
                              </p>
                            </td>
                            <td className="px-5 py-4 text-slate-600">
                              {listing.shopId ?? "N/A"}
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-900">
                              {formatPrice(listing)}
                            </td>
                            <td className="px-5 py-4 text-slate-600">
                              {listing.favorites ?? "N/A"}
                            </td>
                            <td className="px-5 py-4 text-slate-600">
                              {listing.views ?? "N/A"}
                            </td>
                            <td className="max-w-xs px-5 py-4 text-slate-600">
                              {getTags(listing.tags).slice(0, 4).join(", ") ||
                                "N/A"}
                            </td>
                            <td className="px-5 py-4">
                              {validEtsyUrl(listing.url) ? (
                                <a
                                  href={listing.url!}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="whitespace-nowrap font-semibold text-indigo-700 hover:text-indigo-900"
                                >
                                  View listing ↗
                                </a>
                              ) : (
                                <span className="text-slate-400">N/A</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <h3 className="font-semibold text-amber-950">
                    How to interpret these results
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm leading-6 text-amber-900">
                    <li>
                      • Favorites and views are engagement indicators where
                      provided, not verified sales.
                    </li>
                    <li>
                      • Listed prices do not include a full cost, fee, shipping,
                      or profit calculation.
                    </li>
                    <li>
                      • This sample is limited to the results returned by the
                      current API request; it may not represent the entire niche.
                    </li>
                  </ul>
                </div>
              </>
            )}
          </>
        )}

        {!searched && !loading && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-xl font-bold text-slate-950">
              Start researching a niche
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
              Try &quot;wooden wall decor&quot;, &quot;ceramic mugs&quot;, or
              another product category. The page will compare the listing
              records actually returned by Etsy.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
