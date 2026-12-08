
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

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
  updatedAt?: string | null;
  listingCreatedAt?: string | null;
};

function formatPrice(price: Listing["price"], currency?: string | null) {
  if (price === null || price === undefined || price === "") {
    return "Not available";
  }

  const amount = Number(price);

  if (!Number.isFinite(amount)) {
    return "Not available";
  }

  return `${currency ? `${currency} ` : ""}${amount.toFixed(2)}`;
}

function getListingId(listing: Listing) {
  return String(listing.listingId ?? "");
}

export default function DashboardPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/saved-listings", {
        method: "GET",
        cache: "no-store",
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "Unable to load saved listings.";

        throw new Error(message);
      }

      // Support common response shapes from the existing API.
      let records: unknown = data;

      if (typeof data === "object" && data !== null) {
        if ("listings" in data) {
          records = data.listings;
        } else if ("data" in data) {
          records = data.data;
        } else if ("results" in data) {
          records = data.results;
        }
      }

      if (!Array.isArray(records)) {
        throw new Error(
          "The saved-listings API returned an unexpected response format."
        );
      }

      setListings(records as Listing[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while loading saved listings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const filteredListings = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return listings;

    return listings.filter((listing) => {
      const searchableText = [
        listing.title,
        listing.listingId,
        listing.shopId,
        listing.description,
        listing.url,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [listings, search]);

  const statistics = useMemo(() => {
    const shopIds = new Set(
      listings
        .map((listing) => listing.shopId)
        .filter(
          (shopId) =>
            shopId !== undefined &&
            shopId !== null &&
            String(shopId).length > 0
        )
        .map(String)
    );

    const pricedListings = listings.filter((listing) => {
      if (listing.price === null || listing.price === undefined || listing.price === "") {
        return false;
      }

      return Number.isFinite(Number(listing.price));
    }).length;

    return [
      {
        label: "Saved listings",
        value: listings.length.toLocaleString(),
        description: "Records returned by your database API",
      },
      {
        label: "Unique shops",
        value: shopIds.size.toLocaleString(),
        description: "Distinct shop IDs in saved records",
      },
      {
        label: "Listings with prices",
        value: pricedListings.toLocaleString(),
        description: "Saved records with a numeric price",
      },
    ];
  }, [listings]);

  return (
    <main className="min-h-screen flex-1 bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
                Workspace
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Research Dashboard
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
                Review your saved Etsy listing records and find previously
                collected product information.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void loadListings()}
                disabled={loading}
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Refreshing..." : "Refresh saved listings"}
              </button>

              <Link
                href="/product-research"
                className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Research Etsy live →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        {error && (
          <div
            role="alert"
            className="mb-7 rounded-2xl border border-red-200 bg-red-50 p-5"
          >
            <h2 className="font-semibold text-red-900">
              Could not load saved listings
            </h2>
            <p className="mt-2 text-sm leading-6 text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => void loadListings()}
              className="mt-4 text-sm font-semibold text-red-900 underline"
            >
              Try again
            </button>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {statistics.map((statistic) => (
            <article
              key={statistic.label}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <p className="text-sm font-medium text-slate-500">
                {statistic.label}
              </p>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
                {loading ? "—" : statistic.value}
              </p>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                {statistic.description}
              </p>
            </article>
          ))}
        </div>

        <section className="mt-9 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <h2 className="text-xl font-bold text-slate-950">
                Saved listings
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search records retrieved from your database.
              </p>
            </div>

            <label className="w-full sm:max-w-sm">
              <span className="sr-only">Search saved listings</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title, listing ID, or shop ID..."
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </div>

          {loading ? (
            <div className="p-10 text-center">
              <p className="font-medium text-slate-700">
                Loading saved listings...
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Retrieving records from your existing API.
              </p>
            </div>
          ) : error ? (
            <div className="p-10 text-center text-sm text-slate-500">
              The listing table is unavailable until the database request
              succeeds.
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="p-10 text-center">
              <h3 className="font-semibold text-slate-900">
                {listings.length === 0
                  ? "No saved listings found"
                  : "No matching listings"}
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
                {listings.length === 0
                  ? "Run a product search and use your existing save feature to collect listings in MySQL."
                  : "Try a different keyword, listing ID, or shop ID."}
              </p>
              {listings.length === 0 && (
                <Link
                  href="/product-research"
                  className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Start product research
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 px-5 py-3 text-xs text-slate-500 sm:px-6">
                Showing {filteredListings.length.toLocaleString()} of{" "}
                {listings.length.toLocaleString()} saved records
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold sm:px-6">
                        Listing
                      </th>
                      <th className="px-5 py-4 font-semibold">Listing ID</th>
                      <th className="px-5 py-4 font-semibold">Shop ID</th>
                      <th className="px-5 py-4 font-semibold">Price</th>
                      <th className="px-5 py-4 font-semibold">Favorites</th>
                      <th className="px-5 py-4 font-semibold">Link</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredListings.map((listing, index) => (
                      <tr
                        key={getListingId(listing) || `${listing.shopId ?? "shop"}-${index}`}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="max-w-xs px-5 py-4 sm:px-6">
                          <p className="line-clamp-2 font-semibold text-slate-900">
                            {listing.title || "Untitled listing"}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {listing.listingId ?? "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {listing.shopId ?? "—"}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                          {formatPrice(listing.price, listing.currency)}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {listing.favorites ?? "—"}
                        </td>
                        <td className="px-5 py-4">
                          {listing.url &&
                          /^https:\/\/(www\.)?etsy\.com\//i.test(listing.url) ? (
                            <a
                              href={listing.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-indigo-700 hover:text-indigo-900"
                            >
                              View listing ↗
                            </a>
                          ) : (
                            <span className="text-slate-400">Unavailable</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <p className="mt-5 text-xs leading-5 text-slate-500">
          These statistics describe the records returned by your saved-listings
          API. They are not estimates of Etsy sales, revenue, or total market
          demand.
        </p>
      </section>
    </main>
  );
}
