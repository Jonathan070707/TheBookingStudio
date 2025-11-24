"use client";
import React from "react";
import { formatTime24 } from "../utils/formatTime";

type BookingSuccessModalProps = {
  open: boolean;
  onClose: () => void;
  booking: {
    id: number;
    studio_name: string;
    booking_date: string;
    start_time: string;
    end_time: string;
    total_price: number;
  } | null;
  adminContact?: {
    whatsapp: string;
    name: string;
  };
};

export default function BookingSuccessModal({ open, onClose, booking, adminContact }: BookingSuccessModalProps) {
  if (!open || !booking) return null;

  const whatsappLink = adminContact?.whatsapp
    ? `https://wa.me/${adminContact.whatsapp.replace(/[^0-9]/g, "")}`
    : "#";

  function toDot24(t: string) {
    if (!t) return "";
    const m = t.trim();
    // already dot format HH.MM
    if (/^\d{2}\.\d{2}$/.test(m)) return m;
    // standard 24h HH:MM
    const colon = /^(\d{2}):(\d{2})$/.exec(m);
    if (colon) return `${colon[1]}.${colon[2]}`;
    // AM/PM variant
    const ap = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i.exec(m);
    if (ap) {
      let h = parseInt(ap[1], 10);
      const mm = ap[2] || "00";
      const suf = ap[3].toUpperCase();
      if (suf === "PM" && h !== 12) h += 12;
      if (suf === "AM" && h === 12) h = 0;
      return `${String(h).padStart(2, "0")}.${mm}`;
    }
    return m;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="text-center mb-4">
          <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
            <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-gray-900">Booking Successful!</h3>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Booking ID:</span>
            <span className="font-medium">#{booking.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Studio:</span>
            <span className="font-medium">{booking.studio_name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Date:</span>
            <span className="font-medium">{booking.booking_date}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Time:</span>
            <span className="font-medium">{toDot24(booking.start_time)} - {toDot24(booking.end_time)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t">
            <span className="text-gray-600">Total:</span>
            <span className="font-bold text-lg text-indigo-600">Rp {booking.total_price.toLocaleString()}</span>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <p className="text-sm font-medium text-blue-900 mb-2">📱 Payment Instructions:</p>
          <p className="text-sm text-blue-800 mb-3">
            Please contact our admin to complete your payment and confirm your booking.
          </p>
          {adminContact && (
            <>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                </svg>
                Contact Admin on WhatsApp
              </a>
              <p className="text-xs text-gray-600 mt-2 text-center">
                {adminContact.name} • {adminContact.whatsapp}
              </p>
            </>
          )}
        </div>

        <button
          onClick={onClose}
          className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
        >
          View My Bookings
        </button>
      </div>
    </div>
  );
}
