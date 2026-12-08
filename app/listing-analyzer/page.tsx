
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
  quantity?: number | null;
  favorites?: number | null;
  views?: number | null;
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

  throw new Error(
    "Could not find the listing array in the API response."
  );
}

function toList(value: string[] | string | null | undefined): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => item.trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    return value.split(/[,|]/).map((item) => item.trim()).filter(Boolean);
  }

  return [];
}

function priceText(listing: Listing) {
  if (listing.price === null || listing.price === undefined || listing.price === "") {
    return "Not available";
  }

  const price = Number(listing.price);

  if (!Number.isFinite(price)) return "Not available";

  return `${listing.currency ? `${listing.currency} ` : ""}${price.toFixed(2)}`;
}

function CheckItem({
  label,
  detail,
  passed,
}: {
  label: string;
  detail: string;
  passed: boolean | null;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-slate-100 py-4 last:border-0">
      <span
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          passed === true
            ? "bg-emerald-100 text-emerald-700"
            : passed === false
              ? "bg-amber-100 text-amber-700"
              : "bg-slate-100 text-slate-500"
        }`}
        aria-hidden="true"
      >
        {passed === true ? "✓" : passed === false ? "!" : "—"}
      </span>
      <div>
        <p className="font-semibold text-slate-900">{label}</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">{detail}</p>
      </div>
    </div>
  );
}

export default function ListingAnalyzerPage() {
  const [keyword, setKeyword] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = keyword.trim();

    if (!query) {
      setError("Enter a product keyword to find listings to analyze.");
      return;
    }

    setLoading(true);
    setError("");
    setSearched(true);
    setListings([]);
    setSelectedIndex(0);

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
            : "The Etsy search request failed.";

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

  const listing = listings[selectedIndex];

  const title = listing?.title?.trim() ?? "";
  const description = listing?.description?.trim() ?? "";
  const tags = toList(listing?.tags);
  const materials = toList(listing?.materials);
  const validPrice =
    listing?.price !== null &&
    listing?.price !== undefined &&
    listing?.price !== "" &&
    Number.isFinite(Number(listing?.price));

  const checks = listing
    ? [
        {
          label: "Title is available",
          detail: title
            ? `The title contains ${title.length} characters.`
            : "No usable title was returned for this listing.",
          passed: Boolean(title),
        },
        {
          label: "Title length",
          detail: title
            ? title.length <= 140
              ? "The title is within 140 characters. This is a basic length check, not an Etsy ranking assessment."
              : `The title has ${title.length} characters. Review whether it can be made more concise.`
            : "A title-length check is not possible without a title.",
          passed: title ? title.length <= 140 : null,
        },
        {
          label: "Description is available",
          detail: description
            ? `The returned description contains ${description.length} characters.`
            : "No usable description was returned.",
          passed: Boolean(description),
        },
        {
          label: "Tags are available",
          detail: tags.length
            ? `${tags.length} tag value(s) were returned. Review relevance and wording manually.`
            : "No tags were returned. Confirm whether the API provides tags for this listing.",
          passed: tags.length > 0,
        },
        {
          label: "Price is available",
          detail: validPrice
            ? `Returned price: ${priceText(listing)}. This is not a profitability assessment.`
            : "A numeric listing price was not returned.",
          passed: validPrice,
        },
        {
          label: "Materials are available",
          detail: materials.length
            ? `${materials.length} material value(s) were returned. Check that they accurately describe the product.`
            : "No material values were returned. This may not be necessary for every product.",
          passed: materials.length > 0,
        },
        {
          label: "Etsy listing link",
          detail:
            listing.url &&
            /^https:\/\/(www\.)?etsy\.com\//i.test(listing.url)
              ? "A URL on Etsy's website was returned."
              : "A usable Etsy listing URL was not returned.",
          passed: Boolean(
            listing.url &&
              /^https:\/\/(www\.)?etsy\.com\//i.test(listing.url)
          ),
        },
      ]
    : [];

  const passedChecks = checks.filter((check) => check.passed === true).length;

  return (
    <main className="min-h-screen flex-1 bg-slate-50">
      <section className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Listing optimization
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Analyze listing details and identify gaps.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Search for a product, choose one of the returned Etsy listings,
            and review its available content and metadata.
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-8 flex max-w-3xl flex-col gap-3 sm:flex-row"
          >
            <label className="flex-1">
              <span className="sr-only">Product keyword</span>
              <input
                type="search"
                required
                maxLength={200}
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="e.g. personalized wooden sign"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-4 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-300"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-indigo-500 px-6 py-4 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-60"
            >
              {loading ? "Searching..." : "Find listings"}
            </button>
          </form>
          <p className="mt-3 text-xs leading-5 text-slate-400">
            This version analyzes listings returned by a keyword search. Direct
            URL lookup and automated SEO scoring are not implemented.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
        {error && (
          <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading && (
          <div role="status" className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-slate-900">
              Retrieving Etsy listings...
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Waiting for the existing API integration.
            </p>
          </div>
        )}

        {!loading && searched && !error && listings.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No listings returned
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Try a broader product keyword.
            </p>
          </div>
        )}

        {!loading && listings.length > 0 && listing && (
          <>
            <div className="grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-xl font-bold text-slate-950">
                  Select a listing
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Choose a result to inspect its available details.
                </p>

                <div className="mt-5 space-y-3">
                  {listings.map((item, index) => (
                    <button
                      type="button"
                      key={String(item.listingId ?? `${item.shopId ?? "shop"}-${index}`)}
                      onClick={() => setSelectedIndex(index)}
                      className={`w-full rounded-xl border p-4 text-left transition ${
                        index === selectedIndex
                          ? "border-indigo-400 bg-indigo-50"
                          : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span className="block line-clamp-2 text-sm font-semibold leading-6 text-slate-900">
                        {item.title || "Untitled listing"}
                      </span>
                      <span className="mt-2 block text-sm text-slate-600">
                        {priceText(item)}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500">
                        Listing ID: {item.listingId ?? "Not available"}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <div className="space-y-6">
                <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="text-sm font-semibold text-indigo-600">
                        Listing review
                      </p>
                      <h2 className="mt-2 text-2xl font-bold leading-tight text-slate-950">
                        {title || "Untitled listing"}
                      </h2>
                      <p className="mt-3 text-sm text-slate-600">
                        Listing ID: {listing.listingId ?? "Not available"}
                        {" · "}
                        Shop ID: {listing.shopId ?? "Not available"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                      <p className="text-xs text-slate-500">Returned price</p>
                      <p className="mt-1 font-bold text-slate-950">
                        {priceText(listing)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-7 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Views</p>
                      <p className="mt-2 text-xl font-bold text-slate-950">
                        {listing.views ?? "N/A"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Favorites</p>
                      <p className="mt-2 text-xl font-bold text-slate-950">
                        {listing.favorites ?? "N/A"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Quantity</p>
                      <p className="mt-2 text-xl font-bold text-slate-950">
                        {listing.quantity ?? "N/A"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-7">
                    <h3 className="font-semibold text-slate-950">
                      Description
                    </h3>
                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                      {description || "No description was returned."}
                    </p>
                  </div>

                  <div className="mt-7">
                    <h3 className="font-semibold text-slate-950">
                      Listing tags
                    </h3>
                    {tags.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {tags.map((tag) => (
                          <span key={tag} className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs text-indigo-800">
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-slate-500">
                        No tags were returned.
                      </p>
                    )}
                  </div>

                  <div className="mt-7">
                    <h3 className="font-semibold text-slate-950">
                      Materials
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {materials.length > 0
                        ? materials.join(", ")
                        : "No materials were returned."}
                    </p>
                  </div>

                  {listing.url &&
                    /^https:\/\/(www\.)?etsy\.com\//i.test(listing.url) && (
                      <a
                        href={listing.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-7 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                      >
                        Open listing on Etsy ↗
                      </a>
                    )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-slate-950">
                        Content checklist
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        Basic checks based only on the fields returned by the API.
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                      <p className="text-xs text-slate-500">Checks passed</p>
                      <p className="mt-1 text-xl font-bold text-slate-950">
                        {passedChecks} / {checks.length}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    {checks.map((check) => (
                      <CheckItem
                        key={check.label}
                        label={check.label}
                        detail={check.detail}
                        passed={check.passed}
                      />
                    ))}
                  </div>

                  <p className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-6 text-amber-900">
                    This checklist is not an Etsy SEO score or a ranking
                    prediction. A missing field may reflect API availability
                    rather than a problem with the seller's listing.
                  </p>
                </section>
              </div>
            </div>
          </>
        )}

        {!searched && !loading && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-xl font-bold text-slate-950">
              Choose a product to begin
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
              Search for a phrase such as &quot;wooden wall decor&quot; or
              &quot;personalized gift&quot;. Then choose one of the returned
              listings to inspect its content.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
