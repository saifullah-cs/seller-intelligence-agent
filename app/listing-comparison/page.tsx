
"use client";

import { useState, type FormEvent } from "react";

type Listing = {
  listingId?: string | number;
  shopId?: string | number;
  title?: string | null;
  description?: string | null;
  url?: string | null;
  price?: string | number | null;
  currency?: string | null;
  tags?: string[] | string | null;
  materials?: string[] | string | null;
  views?: number | null;
  favorites?: number | null;
  quantity?: number | null;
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

  throw new Error("Could not identify listings in the API response.");
}

function toList(value: string[] | string | null | undefined): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value.split(/[,|]/).map((item) => item.trim()).filter(Boolean);
  }

  return [];
}

function priceValue(listing: Listing): number | null {
  if (
    listing.price === null ||
    listing.price === undefined ||
    listing.price === ""
  ) {
    return null;
  }

  const amount = Number(listing.price);
  return Number.isFinite(amount) ? amount : null;
}

function formatPrice(listing: Listing): string {
  const amount = priceValue(listing);

  if (amount === null) return "Not available";

  return `${listing.currency ? `${listing.currency} ` : ""}${amount.toFixed(2)}`;
}

function safeEtsyUrl(url?: string | null): boolean {
  return Boolean(url && /^https:\/\/(www\.)?etsy\.com\//i.test(url));
}

function formatNumber(value: number | null | undefined): string {
  return value === null || value === undefined
    ? "Not available"
    : Number.isFinite(value)
      ? value.toLocaleString()
      : "Not available";
}

export default function ListingComparisonPage() {
  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState<Listing[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = keyword.trim();

    if (!query) {
      setError("Enter a product keyword first.");
      return;
    }

    setLoading(true);
    setError("");
    setSearched(true);
    setResults([]);
    setSelectedIds([]);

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
            : "Could not retrieve Etsy listings.";

        throw new Error(message);
      }

      const listings = extractListings(payload);
      setResults(listings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setLoading(false);
    }
  }

  function toggleListing(listing: Listing, index: number) {
    const id = String(listing.listingId ?? `${listing.shopId ?? "shop"}-${index}`);

    setSelectedIds((current) => {
      if (current.includes(id)) {
        return current.filter((selectedId) => selectedId !== id);
      }

      if (current.length >= 4) {
        setError("You can compare up to four listings at a time.");
        return current;
      }

      setError("");
      return [...current, id];
    });
  }

  const selectedListings = selectedIds
    .map((id) =>
      results.findIndex(
        (listing, index) =>
          String(listing.listingId ?? `${listing.shopId ?? "shop"}-${index}`) === id
      )
    )
    .filter((index) => index >= 0)
    .map((index) => results[index]);

  const rows: { label: string; getValue: (listing: Listing) => string }[] = [
    {
      label: "Listing ID",
      getValue: (listing) => String(listing.listingId ?? "Not available"),
    },
    {
      label: "Shop ID",
      getValue: (listing) => String(listing.shopId ?? "Not available"),
    },
    {
      label: "Price",
      getValue: formatPrice,
    },
    {
      label: "Favorites",
      getValue: (listing) => formatNumber(listing.favorites),
    },
    {
      label: "Views",
      getValue: (listing) => formatNumber(listing.views),
    },
    {
      label: "Quantity",
      getValue: (listing) => formatNumber(listing.quantity),
    },
    {
      label: "Tags",
      getValue: (listing) => toList(listing.tags).join(", ") || "Not available",
    },
    {
      label: "Materials",
      getValue: (listing) =>
        toList(listing.materials).join(", ") || "Not available",
    },
    {
      label: "Description",
      getValue: (listing) =>
        listing.description?.trim() || "Not available",
    },
  ];

  const comparablePrices = selectedListings
    .map((listing) => ({
      listing,
      amount: priceValue(listing),
      currency: listing.currency || "",
    }))
    .filter(
      (item): item is { listing: Listing; amount: number; currency: string } =>
        item.amount !== null
    );

  const currencies = new Set(comparablePrices.map((item) => item.currency));
  const pricesComparable = currencies.size <= 1;

  const lowestPrice =
    pricesComparable && comparablePrices.length > 0
      ? Math.min(...comparablePrices.map((item) => item.amount))
      : null;

  const highestPrice =
    pricesComparable && comparablePrices.length > 0
      ? Math.max(...comparablePrices.map((item) => item.amount))
      : null;

  return (
    <main className="min-h-screen flex-1 bg-slate-50">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Product evaluation
          </p>

          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Compare Etsy listings side by side.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Find products in a niche, select up to four listings, and compare
            the listing information actually returned by Etsy.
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
                placeholder="e.g. personalized wooden signs"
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
              {loading ? "Searching..." : "Find listings"}
            </button>
          </form>

          <p className="mt-3 text-xs leading-5 text-slate-400">
            Up to 10 listings are requested per search. You choose which ones
            to compare.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
          >
            {error}
          </div>
        )}

        {loading && (
          <div role="status" className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-slate-900">
              Retrieving listings...
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Waiting for the Etsy API response.
            </p>
          </div>
        )}

        {searched && !loading && !error && results.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="font-bold text-slate-950">No listings found</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try a different product keyword.
            </p>
          </div>
        )}

        {results.length > 0 && !loading && (
          <>
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-950">
                    Select listings to compare
                  </h2>
                  <p className="mt-2 text-sm text-slate-600">
                    {selectedListings.length} of 4 selected. Select at least
                    two for a useful comparison.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  disabled={selectedIds.length === 0}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Clear selection
                </button>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((listing, index) => {
                  const id = String(
                    listing.listingId ?? `${listing.shopId ?? "shop"}-${index}`
                  );
                  const isSelected = selectedIds.includes(id);

                  return (
                    <label
                      key={id}
                      className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                        isSelected
                          ? "border-indigo-400 bg-indigo-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleListing(listing, index)}
                        disabled={!isSelected && selectedIds.length >= 4}
                        className="mt-1 h-4 w-4 accent-indigo-600"
                      />

                      <span className="min-w-0">
                        <span className="block line-clamp-3 text-sm font-semibold leading-6 text-slate-950">
                          {listing.title || "Untitled listing"}
                        </span>
                        <span className="mt-2 block text-sm text-indigo-700">
                          {formatPrice(listing)}
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          Shop ID: {listing.shopId ?? "Not available"}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>

            {selectedListings.length >= 2 && (
              <section className="mt-8">
                <h2 className="text-2xl font-bold text-slate-950">
                  Comparison table
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Values are shown as returned by the API. Missing information
                  is marked as unavailable.
                </p>

                <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full min-w-[650px] table-fixed text-left text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="w-36 px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:w-48 sm:px-6">
                          Attribute
                        </th>
                        {selectedListings.map((listing, index) => (
                          <th
                            key={String(listing.listingId ?? `${listing.shopId}-${index}`)}
                            className="min-w-48 px-4 py-4 align-top sm:px-6"
                          >
                            <p className="line-clamp-3 font-semibold leading-6 text-slate-900">
                              {listing.title || `Listing ${index + 1}`}
                            </p>
                            {safeEtsyUrl(listing.url) && (
                              <a
                                href={listing.url!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-block text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                              >
                                Open on Etsy ↗
                              </a>
                            )}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {rows.map((row) => (
                        <tr key={row.label} className="align-top">
                          <th className="bg-slate-50/70 px-4 py-4 text-xs font-semibold text-slate-700 sm:px-6">
                            {row.label}
                          </th>
                          {selectedListings.map((listing, index) => (
                            <td
                              key={String(listing.listingId ?? `${listing.shopId}-${index}`)}
                              className="break-words px-4 py-4 leading-6 text-slate-600 sm:px-6"
                            >
                              {row.getValue(listing)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <article className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">
                      Lowest listed price
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-950">
                      {lowestPrice === null
                        ? "Not available"
                        : `${currencies.values().next().value || ""}${currencies.size ? " " : ""}${lowestPrice.toFixed(2)}`}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      Compared only when returned prices use a compatible currency.
                    </p>
                  </article>

                  <article className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">
                      Highest listed price
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-950">
                      {highestPrice === null
                        ? "Not available"
                        : `${currencies.values().next().value || ""}${currencies.size ? " " : ""}${highestPrice.toFixed(2)}`}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      Listed prices alone do not establish product profitability.
                    </p>
                  </article>
                </div>
              </section>
            )}

            {selectedListings.length === 1 && (
              <p className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-900">
                Select one more listing to display the side-by-side comparison.
              </p>
            )}
          </>
        )}

        {!searched && !loading && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-xl font-bold text-slate-950">
              Compare products before making decisions
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
              Search a niche, select competing listings, and compare the data
              available for each product.
            </p>
          </div>
        )}

        <p className="mt-6 text-xs leading-5 text-slate-500">
          This comparison uses a limited sample of Etsy listings. Favorites,
          views, and listed prices are not verified sales, revenue, or profit.
        </p>
      </section>
    </main>
  );
}
