import { LoginForm } from "@/features/auth/components/LoginForm";
import { safeAdminReturnPath } from "@/features/auth/redirect";
import { isMockAuthEnabled } from "@/features/auth/service";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

export const metadata = {
  title: "ورود",
  description: "ورود کارکنان به پنل مدیریت کایا",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <bdi className="font-bold">KAIA</bdi>
            <CardTitle>
              <h1>ورود به پنل مدیریت</h1>
            </CardTitle>
            <CardDescription>
              ورود کارکنان در این محیط هنوز فعال نشده است.
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  return (
    <LoginForm
      destination={safeAdminReturnPath((await searchParams).next)}
      instructions={
        <p className="text-sm text-muted-foreground">
          ورود آزمایشی برای توسعه محلی. شناسهٔ <bdi>demo-manager</bdi> یا{" "}
          <bdi>demo-staff</bdi> یا <bdi>demo-owner</bdi> و رمز{" "}
          <bdi>kaia-demo</bdi> را وارد کنید.
        </p>
      }
    />
  );
}
