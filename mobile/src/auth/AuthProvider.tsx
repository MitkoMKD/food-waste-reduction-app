import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiRequest, clearToken, saveToken } from "../lib/api";
import type { SafeUser, UserImpact, UserRole } from "../types/api";

interface AuthContextValue {
  user: SafeUser | null;
  impact: UserImpact | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [impact, setImpact] = useState<UserImpact | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const profile = await apiRequest<{
        user: SafeUser;
        impact: UserImpact;
      }>("/users/me");
      setUser(profile.user);
      setImpact(profile.impact);
    } catch (error) {
      if (error instanceof Error && "status" in error && error.status === 401) {
        await clearToken();
        setUser(null);
        setImpact(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiRequest<{ user: SafeUser; token: string }>(
      "/users/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }
    );
    await saveToken(result.token);
    setUser(result.user);
    setLoading(true);
    try {
      const profile = await apiRequest<{ impact: UserImpact }>("/users/me");
      setImpact(profile.impact);
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
    }) => {
      const result = await apiRequest<{ user: SafeUser; token: string }>(
        "/users/register",
        {
          method: "POST",
          body: JSON.stringify(input),
        }
      );
      await saveToken(result.token);
      setUser(result.user);
      setImpact({ bagsRescued: 0, moneySaved: 0, co2SavedKg: 0 });
    },
    []
  );

  const logout = useCallback(async () => {
    await clearToken();
    setUser(null);
    setImpact(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, impact, loading, login, register, logout, refreshSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}