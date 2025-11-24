"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import useAdminGuard from "../../lib/useAdminGuard";
import { useAuth } from "../../context/AuthContext";
import { apiJson } from "../../lib/api";
import LoadingSpinner from "../components/LoadingSpinner";

export default function AdminDashboardPage() {
  useAdminGuard("/login");
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    let mounted = true;

    async function fetchTotalBookings(): Promise<number> {
      try {
        const resp = await apiJson("/api/bookings/admin?page=1&limit=1", { method: "GET" });
        if (resp?.error === "rate_limit") return stats?.totalBookings ?? 0;
        const total = resp?.pagination?.total_records;
        if (typeof total === "number" && total >= 0) return total;
      } catch {
        // ignore and try fallback
      }
      // fallback: fetch small pages for each status and sum lengths if pagination absent
      const statuses = ["pending", "confirmed", "completed", "cancelled"];
      let sum = 0;
      for (const st of statuses) {
        try {
          const r = await apiJson(`/api/bookings/admin?status=${st}&page=1&limit=50`, { method: "GET" });
          if (r?.pagination?.total_records != null) {
            sum += r.pagination.total_records;
          } else if (Array.isArray(r?.data)) {
            sum += r.data.length;
          }
        } catch {
          // ignore individual status errors
        }
      }
      return sum;
    }

    async function loadStats() {
      if (authLoading) return;
      if (!isAuthenticated || user?.role !== "admin") {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [studiosRes, totalBookings] = await Promise.all([
          apiJson("/api/studios?page=1&limit=1", { method: "GET" }),
          fetchTotalBookings(),
        ]);

        if (mounted) {
          setStats({
            totalBookings,
            totalStudios: studiosRes?.pagination?.total_records || 0,
          });
        }
      } catch {
        if (mounted) {
          setStats({ totalBookings: 0, totalStudios: 0 });
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadStats();
    return () => { mounted = false; };
  }, [isAuthenticated, user, authLoading]);

  // Show loading while auth is being verified
  if (authLoading || loading) {
    return (
      <main className="p-6">
        <LoadingSpinner message="Loading admin dashboard..." />
      </main>
    );
  }

  // Check access after auth is loaded
  if (!user || user.role !== "admin") {
    return <main className="p-6">Access denied. Admin only.</main>;
  }

  return (
    <main className="max-w-6xl mx-auto mt-8 px-4">
      <h1 className="text-2xl font-semibold mb-6">Admin Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="bg-white border rounded-lg p-6">
          <div className="text-sm text-gray-600 mb-1">Total Bookings</div>
          <div className="text-3xl font-bold text-indigo-600">{stats?.totalBookings || 0}</div>
        </div>

        <div className="bg-white border rounded-lg p-6">
          <div className="text-sm text-gray-600 mb-1">Total Studios</div>
          <div className="text-3xl font-bold text-green-600">{stats?.totalStudios || 0}</div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="bg-white border rounded-lg p-6">
        <h2 className="text-lg font-medium mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Link
            href="/admin/bookings"
            className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition"
          >
            <div>
              <div className="font-medium">Manage Bookings</div>
              <div className="text-sm text-gray-500">View and update booking statuses</div>
            </div>
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>

          <Link
            href="/admin/studios"
            className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition"
          >
            <div>
              <div className="font-medium">Manage Studios</div>
              <div className="text-sm text-gray-500">Create, edit, and delete studios</div>
            </div>
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </main>
  );
}
