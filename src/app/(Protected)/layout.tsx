import { redirect } from "next/navigation";
import { AuthGuard } from "@/features/auth/components/AuthGuard";
import { isMockAuthEnabled } from "@/features/auth/service";
import { AppShell } from "@/shared/components/layout/AppShell";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) redirect("/login");

  return (
    <AuthGuard>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
