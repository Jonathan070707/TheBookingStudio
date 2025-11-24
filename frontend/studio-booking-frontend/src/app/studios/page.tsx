"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { apiJson } from "../../lib/api";
import Pagination from "../components/Pagination";

type Studio = {
  id: number;
  name: string;
  location?: string;
  price_per_hour?: number;
  image_url?: string;
  description?: string;
  is_active?: boolean;
};

type PaginationData = {
  current_page: number;
  page_size: number;
  total_pages: number;
  total_records: number;
};

export default function StudiosPage() {
  const [studios, setStudios] = useState<Studio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationData | null>(null);

  // Filter inputs (not yet applied)
  const [searchInput, setSearchInput] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [sortByInput, setSortByInput] = useState("");

  // Applied filters (used in API call)
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "10",
        });
        if (search) params.set("search", search);
        if (location) params.set("location", location);
        if (minPrice) params.set("min_price", minPrice);
        if (maxPrice) params.set("max_price", maxPrice);
        if (sortBy) params.set("sort_by", sortBy);

        const data = await apiJson(`/api/studios?${params.toString()}`, { method: "GET" });
        if (mounted) {
          setStudios(data?.data || []);
          setPagination(data?.pagination || null);
        }
      } catch (e: any) {
        if (e && e.data) {
          const payload = typeof e.data === "object" ? JSON.stringify(e.data, null, 2) : String(e.data);
          setError(`${e.message || "Bad Request"}: ${payload}`);
        } else if (e && e.message) {
          setError(e.message);
        } else {
          setError("Failed to load studios.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [page, search, location, minPrice, maxPrice, sortBy]); // Only trigger on applied filters

  function handleApplyFilters(e: React.FormEvent) {
    e.preventDefault();
    // Apply filters and reset to page 1
    setSearch(searchInput);
    setLocation(locationInput);
    setMinPrice(minPriceInput);
    setMaxPrice(maxPriceInput);
    setSortBy(sortByInput);
    setPage(1);
  }

  function handleClearFilters() {
    // Clear both inputs and applied filters
    setSearchInput("");
    setLocationInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setSortByInput("");
    setSearch("");
    setLocation("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("");
    setPage(1);
  }

  if (loading) return <main className="p-6">Loading studios...</main>;
  if (error) return <main className="p-6 text-red-600 whitespace-pre-wrap">{error}</main>;

  return (
    <main className="max-w-5xl mx-auto mt-8 px-4">
      <h1 className="text-2xl font-semibold mb-4">Studios</h1>

      {/* Filters Section */}
      <div className="bg-white border rounded-lg p-4 mb-6">
        <form onSubmit={handleApplyFilters} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Search by name..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="px-3 py-2 border rounded-md"
            />
            <input
              type="text"
              placeholder="Location (e.g. Jakarta)"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              className="px-3 py-2 border rounded-md"
            />
            <input
              type="number"
              placeholder="Min price"
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
              className="px-3 py-2 border rounded-md"
            />
            <input
              type="number"
              placeholder="Max price"
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
              className="px-3 py-2 border rounded-md"
            />
          </div>

          <div className="flex gap-3 items-center">
            <select
              value={sortByInput}
              onChange={(e) => setSortByInput(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              <option value="">Sort by...</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
              <option value="name_desc">Name: Z to A</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
            >
              Search
            </button>

            <button
              type="button"
              onClick={handleClearFilters}
              className="px-4 py-2 text-sm border rounded-md hover:bg-gray-100"
            >
              Clear filters
            </button>
          </div>
        </form>
      </div>

      {/* Results Count */}
      {pagination && (
        <p className="text-sm text-gray-600 mb-3">
          Showing {studios.length} of {pagination.total_records} studios
        </p>
      )}

      {/* Studios List */}
      {studios.length === 0 && <p className="text-gray-600">No studios found.</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {studios.map((s) => (
          <li key={s.id} className="bg-white border rounded-lg p-4 shadow-sm flex gap-4">
            {s.image_url && (
              <img src={s.image_url} alt={s.name} className="w-32 h-20 object-cover rounded" />
            )}
            <div className="flex-1">
              <h2 className="text-lg font-medium">{s.name}</h2>
              <p className="text-sm text-gray-500">{s.location}</p>
              <p className="mt-2 text-sm text-gray-700">{s.description?.slice(0, 140)}</p>
              <div className="mt-3 flex items-center justify-between">
                <div className="font-semibold">{s.price_per_hour ? `Rp ${s.price_per_hour.toLocaleString()}/hour` : ""}</div>
                <Link href={`/studios/${s.id}`} className="text-blue-600 hover:underline">View details →</Link>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Pagination */}
      {pagination && (
        <Pagination
          currentPage={pagination.current_page}
          totalPages={pagination.total_pages}
          onPageChange={setPage}
        />
      )}
    </main>
  );
}
