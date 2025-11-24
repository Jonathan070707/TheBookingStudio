export async function apiFetch(input: RequestInfo, init: RequestInit = {}) {
	// normalize method
	const method = (init.method || "GET").toString().toUpperCase();

	// Ensure headers object (use Headers for proper merging)
	const headers = new Headers(init.headers || {});

	// Only set Content-Type for requests that normally have a body
	if (method !== "GET" && method !== "HEAD") {
		if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
	}

	// Attach token if present
	const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
	if (token) headers.set("Authorization", `Bearer ${token}`);

	const res = await fetch(input, { ...init, headers });

	// Emit global event for unauthorized so AuthContext can react
	if (res.status === 401 && typeof window !== "undefined") {
		window.dispatchEvent(new Event("app:unauthorized"));
	}

	return res;
}

// helper: fetch + parse JSON (or text) and throw on non-ok with parsed payload
export async function apiJson(input: RequestInfo, init: RequestInit = {}) {
	const res = await apiFetch(input, init);
	const text = await res.text();
	let parsed: any = null;
	try {
		parsed = text ? JSON.parse(text) : null;
	} catch {
		parsed = text;
	}

	// handle 429
	if (res.status === 429 || (parsed && parsed.error === "rate limit exceeded")) {
		// changed: do not throw; return meta object so caller can decide
		return {
			success: false,
			error: "rate_limit",
			retry_after_ms: parsed?.retry_after_ms || 0,
			message: `Rate limit exceeded${parsed?.retry_after_ms ? `, retry after ~${Math.ceil(parsed.retry_after_ms/1000)}s` : ""}.`
		};
	}

	if (!res.ok) {
		const message =
			(parsed && (parsed.message || parsed.error)) ||
			res.statusText ||
			`HTTP ${res.status}`;
		const err: any = new Error(message);
		err.status = res.status;
		err.data = parsed;
		throw err;
	}

	return parsed;
}
