import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";

export default function useAuthGuard(redirect = "/login") {
  const { isAuthenticated, loading, verify } = useAuth();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!isAuthenticated) {
        const ok = await verify();
        if (!cancelled && !ok) router.push(redirect);
      }
    })();
    return () => { cancelled = true; };
  }, [isAuthenticated, redirect, router]);
}
