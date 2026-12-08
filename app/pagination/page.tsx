"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { NormalizedEtsyListing } from "@/types/etsy";

type PaginationMode = "traditional" | "infinite";

type ApiResponse = {
  success: boolean;
  keyword: string;
  limit: number;
  offset: number;
  totalMatchingListings: number;
  returnedListings: number;
  listings: NormalizedEtsyListing[];
  error?: string;
};

export default function PaginationPage() {
  const [searchInput, setSearchInput] = useState("wood");
  const [activeKeyword, setActiveKeyword] = useState("wood");

  const [mode, setMode] = useState<PaginationMode>("traditional");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const [listings, setListings] = useState<NormalizedEtsyListing[]>([]);
  const [totalListings, setTotalListings] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  const [error, setError] = useState("");

  const [searchKey, setSearchKey] = useState(0);

  const nextOffsetRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Calculate total pages
  const totalPages = Math.ceil(totalListings / pageSize);

  // --------------------------------------------------
  // FETCH INITIAL DATA / TRADITIONAL PAGINATION
  // --------------------------------------------------

  useEffect(() => {
    if (mode === "infinite" && page !== 1) {
      return;
    }

    let cancelled = false;

    async function fetchListings() {
      setIsLoading(true);
      setError("");

      if (mode === "infinite") {
        setListings([]);
        setTotalListings(0);
        setHasMore(false);
        nextOffsetRef.current = 0;
        loadingMoreRef.current = false;
        setIsLoadingMore(false);
      }

      try {
        const offset =
          mode === "traditional" ? (page - 1) * pageSize : 0;

        const response = await fetch(
          `/api/etsy-normalized?keyword=${encodeURIComponent(
            activeKeyword
          )}&limit=${pageSize}&offset=${offset}`
        );

        const data: ApiResponse = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Failed to fetch Etsy listings.");
        }

        if (cancelled) return;

        setTotalListings(data.totalMatchingListings);

        if (mode === "traditional") {
          setListings(data.listings);
        } else {
          setListings(data.listings);

          const nextOffset = data.offset + data.returnedListings;

          nextOffsetRef.current = nextOffset;

          setHasMore(
            data.returnedListings === pageSize &&
              nextOffset < 12000 &&
              nextOffset < data.totalMatchingListings
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while fetching listings."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchListings();

    return () => {
      cancelled = true;
    };
  }, [mode, page, pageSize, activeKeyword, searchKey]);

  // --------------------------------------------------
  // INFINITE SCROLL: LOAD NEXT BATCH
  // --------------------------------------------------

  const loadMore = useCallback(async () => {
    if (
      mode !== "infinite" ||
      !hasMore ||
      isLoading ||
      loadingMoreRef.current
    ) {
      return;
    }

    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    setError("");

    try {
      const offset = nextOffsetRef.current;

      const response = await fetch(
        `/api/etsy-normalized?keyword=${encodeURIComponent(
          activeKeyword
        )}&limit=${pageSize}&offset=${offset}`
      );

      const data: ApiResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to load more listings.");
      }

      setTotalListings(data.totalMatchingListings);

      setListings((previousListings) => {
        // Prevent duplicate listings
        const existingIds = new Set(
          previousListings.map((listing) => listing.listingId)
        );

        const newListings = data.listings.filter(
          (listing) => !existingIds.has(listing.listingId)
        );

        return [...previousListings, ...newListings];
      });

      const nextOffset = data.offset + data.returnedListings;

      nextOffsetRef.current = nextOffset;

      setHasMore(
        data.returnedListings === pageSize &&
          nextOffset < 12000 &&
          nextOffset < data.totalMatchingListings
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load more listings."
      );
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [mode, hasMore, isLoading, activeKeyword, pageSize]);

  // --------------------------------------------------
  // INTERSECTION OBSERVER
  // Automatically loads when user reaches the bottom
  // --------------------------------------------------

  useEffect(() => {
    if (mode !== "infinite") return;

    const sentinel = sentinelRef.current;

    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      {
        root: null,
        rootMargin: "300px",
        threshold: 0,
      }
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [mode, loadMore]);

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const keyword = searchInput.trim();

    if (!keyword) {
      setError("Please enter a search keyword.");
      return;
    }

    setPage(1);
    setListings([]);
    setError("");
    setActiveKeyword(keyword);

    // Force a new fetch even if the keyword is unchanged
    setSearchKey((previous) => previous + 1);
  }

  // --------------------------------------------------
  // CHANGE PAGINATION MODE
  // --------------------------------------------------

  function changeMode(newMode: PaginationMode) {
    if (newMode === mode) return;

    setMode(newMode);
    setPage(1);
    setListings([]);
    setError("");

    nextOffsetRef.current = 0;
    loadingMoreRef.current = false;
  }

  // --------------------------------------------------
  // CHANGE PAGE SIZE
  // --------------------------------------------------

  function changePageSize(newSize: number) {
    setPageSize(newSize);
    setPage(1);
    setListings([]);
    setError("");

    nextOffsetRef.current = 0;
    loadingMoreRef.current = false;
  }

  // --------------------------------------------------
  // NUMBERED PAGINATION
  // --------------------------------------------------

  function getPageNumbers() {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    let start = Math.max(1, page - 2);
    let end = Math.min(totalPages, start + 4);

    if (end - start < 4) {
      start = Math.max(1, end - 4);
    }

    return Array.from(
      { length: end - start + 1 },
      (_, index) => start + index
    );
  }

  // --------------------------------------------------
  // FORMAT PRICE
  // --------------------------------------------------

  function formatPrice(listing: NormalizedEtsyListing) {
    if (listing.priceValue === null) {
      return "Price unavailable";
    }

    const currency = listing.priceCurrency || "USD";

    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
      }).format(listing.priceValue);
    } catch {
      return `${listing.priceValue} ${currency}`;
    }
  }

  // --------------------------------------------------
  // LISTING CARD
  // --------------------------------------------------

  function ListingCard({
    listing,
    index,
  }: {
    listing: NormalizedEtsyListing;
    index: number;
  }) {
    return (
      <article
        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Listing #{index + 1}
          </span>

          <span className="text-lg font-bold text-green-700">
            {formatPrice(listing)}
          </span>
        </div>

        <h3 className="mb-3 line-clamp-2 min-h-[3rem] text-lg font-semibold text-gray-900">
          {listing.title}
        </h3>

        <p className="mb-4 line-clamp-3 text-sm leading-6 text-gray-600">
          {listing.description || "No description available."}
        </p>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-3">
          <div>
            <p className="text-xs text-gray-500">Favorites</p>
            <p className="font-semibold text-gray-800">
              {listing.favorites ?? "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Views</p>
            <p className="font-semibold text-gray-800">
              {listing.views ?? "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Quantity</p>
            <p className="font-semibold text-gray-800">
              {listing.quantity ?? "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Shop ID</p>
            <p className="truncate font-semibold text-gray-800">
              {listing.shopId ?? "N/A"}
            </p>
          </div>
        </div>

        {listing.tags && listing.tags.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-gray-500">TAGS</p>

            <div className="flex flex-wrap gap-1.5">
              {listing.tags.slice(0, 5).map((tag, tagIndex) => (
                <span
                  key={`${listing.listingId}-${tagIndex}`}
                  className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-600"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <a
          href={listing.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 block rounded-lg bg-gray-900 px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-gray-700"
        >
          View on Etsy ↗
        </a>
      </article>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <header className="mb-8">
          <div className="mb-2 inline-block rounded-full bg-indigo-100 px-3 py-1 text-sm font-medium text-indigo-700">
            Advanced Web Development • API Practical
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            API Pagination & Infinite Scroll
          </h1>

          <p className="mt-3 max-w-3xl text-gray-600">
            Explore real Etsy marketplace listings using traditional pagination
            or automatically load more results as you scroll.
          </p>
        </header>

        {/* SEARCH */}

        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search Etsy listings..."
              className="min-w-0 flex-1 rounded-xl border border-gray-300 px-4 py-3 text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />

            <button
              type="submit"
              disabled={isLoading}
              className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Search Etsy
            </button>
          </form>
        </section>

        {/* MODE SELECTION */}

        <section className="mb-6 flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">
              Pagination Method
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Choose how you want to browse search results.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => changeMode("traditional")}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                mode === "traditional"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Traditional Pagination
            </button>

            <button
              onClick={() => changeMode("infinite")}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                mode === "infinite"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Infinite Scroll
            </button>
          </div>
        </section>

        {/* RESULTS SUMMARY */}

        <section className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Results for &quot;{activeKeyword}&quot;
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {totalListings.toLocaleString()} matching listings reported by Etsy
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="pageSize"
              className="text-sm font-medium text-gray-600"
            >
              Results per batch:
            </label>

            <select
              id="pageSize"
              value={pageSize}
              onChange={(event) => changePageSize(Number(event.target.value))}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-800 outline-none focus:border-indigo-500"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={30}>30</option>
            </select>
          </div>
        </section>

        {/* CURRENT PAGE INFORMATION */}

        {mode === "traditional" && !isLoading && totalPages > 0 && (
          <div className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-800">
            Showing page <strong>{page}</strong> of{" "}
            <strong>{totalPages.toLocaleString()}</strong>
          </div>
        )}

        {mode === "infinite" && listings.length > 0 && (
          <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
            Loaded <strong>{listings.length}</strong> listings so far.
            Scroll down to automatically load more.
          </div>
        )}

        {/* ERROR */}

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            <p className="font-semibold">Something went wrong</p>
            <p className="mt-1 text-sm">{error}</p>

            <button
              onClick={() => setSearchKey((previous) => previous + 1)}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* LOADING */}

        {isLoading && (
          <div className="flex min-h-48 items-center justify-center rounded-2xl border border-gray-200 bg-white">
            <div className="text-center">
              <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-indigo-600" />

              <p className="font-medium text-gray-700">
                Fetching real Etsy listings...
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Please wait
              </p>
            </div>
          </div>
        )}

        {/* EMPTY STATE */}

        {!isLoading && !error && listings.length === 0 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
            <h3 className="text-xl font-semibold text-gray-800">
              No listings found
            </h3>

            <p className="mt-2 text-gray-500">
              Try searching with another keyword.
            </p>
          </div>
        )}

        {/* LISTING GRID */}

        {!isLoading && listings.length > 0 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {listings.map((listing, index) => (
              <ListingCard
                key={listing.listingId}
                listing={listing}
                index={
                  mode === "traditional"
                    ? (page - 1) * pageSize + index
                    : index
                }
              />
            ))}
          </div>
        )}

        {/* TRADITIONAL PAGINATION CONTROLS */}

        {mode === "traditional" &&
          !isLoading &&
          listings.length > 0 &&
          totalPages > 1 && (
            <section className="mt-10 flex flex-wrap items-center justify-center gap-2">

              {/* PREVIOUS */}

              <button
                onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                disabled={page === 1}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ← Previous
              </button>

              {/* PAGE NUMBERS */}

              {getPageNumbers().map((pageNumber) => (
                <button
                  key={pageNumber}
                  onClick={() => setPage(pageNumber)}
                  className={`min-w-10 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    page === pageNumber
                      ? "bg-indigo-600 text-white"
                      : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {pageNumber}
                </button>
              ))}

              {/* NEXT */}

              <button
                onClick={() =>
                  setPage((previous) => Math.min(totalPages, previous + 1))
                }
                disabled={page >= totalPages}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next →
              </button>
            </section>
          )}

        {/* INFINITE SCROLL CONTROLS */}

        {mode === "infinite" && listings.length > 0 && (
          <section className="mt-10 text-center">

            {/* Observer Target */}

            <div ref={sentinelRef} className="h-8" />

            {isLoadingMore && (
              <div className="mb-4 flex items-center justify-center gap-3 text-gray-600">
                <div className="h-6 w-6 animate-spin rounded-full border-3 border-gray-200 border-t-indigo-600" />

                <span>Loading more listings...</span>
              </div>
            )}

            {/* MANUAL FALLBACK */}

            {hasMore && !isLoadingMore && (
              <button
                onClick={loadMore}
                className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                Load More Listings
              </button>
            )}

            {!hasMore && !isLoadingMore && (
              <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">
                You have reached the end of the available results for this
                browsing session, or the API pagination limit.
              </div>
            )}
          </section>
        )}

        {/* FOOTER INFORMATION */}

        <footer className="mt-12 border-t border-gray-200 pt-6 text-center text-sm text-gray-500">
          <p>
            Data fetched from the Etsy API. Listing availability and result
            counts may change.
          </p>

          <p className="mt-2">
            Traditional Pagination uses page numbers and offsets. Infinite
            Scroll loads additional batches as you move down.
          </p>
        </footer>

      </div>
    </main>
  );
}