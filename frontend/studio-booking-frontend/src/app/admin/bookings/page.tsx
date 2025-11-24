"use client";
import React, { useEffect, useState } from "react";
import useAdminGuard from "../../../lib/useAdminGuard";
import { useAuth } from "../../../context/AuthContext";
import { apiJson } from "../../../lib/api";
import ModalConfirm from "../../components/ModalConfirm";
import { useToast } from "../../components/Toast";
import Pagination from "../../components/Pagination";
import { formatTime24 } from "../../utils/formatTime";

function fixShift(t: string) {
  if (!/^\d{2}:\d{2}$/.test(t)) return t;
  const [h, m] = t.split(":").map(Number);
  if (h >= 16) {
    const adjusted = h - 8;
    if (adjusted >= 0) return `${String(adjusted).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  return t;
}

type AdminBooking = {
  id: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: string;
  user?: { id: number; name: string; email?: string };
  studio?: { id: number; name: string };
};

type PaginationData = {
  current_page: number;
  page_size: number;
  total_pages: number;
  total_records: number;
};

export default function AdminBookingsPage() {
  // guard and auth
  useAdminGuard("/login");
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationData | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  // modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [targetId, setTargetId] = useState<number | null>(null);
  const [targetStatus, setTargetStatus] = useState<string>("");
  const [adminNotes, setAdminNotes] = useState<string>("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "50" });
        if (statusFilter) params.set("status", statusFilter);

        const data = await apiJson(`/api/bookings/admin?${params.toString()}`, { method: "GET" });
        if (mounted) {
          setItems(data?.data || []);
          setPagination(data?.pagination || null);
        }
      } catch (e: any) {
        setError(e?.message || "Failed to load admin bookings.");
        toast.push(e?.message || "Failed to load admin bookings.", "error");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    if (isAuthenticated && user?.role === "admin") {
      load();
    } else {
      setLoading(false);
    }

    return () => {
      mounted = false;
    };
  }, [isAuthenticated, user, toast, page, statusFilter]);

  function openConfirm(id: number, newStatus: string) {
    setTargetId(id);
    setTargetStatus(newStatus);
    setAdminNotes("");
    setModalOpen(true);
  }

  async function handleConfirmUpdate() {
    if (!targetId) return;
    setUpdating(true);
    try {
      const payload = { status: targetStatus, admin_notes: adminNotes || "" };
      const data = await apiJson(`/api/bookings/admin/${targetId}/status`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      if (data?.success) {
        toast.push(data.message || "Status updated.", "success");
        // refresh list
        try {
          const params = new URLSearchParams({ page: String(page), limit: "50" });
          if (statusFilter) params.set("status", statusFilter);
          const refreshed = await apiJson(`/api/bookings/admin?${params.toString()}`, { method: "GET" });
          setItems(refreshed?.data || []);
        } catch {
          // ignore refresh error
        }
      } else {
        toast.push(data?.message || "Update failed.", "error");
      }
    } catch (e: any) {
      const msg = e?.data ? JSON.stringify(e.data) : e?.message || "Update failed.";
      toast.push(String(msg), "error");
    } finally {
      setUpdating(false);
      setModalOpen(false);
      setTargetId(null);
      setTargetStatus("");
      setAdminNotes("");
    }
  }

  if (loading) return <main className="p-6">Loading admin bookings...</main>;
  if (error) return <main className="p-6 text-red-600">{error}</main>;
  if (!user || user.role !== "admin") return <main className="p-6">Access denied.</main>;

  return (
    <main className="max-w-6xl mx-auto mt-8 px-4">
      <h1 className="text-2xl font-semibold mb-4">Admin — Bookings</h1>

      {/* Filters */}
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

      {items.length === 0 ? (
        <p className="text-gray-600">No bookings found.</p>
      ) : (
        <>
          <ul className="space-y-3">
            {items.map((b) => (
              <li key={b.id} className="bg-white border rounded p-3 flex flex-col md:flex-row md:justify-between md:items-center">
                <div>
                  <div className="font-medium">{b.studio?.name} — {b.booking_date}</div>
                  <div className="text-sm text-gray-500">
                    {b.user?.name} • {b.booking_date} • {formatTime24(fixShift(b.start_time))} - {formatTime24(fixShift(b.end_time))}
                  </div>
                </div>

                <div className="mt-3 md:mt-0 flex items-center gap-2">
                  <select
                    value={b.status}
                    onChange={(e) => {
                      // update local preview immediately
                      const newVal = e.target.value;
                      setItems((prev) => prev.map((it) => (it.id === b.id ? { ...it, status: newVal } : it)));
                    }}
                    className="px-2 py-1 border rounded"
                  >
                    <option value="pending">pending</option>
                    <option value="confirmed">confirmed</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>

                  <button
                    onClick={() => {
                      // find current selected status for this booking
                      const current = items.find((it) => it.id === b.id);
                      const selected = current?.status || b.status;
                      openConfirm(b.id, selected);
                    }}
                    className="px-3 py-1 bg-indigo-600 text-white rounded"
                  >
                    Update
                  </button>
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

      <ModalConfirm
        open={modalOpen}
        title="Confirm status update"
        onClose={() => setModalOpen(false)}
        onConfirm={handleConfirmUpdate}
        loading={updating}
        confirmLabel="Update status"
      >
        <p className="mb-3">You are about to change booking #{targetId} status to <strong>{targetStatus}</strong>.</p>
        <label className="block text-sm mb-2">
          <div className="mb-1">Admin notes (optional)</div>
          <textarea
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            className="w-full px-3 py-2 border rounded-md"
            rows={4}
            placeholder="Add notes for the user (payment info, confirmation details, etc.)"
          />
        </label>
      </ModalConfirm>
    </main>
  );
}