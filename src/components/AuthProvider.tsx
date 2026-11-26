"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { SafeUserDTO, UserRole } from "@/domain/entities";

interface OwnedBusinessInfo {
  id: number;
  name: string;
  city: string;
  address: string;
  contact: string;
  workingHours: string;
  commissionRate: number;
  status: string;
  description: string | null;
  imageUrl: string | null;
}

interface UserImpact {
  bagsRescued: number;
  moneySaved: number;
  co2SavedKg: number;
}

interface AuthContextValue {
  user: SafeUserDTO | null;
  business: OwnedBusinessInfo | null;
  impact: UserImpact;
  token: string | null;
  loading: boolean;
  authModalOpen: boolean;
  authModalMode: "login" | "register";
  authModalDefaultRole: UserRole;
  openAuthModal: (mode?: "login" | "register", defaultRole?: UserRole) => void;
  closeAuthModal: () => void;
  refreshSession: () => Promise<void>;
  quickDemoLogin: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const EMPTY_IMPACT: UserImpact = {
  bagsRescued: 0,
  moneySaved: 0,
  co2SavedKg: 0,
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SafeUserDTO | null>(null);
  const [business, setBusiness] = useState<OwnedBusinessInfo | null>(null);
  const [impact, setImpact] = useState<UserImpact>(EMPTY_IMPACT);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">(
    "login"
  );
  const [authModalDefaultRole, setAuthModalDefaultRole] =
    useState<UserRole>("Customer");

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/users/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        setBusiness(null);
        setImpact(EMPTY_IMPACT);
        setToken(null);
        return;
      }
      const data = await res.json();
      setUser(data.user ?? null);
      setBusiness(data.business ?? null);
      setImpact(data.impact ?? EMPTY_IMPACT);
      setToken(data.token ?? null);
    } catch {
      setUser(null);
      setBusiness(null);
      setImpact(EMPTY_IMPACT);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const openAuthModal = useCallback(
    (mode: "login" | "register" = "login", defaultRole: UserRole = "Customer") => {
      setAuthModalMode(mode);
      setAuthModalDefaultRole(defaultRole);
      setAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const quickDemoLogin = useCallback(
    async (role: UserRole) => {
      const credentials =
        role === "Business"
          ? { email: "bakery@crumbsave.app", password: "Bakery123!" }
          : { email: "ana@crumbsave.app", password: "Customer123!" };

      const res = await fetch("/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      if (res.ok) {
        await refreshSession();
        setAuthModalOpen(false);
      }
    },
    [refreshSession]
  );

  const logout = useCallback(async () => {
    await fetch("/api/users/logout", { method: "POST" });
    setUser(null);
    setBusiness(null);
    setImpact(EMPTY_IMPACT);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        impact,
        token,
        loading,
        authModalOpen,
        authModalMode,
        authModalDefaultRole,
        openAuthModal,
        closeAuthModal,
        refreshSession,
        quickDemoLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
