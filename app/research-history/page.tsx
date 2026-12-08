
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type SavedListing = {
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
  language?: string | null;
  listingCreatedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

function extractListings(payload: unknown): SavedListing[] {
  if (Array.isArray(payload)) return payload as SavedListing[];

  if (!payload || typeof payload !== "object") {
    throw new Error("The server returned an unexpected response.");
  }

  const object = payload as Record<string, unknown>;

  if (object.success === false) {
    throw new Error(
      typeof object.error === "string"
        ? object.error
        : "The server could not load saved listings."
    );
  }

  for (const key of ["listings", "data", "results", "items"]) {
    const value = object[key];

    if (Array.isArray(value)) return value as SavedListing[];

    if (value && typeof value === "object") {
      const nested = value as Record<string, unknown>;

      for (const nestedKey of ["listings", "results", "items"]) {
        if (Array.isArray(nested[nestedKey])) {
          return nested[nestedKey] as SavedListing[];
        }
      }
    }
  }

  if (object.success === true) return [];

  throw new Error("Could not find the saved listings in the server response.");
}

function formatDate(value?: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatNumber(value?: number | null): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }

  return value.toLocaleString();
}

function formatPrice(listing: SavedListing): string {
  if (
    listing.price === null ||
    listing.price === undefined ||
    listing.price === ""
  ) {
    return "Not available";
  }

  const amount = Number(listing.price);

  if (!Number.isFinite(amount)) return String(listing.price);

  return `${listing.currency ? `${listing.currency} ` : ""}${amount.toFixed(2)}`;
}

function safeEtsyUrl(url?: string | null): boolean {
  return Boolean(url && /^https:\/\/(www\.)?etsy\.com\//i.test(url));
}

function getListingId(listing: SavedListing): string {
  return String(listing.listingId ?? "");
}

export default function ResearchHistoryPage() {
  const [listings, setListings] = useState<SavedListing[]>([]);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/saved-listings", {
        cache: "no-store",
      });

      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : `Could not load saved listings (HTTP ${response.status}).`;

        throw new Error(message);
      }

      const data = extractListings(payload);
      setListings(data);
      setLastLoaded(new Date());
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
    const term = search.trim().toLowerCase();

    const filtered = listings.filter((listing) => {
      if (!term) return true;

      const searchable = [
        listing.title,
        listing.listingId,
        listing.shopId,
        listing.description,
        listing.url,
        listing.currency,
        listing.language,
        ...(Array.isArray(listing.tags)
          ? listing.tags
          : [listing.tags ?? ""]),
        ...(Array.isArray(listing.materials)
          ? listing.materials
          : [listing.materials ?? ""]),
      ]
        .filter((value) => value !== null && value !== undefined)
        .join(" ")
        .toLowerCase();

      return searchable.includes(term);
    });

    return filtered.sort((a, b) => {
      if (sortBy === "title") {
        return (a.title ?? "").localeCompare(b.title ?? "");
      }

      if (sortBy === "price-low" || sortBy === "price-high") {
        const aPrice = Number(a.price);
        const bPrice = Number(b.price);
        const aValid = a.price != null && a.price !== "" && Number.isFinite(aPrice);
        const bValid = b.price != null && b.price !== "" && Number.isFinite(bPrice);

        if (!aValid && !bValid) return 0;
        if (!aValid) return 1;
        if (!bValid) return -1;

        return sortBy === "price-low"
          ? aPrice - bPrice
          : bPrice - aPrice;
      }

      const aDate = new Date(a.updatedAt ?? a.createdAt ?? 0).getTime();
      const bDate = new Date(b.updatedAt ?? b.createdAt ?? 0).getTime();

      return sortBy === "oldest" ? aDate - bDate : bDate - aDate;
    });
  }, [listings, search, sortBy]);

  const uniqueShops = new Set(
    listings
      .map((listing) => listing.shopId)
      .filter((shopId) => shopId !== null && shopId !== undefined)
      .map(String)
  ).size;

  const pricedCount = listings.filter(
    (listing) =>
      listing.price !== null &&
      listing.price !== undefined &&
      listing.price !== "" &&
      Number.isFinite(Number(listing.price))
  ).length;

  return (
    <main className="min-h-screen flex-1 bg-slate-50">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Saved research data
          </p>

          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
                Research History
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
                Review, search, and sort Etsy listings previously saved to your
                Seller Intelligence Agent database.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadListings()}
              disabled={loading}
              className="shrink-0 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Refreshing..." : "Refresh records"}
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4"
          >
            <p className="font-semibold text-red-900">
              Could not load research records
            </p>
            <p className="mt-1 break-words text-sm leading-6 text-red-800">
              {error}
            </p>
            <button
              type="button"
              onClick={() => void loadListings()}
              className="mt-3 rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-900 hover:bg-red-100"
            >
              Try again
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Saved listings</p>
            <p className="mt-3 text-3xl font-bold text-slate-950">
              {loading && listings.length === 0 ? "—" : listings.length.toLocaleString()}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Records returned by your database API
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Distinct shops</p>
            <p className="mt-3 text-3xl font-bold text-slate-950">
              {loading && listings.length === 0 ? "—" : uniqueShops.toLocaleString()}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Based on available shop IDs
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Listings with prices</p>
            <p className="mt-3 text-3xl font-bold text-slate-950">
              {loading && listings.length === 0 ? "—" : pricedCount.toLocaleString()}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Price field contains a numeric value
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Matching records</p>
            <p className="mt-3 text-3xl font-bold text-slate-950">
              {filteredListings.length.toLocaleString()}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              After applying your search
            </p>
          </article>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1">
              <label
                htmlFor="history-search"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Search saved listings
              </label>
              <input
                id="history-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title, listing ID, shop ID, tag..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="lg:w-56">
              <label
                htmlFor="history-sort"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Sort records
              </label>
              <select
                id="history-sort"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-indigo-500"
              >
                <option value="newest">Recently updated first</option>
                <option value="oldest">Oldest updated first</option>
                <option value="title">Title A–Z</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Showing {filteredListings.length.toLocaleString()} of{" "}
              {listings.length.toLocaleString()} loaded records
            </p>
            <p>
              {lastLoaded
                ? `Last refreshed: ${lastLoaded.toLocaleTimeString()}`
                : "Waiting for the first load"}
            </p>
          </div>
        </section>

        {loading && listings.length === 0 && (
          <div role="status" className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-slate-900">
              Loading saved records...
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Connecting to your existing saved-listings endpoint.
            </p>
          </div>
        )}

        {!loading && !error && listings.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-xl font-bold text-slate-950">
              No saved listings found
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
              Save some listings from Product Research first. Then refresh this
              page to view the records returned by your database.
            </p>
            <a
              href="/product-research"
              className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Go to Product Research
            </a>
          </div>
        )}

        {filteredListings.length === 0 && listings.length > 0 && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="font-bold text-slate-950">
              No matching records
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Try a different search term or clear the search field.
            </p>
            <button
              type="button"
              onClick={() => setSearch("")}
              className="mt-4 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear search
            </button>
          </div>
        )}

        {filteredListings.length > 0 && (
          <section className="mt-6">
            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-5 py-4 font-semibold text-slate-700">
                      Listing
                    </th>
                    <th className="px-5 py-4 font-semibold text-slate-700">
                      Price
                    </th>
                    <th className="px-5 py-4 font-semibold text-slate-700">
                      Favorites
                    </th>
                    <th className="px-5 py-4 font-semibold text-slate-700">
                      Views
                    </th>
                    <th className="px-5 py-4 font-semibold text-slate-700">
                      Updated
                    </th>
                    <th className="px-5 py-4 font-semibold text-slate-700">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredListings.map((listing, index) => (
                    <tr
                      key={getListingId(listing) || `record-${index}`}
                      className="align-top hover:bg-slate-50"
                    >
                      <td className="max-w-sm px-5 py-4">
                        <p className="line-clamp-2 font-semibold leading-6 text-slate-900">
                          {listing.title || "Untitled listing"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Listing ID: {listing.listingId ?? "Unavailable"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Shop ID: {listing.shopId ?? "Unavailable"}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                        {formatPrice(listing)}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {formatNumber(listing.favorites)}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {formatNumber(listing.views)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatDate(listing.updatedAt ?? listing.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        {safeEtsyUrl(listing.url) ? (
                          <a
                            href={listing.url!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-indigo-700 hover:text-indigo-900"
                          >
                            View on Etsy ↗
                          </a>
                        ) : (
                          <span className="text-slate-400">No valid link</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 md:hidden">
              {filteredListings.map((listing, index) => (
                <article
                  key={getListingId(listing) || `mobile-record-${index}`}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <h2 className="font-semibold leading-6 text-slate-950">
                    {listing.title || "Untitled listing"}
                  </h2>

                  <p className="mt-2 text-lg font-bold text-indigo-700">
                    {formatPrice(listing)}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Favorites</p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {formatNumber(listing.favorites)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Views</p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {formatNumber(listing.views)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 break-all text-xs text-slate-500">
                    Listing ID: {listing.listingId ?? "Unavailable"}
                  </p>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    Shop ID: {listing.shopId ?? "Unavailable"}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Updated: {formatDate(listing.updatedAt ?? listing.createdAt)}
                  </p>

                  {safeEtsyUrl(listing.url) && (
                    <a
                      href={listing.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex rounded-lg border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
                    >
                      View on Etsy ↗
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        <p className="mt-6 text-xs leading-5 text-slate-500">
          Scope note: this page displays saved listing records, not a log of
          every keyword search. It does not invent search dates or claim that
          each database update represents a separate research session.
        </p>
      </section>
    </main>
  );
}
