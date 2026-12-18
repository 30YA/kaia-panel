"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Spinner } from "@/shared/components/ui/spinner";
import { AccessDenied } from "../authorization/AccessDenied";
import { resolveAuthorizedDestination } from "../authorization/navigation";
import { useAdminNavigation } from "../authorization/useAdminNavigation";
import type { AuthenticationError } from "../types";
import { useAdminAuth } from "./AuthProvider";

const messages: Record<AuthenticationError, string> = {
  INVALID_CREDENTIALS: "شناسه یا رمز آزمایشی نادرست است.",
  ACCOUNT_DISABLED: "این حساب آزمایشی غیرفعال است.",
  AUTH_UNAVAILABLE: "نشست آزمایشی در دسترس نیست.",
};

export function LoginForm({
  destination,
  instructions,
}: {
  destination: string;
  instructions: ReactNode;
}) {
  const { state, login } = useAdminAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);

  const navigation = useAdminNavigation();
  const authorizedDestination = resolveAuthorizedDestination(
    destination,
    navigation,
  );
  useEffect(() => {
    if (state.status === "authenticated" && authorizedDestination)
      router.replace(authorizedDestination);
  }, [authorizedDestination, router, state.status]);

  if (state.status === "authenticated" && !authorizedDestination) {
    return (
      <main className="flex-1">
        <AccessDenied />
      </main>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      submitting.current ||
      state.status === "loading" ||
      state.status === "authenticated"
    )
      return;
    const form = new FormData(event.currentTarget);
    const identifier = String(form.get("identifier") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!identifier || !password) {
      setError("شناسه و رمز آزمایشی را وارد کنید.");
      return;
    }

    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const result = await login({ identifier, password });
      if (!result.ok) setError(messages[result.error]);
    } catch {
      setError(messages.AUTH_UNAVAILABLE);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  const resolving =
    state.status === "loading" || state.status === "authenticated";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <bdi className="w-fit rounded-md bg-primary px-2 py-1 text-sm font-bold text-primary-foreground">
            KAIA
          </bdi>
          <CardTitle>
            <h1>ورود به پنل مدیریت</h1>
          </CardTitle>
          <CardDescription>
            ورود ویژهٔ کارکنان مجاز فروشگاه کایا است.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {resolving ? (
            <output className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner aria-hidden="true" />
              در حال بررسی نشست
            </output>
          ) : (
            <form
              className="space-y-4"
              onSubmit={submit}
              noValidate
              aria-busy={pending}
            >
              {instructions}
              <div className="space-y-2">
                <Label htmlFor="admin-identifier">شناسهٔ آزمایشی</Label>
                <Input
                  id="admin-identifier"
                  name="identifier"
                  dir="ltr"
                  autoComplete="off"
                  required
                  maxLength={100}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-password">رمز آزمایشی</Label>
                <Input
                  id="admin-password"
                  name="password"
                  type="password"
                  dir="ltr"
                  autoComplete="off"
                  required
                  maxLength={100}
                />
              </div>
              {error || state.status === "error" ? (
                <p role="alert" className="text-sm text-destructive">
                  {error || messages.AUTH_UNAVAILABLE}
                </p>
              ) : null}
              {state.status === "unauthenticated" &&
              state.reason === "expired" ? (
                <output className="text-sm text-muted-foreground">
                  نشست آزمایشی منقضی شده است.
                </output>
              ) : null}
              <Button className="w-full" type="submit" disabled={pending}>
                {pending && <Spinner aria-hidden="true" />}
                {pending ? "در حال ورود" : "ورود آزمایشی"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
