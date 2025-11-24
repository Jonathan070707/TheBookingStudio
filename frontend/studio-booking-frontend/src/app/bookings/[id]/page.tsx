"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "../../../context/AuthContext";
import { apiJson } from "../../../lib/api";
import { useToast } from "../../components/Toast";
import ModalConfirm from "../../components/ModalConfirm";
import { formatTime24 } from "../../utils/formatTime";

export default function BookingDetailPage() {
  const params = useParams();
  const id = params?.id;
  const router = useRouter();
  const { isAuthenticated, loading, verify } = useAuth();
  const toast = useToast();

  const [booking, setBooking] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // new: modal state for confirm
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function init() {
      await verify();
      if (!isAuthenticated) {
        router.push("/login");
        return;
      }
      if (!id) {
        setError("Invalid booking id.");
        setLoadingData(false);
        return;
      }
      setLoadingData(true);
      setError(null);
      try {
        const data = await apiJson(`/api/bookings/${id}`, { method: "GET" });
        if (mounted) setBooking(data?.data || null);
      } catch (e: any) {
        if (e && e.data) setError(e.data.message || JSON.stringify(e.data));
        else setError(e?.message || "Failed to load booking.");
      } finally {
        if (mounted) setLoadingData(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [id, isAuthenticated, loading]);

  if (loading || loadingData) return <main className="p-6">Loading booking...</main>;
  if (!isAuthenticated) return <main className="p-6">Redirecting to login...</main>;
  if (error) return <main className="p-6 text-red-600 whitespace-pre-wrap">{error}</main>;
  if (!booking) return <main className="p-6">Booking not found.</main>;

  // performCancel: actual cancel API call (extracted from previous handleCancel)
  async function performCancel() {
    setCancelling(true);
    try {
      const payload = { reason: "Cancelled via app" };
      const data = await apiJson(`/api/bookings/${id}/cancel`, { method: "POST", body: JSON.stringify(payload) });
      if (data?.success) {
        toast.push("Booking cancelled.", "success");
        // navigate back to bookings
        router.push("/bookings");
      } else {
        toast.push(data?.message || "Cancel failed.", "error");
      }
    } catch (e: any) {
      const msg = e?.data ? JSON.stringify(e.data) : e?.message || "Cancel failed.";
      toast.push(String(msg), "error");
    } finally {
      setCancelling(false);
    }
  }

  function fixShift(t: string) {
    // If backend accidentally shifted by +8h (e.g. 09:00 became 17:00), adjust back.
    if (!/^\d{2}:\d{2}$/.test(t)) return t;
    const [h, m] = t.split(":").map(Number);
    // Heuristic: treat >=16 as possible shifted morning hour (16->08,17->09,...)
    const adjusted = (h >= 16) ? (h - 8) : h;
    if (h >= 16 && adjusted >= 0 && adjusted <= 23) {
      return `${String(adjusted).padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
    }
    return t;
  }

  return (
    <main className="max-w-4xl mx-auto mt-8 px-4">
      <h1 className="text-2xl font-semibold mb-4">Booking #{booking.id}</h1>
      <div className="bg-white border rounded-md p-4">
        <p><strong>Studio:</strong> {booking.studio?.name}</p>
        <p><strong>Date:</strong> {booking.booking_date}</p>
        <p><strong>Time:</strong> {formatTime24(fixShift(booking.start_time))} - {formatTime24(fixShift(booking.end_time))}</p>
        <p><strong>Duration:</strong> {booking.duration_hours ?? "—"} hours</p>
        <p><strong>Total:</strong> {booking.total_price ? `Rp ${booking.total_price.toLocaleString()}` : "—"}</p>
        <p><strong>Status:</strong> {booking.status}</p>
        {booking.created_at && <p><strong>Created:</strong> {booking.created_at}</p>}
        
        {/* Show admin notes if present */}
        {booking.admin_notes && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <p className="font-medium text-blue-900">Admin Notes:</p>
            <p className="text-sm text-blue-800 mt-1 whitespace-pre-wrap">{booking.admin_notes}</p>
          </div>
        )}
      </div>

      <div className="mt-4">
        {booking.status !== "cancelled" && (
          // open modal instead of using window.confirm
          <button
            onClick={() => setConfirmOpen(true)}
            disabled={cancelling}
            className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 disabled:opacity-60"
          >
            {cancelling ? "Cancelling..." : "Cancel Booking"}
          </button>
        )}
      </div>

      <p className="mt-4"><a href="/bookings" className="text-blue-600">Back to bookings</a></p>

      {/* Confirmation modal */}
      <ModalConfirm
        open={confirmOpen}
        title="Cancel booking"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          // call performCancel and then close modal
          await performCancel();
          setConfirmOpen(false);
        }}
        confirmLabel="Yes, cancel booking"
        cancelLabel="No, keep booking"
        loading={cancelling}
      >
        <p>Are you sure you want to cancel this booking? This action cannot be undone.</p>
      </ModalConfirm>
    </main>
  );
}
