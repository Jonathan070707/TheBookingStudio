"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (isAuthenticated) {
      router.push("/studios");
    } else {
      router.push("/login");
    }
  }, [isAuthenticated, loading, router]);

  return (
    <main className="p-6 flex items-center justify-center min-h-[50vh]">
      <div className="text-center">
        <h1 className="text-2xl font-semibold mb-2">Studio Booking System</h1>
        <p className="text-gray-600">Redirecting...</p>
      </div>
    </main>
  );
}
