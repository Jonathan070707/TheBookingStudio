"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { apiJson } from "../../lib/api";
import { useToast } from "../components/Toast";
import Pagination from "../components/Pagination";
import { formatTime24 } from "../utils/formatTime";
// helper to reverse common +8h shift (e.g. 08:00 stored/displayed as 16:00)
function fixShift(t: string) {
  if (!/^\d{2}:\d{2}$/.test(t)) return t;
  const [h, m] = t.split(":").map(Number);
  if (h >= 16) {
    const adjusted = h - 8;
    if (adjusted >= 0) return `${String(adjusted).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
  }
  return t;
}

type Booking = {
  id: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  duration_hours?: number;
  total_price?: number;
  status?: string;
  studio?: { id: number; name: string; location?: string; price_per_hour?: number };
};

type PaginationData = {
  current_page: number;
  page_size: number;
  total_pages: number;
  total_records: number;
};

export default function BookingsPage() {
  const router = useRouter();
  const { isAuthenticated, loading, verify } = useAuth();
  const toast = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [pagination, setPagination] = useState<PaginationData | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let mounted = true;
    async function init() {
      // ensure auth verified
      await verify();
      if (!isAuthenticated) {
        router.push("/login");
        return;
      }
      // load bookings
      setLoadingData(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (statusFilter) params.set("status", statusFilter);

        const data = await apiJson(`/api/bookings?${params.toString()}`, { method: "GET" });
        if (mounted) {
          setBookings(data?.data || []);
          setPagination(data?.pagination || null);
        }
      } catch (e: any) {
        const message = e?.data ? (typeof e.data === "object" ? JSON.stringify(e.data) : String(e.data)) : e?.message;
        toast.push(String(message || "Failed to load bookings."), "error");
        if (mounted) setBookings([]);
      } finally {
        if (mounted) setLoadingData(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, loading, page, statusFilter]);

  if (loading || loadingData) return <main className="p-6">Loading bookings...</main>;
  if (!isAuthenticated) return <main className="p-6">Redirecting to login...</main>;

  return (
    <main className="max-w-5xl mx-auto mt-8 px-4">
      <h1 className="text-2xl font-semibold mb-4">My Bookings</h1>

      {/* Status Filter */}
      <div className="mb-4">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border rounded-md"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {bookings.length === 0 ? (
        <p className="text-gray-600">No bookings found. <Link href="/studios" className="text-blue-600">Browse studios</Link></p>
      ) : (
        <>
          <ul className="grid gap-4">
            {bookings.map((b) => (
              <li key={b.id} className="bg-white border rounded-lg p-4 shadow-sm flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium">{b.studio?.name ?? `Booking #${b.id}`}</h3>
                  <p className="text-sm text-gray-500">
                    {b.booking_date} • {formatTime24(fixShift(b.start_time))} - {formatTime24(fixShift(b.end_time))} ({b.duration_hours ?? "—"} hrs)
                  </p>
                  <p className="mt-2 font-semibold">{b.total_price ? `Rp ${b.total_price.toLocaleString()}` : ""}</p>
                  <p className="text-sm">Status: <strong>{b.status}</strong></p>
                </div>
                <div>
                  <Link href={`/bookings/${b.id}`} className="text-blue-600 hover:underline">View</Link>
                </div>
              </li>
            ))}
          </ul>

          {pagination && (
            <Pagination
              currentPage={pagination.current_page}
              totalPages={pagination.total_pages}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </main>
  );
}
