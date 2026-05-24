"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import { ApiError, auth as authApi, type User } from "@/lib/api";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PUBLIC_ROUTES = ["/login"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const isPublic = PUBLIC_ROUTES.includes(pathname);

  const tryRefreshAndMe = useCallback(async () => {
    try {
      const me = await authApi.me();
      setUser(me);
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        try {
          const { user: refreshedUser } = await authApi.refresh();
          setUser(refreshedUser);
          return true;
        } catch {
          setUser(null);
          return false;
        }
      }
      setUser(null);
      return false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ok = await tryRefreshAndMe();
      if (cancelled) return;
      setLoading(false);
      if (!ok && !isPublic) {
        router.replace("/login");
      } else if (ok && isPublic) {
        router.replace("/");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh on tab focus to keep session alive
  useEffect(() => {
    if (!user) return;
    const onFocus = () => {
      authApi.refresh().catch(() => {
        setUser(null);
        router.replace("/login");
      });
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [user, router]);

  const login = useCallback(
    async (username: string, password: string) => {
      const { user: loggedIn } = await authApi.login(username, password);
      setUser(loggedIn);
      router.replace("/");
    },
    [router],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      router.replace("/login");
    }
  }, [router]);

  const refresh = useCallback(async () => {
    const { user: u } = await authApi.refresh();
    setUser(u);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout, refresh }),
    [user, loading, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
