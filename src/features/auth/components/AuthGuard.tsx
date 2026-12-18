"use client";

import { usePathname, useRouter } from "next/navigation";
import { type PropsWithChildren, useEffect } from "react";
import { Spinner } from "@/shared/components/ui/spinner";
import { safeAdminReturnPath } from "../redirect";
import { useAdminAuth } from "./AuthProvider";

export function AuthGuard({ children }: PropsWithChildren) {
  const { state } = useAdminAuth();
  const pathname = usePathname();
  const router = useRouter();
  const status = state.status;

  useEffect(() => {
    if (status === "unauthenticated" || status === "error") {
      const params = new URLSearchParams({
        next: safeAdminReturnPath(pathname),
      });
      router.replace(`/login?${params}`);
    }
  }, [pathname, router, status]);

  if (status === "authenticated") return children;

  return (
    <main className="grid flex-1 place-items-center" aria-busy="true">
      <output className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner aria-hidden="true" />
        در حال بررسی نشست
      </output>
    </main>
  );
}
