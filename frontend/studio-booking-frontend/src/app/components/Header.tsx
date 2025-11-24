"use client";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="border-b bg-white">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <nav className="flex items-center gap-6">
          <Link href="/" className="text-xl font-semibold text-gray-900">StudioBooking</Link>
          <Link href="/studios" className="text-gray-600 hover:text-gray-900">Studios</Link>
          {mounted && isAuthenticated && <Link href="/bookings" className="text-gray-600 hover:text-gray-900">My Bookings</Link>}
          {mounted && isAuthenticated && user?.role === "admin" && (
            <Link href="/admin" className="text-gray-600 hover:text-gray-900">Admin Dashboard</Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {!mounted ? (
            <div className="w-36 h-4" />
          ) : !isAuthenticated ? (
            <>
              <Link href="/login" className="text-blue-600 hover:underline">Login</Link>
              <Link href="/register" className="text-gray-600 hover:text-gray-900">Register</Link>
            </>
          ) : (
            <>
              <Link href="/profile" className="text-gray-700 hover:underline">{user?.name ?? "Profile"}</Link>
              <button onClick={() => logout()} className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600">
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
