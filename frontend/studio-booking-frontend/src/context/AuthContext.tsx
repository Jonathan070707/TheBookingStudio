"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, apiJson } from "../lib/api";

type User = {
	id: number;
	name: string;
	email: string;
	role?: string;
};

type AuthContextValue = {
	user: User | null;
	token: string | null;
	isAuthenticated: boolean;
	loading: boolean;
	login: (email: string, password: string) => Promise<{ success: boolean; message?: string; retryAfterMs?: number }>;
	logout: () => void;
	verify: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth() {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error("useAuth must be used within AuthProvider");
	return ctx;
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
	const router = useRouter();
	const [user, setUser] = useState<User | null>(() => {
		try {
			const raw = typeof window !== "undefined" ? localStorage.getItem("user") : null;
			return raw ? JSON.parse(raw) : null;
		} catch {
			return null;
		}
	});
	const [token, setToken] = useState<string | null>(() => (typeof window !== "undefined" ? localStorage.getItem("token") : null));
	const [loading, setLoading] = useState<boolean>(false);
	const [lastVerifiedAt, setLastVerifiedAt] = useState<number>(0);
	let verifyPromiseRef = (globalThis as any).__authVerifyPromise as Promise<boolean> | undefined;

	const isAuthenticated = !!user && !!token;

	// login: call backend via next rewrite (/api/auth/login)
	async function login(email: string, password: string) {
		setLoading(true);
		try {
			const data = await apiJson("/api/auth/login", {
				method: "POST",
				body: JSON.stringify({ email, password }),
			});
			if (data?.success && data?.data?.token) {
				localStorage.setItem("token", data.data.token);
				if (data.data.user) localStorage.setItem("user", JSON.stringify(data.data.user));
				setToken(data.data.token);
				setUser(data.data.user || null);
				// Removed: await verify(); (avoid immediate second call causing 429)
				return { success: true };
			}
			return { success: false, message: data?.message || "Login failed" };
		} catch (err: any) {
			if (err?.status === 429) {
				// do not logout; just propagate cooldown info
				return { success: false, message: err.message, retryAfterMs: err.data?.retry_after_ms };
			}
			return { success: false, message: err?.message || "Network error. Please try again." };
		} finally {
			setLoading(false);
		}
	}

	function logout() {
		localStorage.removeItem("token");
		localStorage.removeItem("user");
		setToken(null);
		setUser(null);
		// navigate to login
		try {
			router.push("/login");
		} catch {
			// ignore if router unavailable
		}
	}

	async function verify() {
		const now = Date.now();
		// cooldown 60s
		if (isAuthenticated && now - lastVerifiedAt < 60000) return true;
		const t = typeof window !== "undefined" ? localStorage.getItem("token") : null;
		if (!t) {
			setUser(null);
			setToken(null);
			return false;
		}
		// single-flight
		if (verifyPromiseRef) return verifyPromiseRef;
		verifyPromiseRef = (async () => {
			try {
				const res = await apiFetch("/api/auth/profile", { method: "GET" });
				if (!res.ok) {
					if (res.status === 429) {
						// don't logout; keep current state
						return true;
					}
					logout();
					return false;
				}
				const data = await res.json();
				if (data?.success && data?.data) {
					setUser(data.data);
					localStorage.setItem("user", JSON.stringify(data.data));
					setLastVerifiedAt(Date.now());
					return true;
				}
				logout();
				return false;
			} catch {
				return false;
			} finally {
				(globalThis as any).__authVerifyPromise = undefined;
			}
		})();
		(globalThis as any).__authVerifyPromise = verifyPromiseRef;
		return verifyPromiseRef;
	}

	useEffect(() => {
		// on mount, try to verify existing token
		verify(); // initial single verify

		// handle global 401 events
		const onUnauthorized = () => {
			logout();
		};
		window.addEventListener("app:unauthorized", onUnauthorized);
		return () => {
			window.removeEventListener("app:unauthorized", onUnauthorized);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const value: AuthContextValue = {
		user,
		token,
		isAuthenticated,
		loading,
		login,
		logout,
		verify,
	};

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
