"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiJson } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../components/Toast";

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || !passwordConfirmation) {
      toast.push("All fields are required.", "error");
      return;
    }
    if (password.length < 6) {
      toast.push("Password must be at least 6 characters.", "error");
      return;
    }
    if (password !== passwordConfirmation) {
      toast.push("Passwords do not match.", "error");
      return;
    }

    setLoading(true);
    try {
      const payload = { name, email, password, password_confirmation: passwordConfirmation };
      const data = await apiJson("/api/auth/register", { method: "POST", body: JSON.stringify(payload) });
      if (data?.success) {
        toast.push("Registration successful. Logging you in...", "success");
        const res = await login(email, password);
        if (res.success) {
          router.push("/studios");
          return;
        } else {
          router.push("/login");
          return;
        }
      } else {
        toast.push(data?.message || "Registration failed.", "error");
      }
    } catch (e: any) {
      const payload = e?.data ? (typeof e.data === "object" ? JSON.stringify(e.data) : String(e.data)) : e?.message;
      toast.push(`${e?.message || "Bad Request"}: ${payload}`, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto mt-12 p-6 bg-white rounded-md shadow-sm">
      <h1 className="text-2xl font-semibold mb-4">Register</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm">
          <div className="mb-1">Name</div>
          <input className="w-full px-3 py-2 border rounded-md" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>

        <label className="block text-sm">
          <div className="mb-1">Email</div>
          <input className="w-full px-3 py-2 border rounded-md" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>

        <label className="block text-sm">
          <div className="mb-1">Password</div>
          <input className="w-full px-3 py-2 border rounded-md" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>

        <label className="block text-sm">
          <div className="mb-1">Confirm Password</div>
          <input className="w-full px-3 py-2 border rounded-md" type="password" value={passwordConfirmation} onChange={(e) => setPasswordConfirmation(e.target.value)} required />
        </label>

        <div>
          <button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-60">
            {loading ? "Registering..." : "Register"}
          </button>
        </div>
      </form>

      <p className="mt-6 text-sm text-gray-500">
        Already have an account? <a href="/login" className="text-blue-600">Login</a>
      </p>
    </main>
  );
}
