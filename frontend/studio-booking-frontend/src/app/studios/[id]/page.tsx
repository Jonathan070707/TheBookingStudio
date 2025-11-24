"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch, apiJson } from "../../../lib/api";
import { useAuth } from "../../../context/AuthContext";
import { useToast } from "../../components/Toast";
import ModalConfirm from "../../components/ModalConfirm";
import BookingSuccessModal from "../../components/BookingSuccessModal";
import { formatTime24 } from "../../utils/formatTime";

// Top-level helpers (moved from inside handleCheckAvailability)
function toDot24(t: string | undefined) {
  if (!t) return "";
  const raw = t.trim();
  // extract hour from various formats
  const r = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i.exec(raw);
  if (r) {
    let h = parseInt(r[1], 10);
    const ap = r[3]?.toUpperCase();
    if (ap === "PM" && h !== 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}.00`;
  }
  // fallback: if HH:MM or HH.MM just take hour
  const hh = /^(\d{2})[:.]\d{2}$/.exec(raw);
  if (hh) return `${hh[1]}.00`;
  return raw;
}
function normalizeTimesInText(str: string) {
  if (!str) return str;
  return str.replace(/(\b\d{1,2}:\d{2}\b|\b\d{1,2}(?::\d{2})?\s*(AM|PM)\b)/gi, (m) => toDot24(m));
}

// Add 24h time options (hourly only)
const timeOptions: string[] = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);

type Studio = {
  id: number;
  name: string;
  description?: string;
  location?: string;
  price_per_hour?: number;
  image_url?: string;
  facilities?: string[];
  operating_hours?: string;
};

export default function StudioDetailPage() {
  const params = useParams();
  const id = params?.id;
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [studio, setStudio] = useState<Studio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [checking, setChecking] = useState(false);
  const [availableResult, setAvailableResult] = useState<any>(null);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch(`/api/studios/${id}`, { method: "GET" });
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          setError(err?.message || `Failed to load studio (${res.status})`);
          return;
        }
        const data = await res.json();
        if (mounted) setStudio(data?.data || null);
      } catch {
        if (mounted) setError("Network error while loading studio.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [id]);

  function computeDurationHours(start: string, end: string) {
    if (!start || !end) return 0;
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    const startMinutes = sh * 60 + sm;
    const endMinutes = eh * 60 + em;
    const diff = endMinutes - startMinutes;
    return diff > 0 ? diff / 60 : 0;
  }

  const handleCheckAvailability = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!date || !startTime || !endTime) {
      toast.push("Please fill date, start time and end time.", "error");
      return;
    }
    setChecking(true);
    setAvailabilityError(null);
    setAvailableResult(null);
    try {
      const payload = { date, start_time: startTime, end_time: endTime };
      const res = await apiFetch(`/api/studios/${id}/availability`, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
      });
      const text = await res.text();
      let data: any = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = text; }

      console.log("🔍 Full Backend Response:", data); // DEBUG

      if (res.status === 200) {
        // FIXED: Check root-level `available` first, then fallback to data.data.available
        let rawAvail = data?.available ?? data?.data?.available ?? data?.data?.data?.available;
        
        console.log("🔍 Raw Available Flag:", rawAvail, "Type:", typeof rawAvail); // DEBUG
        
        // STRICT: default to false, only true if explicitly true
        let available = rawAvail === true || rawAvail === "true";
        
        console.log("🔍 Final Available:", available); // DEBUG

        // Extract conflicts from wherever they are in response
        let conflictsArr = 
          data?.details?.conflicting_bookings ||
          data?.data?.details?.conflicting_bookings ||
          data?.conflicting_bookings ||
          data?.data?.conflicting_bookings ||
          [];

        if (!Array.isArray(conflictsArr)) conflictsArr = [];

        conflictsArr = conflictsArr.map((b: any) => ({
          ...b,
          start_time: toDot24(b.start_time),
          end_time: toDot24(b.end_time),
        }));

        let message = data?.message || data?.data?.message || (available ? "Time slot is available." : "Time slot is not available.");
        message = normalizeTimesInText(message);

        const details = conflictsArr.length > 0 ? { conflicting_bookings: conflictsArr } : undefined;

        const result = { available, message, details };
        console.log("🔍 Setting availableResult:", result); // DEBUG
        setAvailableResult(result);
        
        if (available) {
          toast.push("Slot is available.", "success");
        }
        return;
      }

      const errMsg = (data && (data.message || data.error)) || `Failed (HTTP ${res.status})`;
      setAvailabilityError(errMsg);
      setAvailableResult(null);
      if (res.status >= 500) toast.push(errMsg, "error");
    } catch (err: any) {
      const msg = err?.message || "Network error checking availability.";
      setAvailabilityError(msg);
      setAvailableResult(null);
      toast.push(msg, "error");
    } finally {
      setChecking(false);
    }
  };

  async function performBooking() {
    if (!isAuthenticated) {
      toast.push("You must be logged in to make a booking.", "error");
      router.push("/login");
      return;
    }
    if (!date || !startTime || !endTime) {
      toast.push("Fill date/time before booking.", "error");
      return;
    }
    const duration = computeDurationHours(startTime, endTime);
    if (duration <= 0) {
      toast.push("End time must be after start time.", "error");
      return;
    }

    setBookingLoading(true);
    try {
      const payload = { studio_id: Number(id), booking_date: date, start_time: startTime, end_time: endTime }; // send raw HH:MM
      const data = await apiJson("/api/bookings", { method: "POST", body: JSON.stringify(payload) });
      if (data?.success) {
        setCreatedBooking({
          id: data.data.id,
          studio_name: studio?.name || "Studio",
          booking_date: data.data.booking_date,
          // use user-selected times to avoid backend timezone shifts / double formatting
          start_time: startTime, // keep raw
          end_time: endTime,
          total_price: data.data.total_price,
        });
        setSuccessOpen(true);
      } else {
        toast.push(data?.message || "Booking failed.", "error");
      }
    } catch (err: any) {
      const msg = err?.data ? JSON.stringify(err.data) : err?.message || "Booking failed.";
      toast.push(String(msg), "error");
    } finally {
      setBookingLoading(false);
    }
  }

  if (!id) return <main className="p-6">Invalid studio id.</main>;
  if (loading) return <main className="p-6">Loading studio...</main>;
  if (error) return <main className="p-6 text-red-600">{error}</main>;
  if (!studio) return <main className="p-6">Studio not found.</main>;

  const durationHours = computeDurationHours(startTime, endTime);
  const estimatedTotal = studio.price_per_hour ? durationHours * (studio.price_per_hour || 0) : null;

  return (
    <main className="max-w-4xl mx-auto mt-8 px-4">
      <h1 className="text-2xl font-semibold">{studio.name}</h1>
      {studio.image_url && <img src={studio.image_url} alt={studio.name} className="w-full h-64 object-cover rounded-md mt-4" />}
      <p className="text-sm text-gray-500 mt-2">{studio.location} • {studio.operating_hours}</p>
      <p className="mt-4 text-gray-700">{studio.description}</p>
      <p className="mt-3 font-semibold">{studio.price_per_hour ? `Rp ${studio.price_per_hour.toLocaleString()}/hour` : ""}</p>

      {studio.facilities && (
        <div className="mt-6">
          <h3 className="font-medium">Facilities</h3>
          <ul className="list-disc pl-5 mt-2 text-gray-700">
            {studio.facilities.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 border-t pt-6">
        <h3 className="font-medium mb-2">Book This Studio</h3>
        <p className="text-sm text-gray-600 mb-4">Select your preferred date and time to check availability and book.</p>
        
        <form onSubmit={handleCheckAvailability} className="grid gap-3 max-w-md">
          <label className="block">
            <div className="text-sm mb-1">Date</div>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border rounded-md"
              required
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <div className="text-sm mb-1">Start Time (24h)</div>
              <select
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
                required
              >
                <option value="" disabled>Select</option>
                {timeOptions.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <div className="text-sm mb-1">End Time (24h)</div>
              <select
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
                required
              >
                <option value="" disabled>Select</option>
                {timeOptions.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Show estimated price if times are filled */}
          {durationHours > 0 && estimatedTotal !== null && (
            <div className="bg-gray-50 border rounded-lg p-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Duration:</span>
                <span className="font-medium">{durationHours} hours</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-gray-600">Estimated Total:</span>
                <span className="font-semibold text-indigo-600">Rp {Math.round(estimatedTotal).toLocaleString()}</span>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={checking || !date || !startTime || !endTime}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {checking ? "Checking..." : "Check Availability"}
            </button>
          </div>
        </form>

        {/* Availability result */}
        {availableResult && (
          <div className="mt-4 p-4 border rounded-lg">
            {/* Added: show requested time range in 24h always */}
            <p className="text-xs text-gray-600 mb-2">
              Requested: {date} • {toDot24(startTime)} - {toDot24(endTime)}
            </p>
            {availableResult.available ? (
              <div>
                <div className="flex items-center gap-2 text-green-600 mb-3">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="font-medium">Available! You can book this slot.</span>
                </div>
                {isAuthenticated ? (
                  <button
                    onClick={() => setConfirmOpen(true)}
                    disabled={bookingLoading}
                    className="w-full px-4 py-3 bg-green-600 text-white rounded-md font-medium hover:bg-green-700 disabled:opacity-50"
                  >
                    {bookingLoading ? "Processing..." : "📅 Book Now"}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">Please log in to complete your booking.</p>
                    <div className="flex gap-2">
                      <button onClick={() => router.push("/login")} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Login</button>
                      <button onClick={() => router.push("/register")} className="flex-1 px-4 py-2 border border-indigo-600 text-indigo-600 rounded-md hover:bg-indigo-50">Register</button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-red-600">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span className="font-medium">Not Available</span>
                </div>
                <p className="text-sm text-gray-700">{availableResult.message || "This time slot is not available."}</p>
                {availableResult.details?.conflicting_bookings?.length > 0 && (
                  <div className="mt-3 bg-red-50 border border-red-200 rounded p-3">
                    <p className="text-sm font-medium text-red-900 mb-2">Conflicting bookings:</p>
                    <ul className="space-y-1">
                      {availableResult.details.conflicting_bookings.map((booking: any, idx: number) => (
                        <li key={idx} className="text-sm text-red-800">
                          📅 {booking.booking_date} • {toDot24(booking.start_time)} - {toDot24(booking.end_time)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <button
                  disabled
                  className="w-full px-4 py-3 bg-red-500 text-white rounded-md font-medium opacity-60 cursor-not-allowed"
                >
                  Cannot Book
                </button>
                <p className="text-sm text-gray-600 mt-3">Please try a different date or time.</p>
              </div>
            )}
          </div>
        )}
        {availableResult && availabilityError && (
          <div className="mt-4 p-4 border rounded-lg bg-red-50 text-sm text-red-700">
            {availabilityError}
          </div>
        )}

        {!availableResult && !isAuthenticated && (
          <p className="mt-4 text-sm text-gray-600">
            You can check availability without logging in. To book, please{" "}
            <a href="/login" className="text-blue-600 hover:underline">login</a> or{" "}
            <a href="/register" className="text-blue-600 hover:underline">register</a>.
          </p>
        )}
      </div>

      {/* Confirmation Modal */}
      <ModalConfirm
        open={confirmOpen}
        title="Confirm booking"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          await performBooking();
          setConfirmOpen(false);
        }}
        confirmLabel="Confirm booking"
        cancelLabel="Cancel"
        loading={bookingLoading}
      >
        <div className="space-y-2 text-sm">
          <div><strong>Studio:</strong> {studio.name}</div>
          <div><strong>Date:</strong> {date}</div>
          <div><strong>Time:</strong> {toDot24(startTime)} — {toDot24(endTime)}</div>
          <div><strong>Duration:</strong> {durationHours > 0 ? `${durationHours} hrs` : "—"}</div>
          {estimatedTotal !== null && durationHours > 0 && (
            <div><strong>Estimated total:</strong> Rp {Math.round(estimatedTotal).toLocaleString()}</div>
          )}
          <div className="text-xs text-gray-600 mt-2">
            After confirmation, you will see payment instructions. Contact admin if needed.
          </div>
        </div>
      </ModalConfirm>

      {/* Success Modal */}
      <BookingSuccessModal
        open={successOpen}
        onClose={() => {
          setSuccessOpen(false);
          router.push("/bookings");
        }}
        booking={createdBooking}
        adminContact={{
          whatsapp: "0895-7060-8111",
          name: "Admin Studio Booking",
        }}
      />
    </main>
  );
}
