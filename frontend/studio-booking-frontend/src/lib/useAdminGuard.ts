import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";

export default function useAdminGuard(redirect = "/login") {
  const { user, isAuthenticated, loading, verify } = useAuth();
  const router = useRouter();

  useEffect(() => {
    (async () => {
      // Wait for auth to finish loading
      if (loading) return;

      // Verify token first
      await verify();

      // After verification, check auth status
      if (!isAuthenticated) {
        router.push(redirect);
      } else if (user && user.role !== "admin") {
        router.push("/studios"); // Redirect non-admin to studios
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, isAuthenticated, user?.role]);
}
