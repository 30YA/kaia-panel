"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { clearSessionCache } from "@/core/utils/session-cache";
import { authenticationService } from "../service";
import type {
  AdminSession,
  AuthenticationState,
  LoginInput,
  LoginResult,
} from "../types";

interface AuthContextValue {
  state: AuthenticationState;
  login(input: LoginInput): Promise<LoginResult>;
  logout(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthenticationState>({
    status: "loading",
  });
  const queryClient = useQueryClient();
  const generation = useRef(0);
  const loggingOut = useRef(false);
  const accessScope = useRef<string | null>(null);
  const expiresAt =
    state.status === "authenticated" ? state.session.expiresAt : undefined;

  useEffect(() => {
    let active = true;
    async function resolveSession() {
      if (loggingOut.current) return;
      const current = generation.current;
      const session = await authenticationService.getSession();
      if (!active || current !== generation.current) return;
      const scope =
        session.status === "authenticated"
          ? sessionScope(session.session)
          : null;
      if (scope === null || scope !== accessScope.current)
        clearSessionCache(queryClient);
      accessScope.current = scope;
      setState((previous) =>
        previous.status === "unauthenticated" &&
        previous.reason === "expired" &&
        session.status === "unauthenticated" &&
        !session.reason
          ? previous
          : session,
      );
    }

    const timer =
      expiresAt === undefined
        ? undefined
        : window.setTimeout(
            resolveSession,
            Math.max(expiresAt - Date.now(), 0),
          );
    if (expiresAt === undefined) void resolveSession();
    window.addEventListener("focus", resolveSession);
    document.addEventListener("visibilitychange", resolveSession);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("focus", resolveSession);
      document.removeEventListener("visibilitychange", resolveSession);
    };
  }, [expiresAt, queryClient]);

  async function login(input: LoginInput) {
    const current = ++generation.current;
    const result = await authenticationService.login(input);
    if (result.ok && current === generation.current) {
      clearSessionCache(queryClient);
      accessScope.current = sessionScope(result.session);
      setState({ status: "authenticated", session: result.session });
    }
    return result;
  }

  async function logout() {
    if (loggingOut.current) return;
    loggingOut.current = true;
    generation.current++;
    accessScope.current = null;
    clearSessionCache(queryClient);
    setState({ status: "loading" });
    try {
      await authenticationService.logout();
    } catch {
      setState({ status: "error", error: "AUTH_UNAVAILABLE" });
      return;
    } finally {
      loggingOut.current = false;
    }
    setState({ status: "unauthenticated" });
  }

  return (
    <AuthContext.Provider value={{ state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is required");
  return context;
}

function sessionScope({ identity }: AdminSession): string {
  return JSON.stringify([identity.id, [...identity.permissions].sort()]);
}
