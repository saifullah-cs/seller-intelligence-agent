
"use client";

import { useMemo, useState, type FormEvent } from "react";

type Listing = {
  listingId?: string | number;
  shopId?: string | number;
  title?: string | null;
  description?: string | null;
  url?: string | null;
  price?: string | number | { amount?: string | number; value?: string | number; currency?: string } | null;
  currency?: string | null;
  tags?: string[] | string | null;
  views?: number | null;
  favorites?: number | null;
  quantity?: number | null;
};

type PriceInfo = {
  amount: number;
  currency: string;
};

function extractListings(payload: unknown): Listing[] {
  if (Array.isArray(payload)) return payload as Listing[];

  if (!payload || typeof payload !== "object") {
    throw new Error("The API returned an unexpected response.");
  }

  const object = payload as Record<string, unknown>;

  if (object.success === false) {
    throw new Error(
      typeof object.error === "string"
        ? object.error
        : "The Etsy request failed."
    );
  }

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

  if (object.success === true) return [];

  throw new Error("Could not identify listings in the API response.");
}

function getPrice(listing: Listing): PriceInfo | null {
  const raw = listing.price;
  let amount: number;
  let currency = listing.currency || "";

  if (raw === null || raw === undefined || raw === "") return null;

  if (typeof raw === "object") {
    const rawAmount = raw.amount ?? raw.value;
    if (rawAmount === undefined || rawAmount === null || rawAmount === "") {
      return null;
    }
    amount = Number(rawAmount);
    currency = raw.currency || currency;
  } else {
    amount = Number(raw);
  }

  if (!Number.isFinite(amount)) return null;
  return { amount, currency };
}

function getTags(value: Listing["tags"]): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((tag): tag is string => typeof tag === "string")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value.split(/[,|]/).map((tag) => tag.trim()).filter(Boolean);
  }

  return [];
}

function validMetric(value: number | null | undefined): number | null {
  return value !== null && value !== undefined && Number.isFinite(value)
    ? value
    : null;
}

function formatNumber(value: number | null | undefined): string {
  const valid = validMetric(value);
  return valid === null ? "Not available" : valid.toLocaleString();
}

function formatPrice(price: PriceInfo | null): string {
  if (!price) return "Not available";

  return `${price.currency ? `${price.currency} ` : ""}${price.amount.toFixed(2)}`;
}

function safeEtsyUrl(url?: string | null): boolean {
  return Boolean(url && /^https:\/\/(www\.)?etsy\.com\//i.test(url));
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

export default function MarketAnalysisPage() {
  const [keyword, setKeyword] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [searchedKeyword, setSearchedKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = keyword.trim();

    if (!query) {
      setError("Enter a keyword to analyze.");
      return;
    }

    setLoading(true);
    setError("");
    setListings([]);
    setSearchedKeyword(query);
    setSearched(true);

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
            : `The Etsy request failed (HTTP ${response.status}).`;

        throw new Error(message);
      }

      setListings(extractListings(payload));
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

  const analysis = useMemo(() => {
    const prices = listings
      .map((listing) => getPrice(listing))
      .filter((price): price is PriceInfo => price !== null);

    const currencies = new Set(prices.map((price) => price.currency));
    const sameCurrency = currencies.size <= 1;
    const amounts = prices.map((price) => price.amount);

    const average =
      amounts.length > 0 && sameCurrency
        ? amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length
        : null;

    const medianPrice =
      sameCurrency && amounts.length > 0 ? median(amounts) : null;

    const shops = new Set(
      listings
        .map((listing) => listing.shopId)
        .filter((shopId) => shopId !== null && shopId !== undefined)
        .map(String)
    );

    const listingsWithFavorites = listings.filter(
      (listing) => validMetric(listing.favorites) !== null
    );

    const listingsWithViews = listings.filter(
      (listing) => validMetric(listing.views) !== null
    );

    const favoritesTotal = listingsWithFavorites.reduce(
      (sum, listing) => sum + (listing.favorites as number),
      0
    );

    const viewsTotal = listingsWithViews.reduce(
      (sum, listing) => sum + (listing.views as number),
      0
    );

    const tagCounts = new Map<string, number>();

    for (const listing of listings) {
      const uniqueListingTags = new Set(
        getTags(listing.tags).map((tag) => tag.toLowerCase())
      );

      for (const tag of uniqueListingTags) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }
    }

    const popularTags = [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10);

    const pricedListings = listings
      .map((listing) => ({ listing, price: getPrice(listing) }))
      .filter(
        (
          item
        ): item is { listing: Listing; price: PriceInfo } =>
          item.price !== null
      );

    const pricesComparable =
      sameCurrency && pricedListings.length > 0;

    const cheapest =
      pricesComparable
        ? [...pricedListings].sort(
            (a, b) => a.price.amount - b.price.amount
          )[0]
        : null;

    const mostExpensive =
      pricesComparable
        ? [...pricedListings].sort(
            (a, b) => b.price.amount - a.price.amount
          )[0]
        : null;

    const maxTagCount = Math.max(1, ...popularTags.map((tag) => tag[1]));

    return {
      prices,
      currencies,
      average,
      medianPrice,
      sameCurrency,
      shopsCount: shops.size,
      listingsWithFavorites: listingsWithFavorites.length,
      listingsWithViews: listingsWithViews.length,
      favoritesTotal,
      viewsTotal,
      popularTags,
      maxTagCount,
      cheapest,
      mostExpensive,
    };
  }, [listings]);

  const currencyLabel =
    analysis.currencies.size === 1
      ? [...analysis.currencies][0]
      : "";

  return (
    <main className="min-h-screen flex-1 bg-slate-50">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Marketplace insights
          </p>

          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Understand a niche with real listing data.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Explore listed prices, shop coverage, available engagement
            indicators, and recurring tags in the Etsy listings returned for
            your keyword.
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-8 flex max-w-3xl flex-col gap-3 sm:flex-row"
          >
            <label className="flex-1">
              <span className="sr-only">Keyword to analyze</span>
              <input
                type="search"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="e.g. ceramic coffee mug"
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
              {loading ? "Analyzing..." : "Analyze market"}
            </button>
          </form>

          <p className="mt-3 text-xs leading-5 text-slate-400">
            Analysis is based on up to 10 returned listings, not all Etsy
            listings for the keyword.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-900"
          >
            {error}
          </div>
        )}

        {loading && (
          <div
            role="status"
            className="rounded-2xl border border-slate-200 bg-white p-10 text-center"
          >
            <p className="font-semibold text-slate-900">
              Analyzing returned listings...
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Waiting for the existing Etsy API route.
            </p>
          </div>
        )}

        {!searched && !loading && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-xl font-bold text-slate-950">
              Start with a product keyword
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
              Search a product niche to calculate insights from the listings
              returned by your API.
            </p>
          </div>
        )}

        {searched && !loading && !error && listings.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="font-bold text-slate-950">No listings returned</h2>
            <p className="mt-2 text-sm text-slate-600">
              Try another keyword and search again.
            </p>
          </div>
        )}

        {listings.length > 0 && !loading && (
          <>
            <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-medium text-indigo-700">
                  Market sample
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-950">
                  Results for “{searchedKeyword}”
                </h2>
              </div>
              <p className="text-sm text-slate-500">
                {listings.length} listing{listings.length === 1 ? "" : "s"} returned
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <article className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-sm text-slate-500">Listings analyzed</p>
                <p className="mt-3 text-3xl font-bold text-slate-950">
                  {listings.length}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Records returned by the API
                </p>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-sm text-slate-500">Distinct shops</p>
                <p className="mt-3 text-3xl font-bold text-slate-950">
                  {analysis.shopsCount}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Based on available shop IDs
                </p>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-sm text-slate-500">Average listed price</p>
                <p className="mt-3 text-2xl font-bold text-slate-950">
                  {analysis.average === null
                    ? "Not available"
                    : `${currencyLabel ? `${currencyLabel} ` : ""}${analysis.average.toFixed(2)}`}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {analysis.prices.length} listings with usable prices
                </p>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-sm text-slate-500">Median listed price</p>
                <p className="mt-3 text-2xl font-bold text-slate-950">
                  {analysis.medianPrice === null
                    ? "Not available"
                    : `${currencyLabel ? `${currencyLabel} ` : ""}${analysis.medianPrice.toFixed(2)}`}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Not calculated across mixed currencies
                </p>
              </article>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-xl font-bold text-slate-950">
                  Listed price range
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Shows the lowest and highest listed prices among listings
                  with numeric prices in a compatible currency.
                </p>

                {analysis.cheapest && analysis.mostExpensive ? (
                  <div className="mt-6 space-y-5">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm text-slate-600">
                          Lowest listed price
                        </span>
                        <span className="font-bold text-slate-950">
                          {formatPrice(analysis.cheapest.price)}
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full w-1/3 rounded-full bg-indigo-400" />
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                        {analysis.cheapest.listing.title || "Untitled listing"}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm text-slate-600">
                          Highest listed price
                        </span>
                        <span className="font-bold text-slate-950">
                          {formatPrice(analysis.mostExpensive.price)}
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full w-full rounded-full bg-indigo-600" />
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                        {analysis.mostExpensive.listing.title || "Untitled listing"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    A price range cannot be calculated from the available
                    price data or currencies.
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-xl font-bold text-slate-950">
                  Available engagement indicators
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Totals for the listings where the API returned numeric
                  favorites or views.
                </p>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">Favorites total</p>
                    <p className="mt-2 text-2xl font-bold text-slate-950">
                      {formatNumber(analysis.favoritesTotal)}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Available on {analysis.listingsWithFavorites} of{" "}
                      {listings.length} listings
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">Views total</p>
                    <p className="mt-2 text-2xl font-bold text-slate-950">
                      {formatNumber(analysis.viewsTotal)}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Available on {analysis.listingsWithViews} of{" "}
                      {listings.length} listings
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  These are totals of returned values only. They are not sales,
                  conversion rates, or verified demand measurements.
                </p>
              </section>
            </div>

            <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <h2 className="text-xl font-bold text-slate-950">
                  Recurring listing tags
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Tags are ranked by how many listings in this sample contain
                  each tag. This is not Etsy keyword search volume.
                </p>
              </div>

              {analysis.popularTags.length > 0 ? (
                <div className="mt-6 space-y-4">
                  {analysis.popularTags.map(([tag, count]) => (
                    <div key={tag}>
                      <div className="mb-2 flex items-center justify-between gap-4">
                        <span className="break-words text-sm font-medium text-slate-800">
                          {tag}
                        </span>
                        <span className="shrink-0 text-xs text-slate-500">
                          {count} of {listings.length} listings
                        </span>
                      </div>
                      <div
                        className="h-2 overflow-hidden rounded-full bg-slate-100"
                        role="img"
                        aria-label={`${tag}: present in ${count} of ${listings.length} listings`}
                      >
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{
                            width: `${(count / analysis.maxTagCount) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                  No tags were included in the returned listing data.
                </p>
              )}
            </section>

            <section className="mt-8">
              <h2 className="text-xl font-bold text-slate-950">
                Listings included in this analysis
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {listings.map((listing, index) => (
                  <article
                    key={String(listing.listingId ?? `${listing.shopId ?? "shop"}-${index}`)}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Listing {index + 1}
                    </p>
                    <h3 className="mt-2 line-clamp-3 font-semibold leading-6 text-slate-950">
                      {listing.title || "Untitled listing"}
                    </h3>
                    <p className="mt-3 text-lg font-bold text-indigo-700">
                      {formatPrice(getPrice(listing))}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Favorites</p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {formatNumber(listing.favorites)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Views</p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {formatNumber(listing.views)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-slate-500">
                      Shop ID: {listing.shopId ?? "Not available"}
                    </p>
                    {safeEtsyUrl(listing.url) && (
                      <a
                        href={listing.url!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex text-sm font-semibold text-indigo-700 hover:text-indigo-900"
                      >
                        Open on Etsy ↗
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </section>

            <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="font-semibold text-amber-950">
                How to interpret these insights
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-amber-900">
                <li>
                  The analysis covers only the listings returned for this
                  keyword and request limit.
                </li>
                <li>
                  Listed price is not seller revenue or profit; shipping,
                  expenses, and production costs are not accounted for.
                </li>
                <li>
                  Favorites, views, and repeated tags are indicators from the
                  sample, not proof of sales or overall market demand.
                </li>
              </ul>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
