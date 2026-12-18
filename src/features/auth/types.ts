import type { Permission } from "./authorization/permissions";

export type AdminAccountStatus = "active" | "disabled";

export interface AdminIdentity {
  id: string;
  displayName: string;
  identifier: string;
  accountStatus: AdminAccountStatus;
  displayRole: string;
  roleIds: readonly string[];
  permissions: readonly Permission[];
}

export interface AdminSession {
  identity: AdminIdentity;
  expiresAt: number;
}

export interface LoginInput {
  identifier: string;
  password: string;
}

export type AuthenticationError =
  | "INVALID_CREDENTIALS"
  | "ACCOUNT_DISABLED"
  | "AUTH_UNAVAILABLE";

export type SessionResolution =
  | { status: "authenticated"; session: AdminSession }
  | { status: "unauthenticated"; reason?: "expired" }
  | { status: "error"; error: "AUTH_UNAVAILABLE" };

export type AuthenticationState = { status: "loading" } | SessionResolution;

export type LoginResult =
  | { ok: true; session: AdminSession }
  | { ok: false; error: AuthenticationError };

export interface AuthenticationService {
  login(input: LoginInput): Promise<LoginResult>;
  getSession(): Promise<SessionResolution>;
  logout(): Promise<void>;
}
