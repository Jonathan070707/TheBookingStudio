"use client";
import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, loading, logout, verify } = useAuth();

  useEffect(() => {
    verify();
    if (!loading && !isAuthenticated) {
      router.push("/login");
    }
  }, [loading, isAuthenticated]);

  if (loading) return <main className="p-6">Loading...</main>;
  if (!isAuthenticated) return <main className="p-6">Redirecting to login...</main>;

  return (
    <main className="max-w-lg mx-auto mt-8 px-4">
      <h1 className="text-2xl font-semibold mb-4">Profile</h1>
      <div className="bg-white border rounded-md p-4">
        <p className="mb-2"><strong>Name:</strong> {user?.name}</p>
        <p className="mb-2"><strong>Email:</strong> {user?.email}</p>
        <p className="mb-2"><strong>Role:</strong> {user?.role ?? "customer"}</p>
        <div className="mt-4">
          <button onClick={() => logout()} className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600">Logout</button>
        </div>
      </div>
    </main>
  );
}
