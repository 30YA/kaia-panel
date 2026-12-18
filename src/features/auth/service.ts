import { createMockAuthAdapter } from "./adapters/mock-auth.adapter";
import type { AuthenticationService } from "./types";

export function isMockAuthEnabled(environment: string | undefined) {
  return environment === "development" || environment === "test";
}

const unavailableAuth: AuthenticationService = {
  async login() {
    return { ok: false, error: "AUTH_UNAVAILABLE" };
  },
  async getSession() {
    return { status: "unauthenticated" };
  },
  async logout() {},
};

export function createAuthenticationService(
  environment: string | undefined,
  getStorage: () => Storage,
): AuthenticationService {
  return isMockAuthEnabled(environment)
    ? createMockAuthAdapter(getStorage)
    : unavailableAuth;
}

export const authenticationService =
  process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test"
    ? createAuthenticationService(
        process.env.NODE_ENV,
        () => window.sessionStorage,
      )
    : unavailableAuth;
