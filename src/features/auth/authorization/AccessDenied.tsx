"use client";

import { Shield } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { useAdminAuth } from "../components/AuthProvider";
import { flattenNavigation } from "./navigation";
import { useAdminNavigation } from "./useAdminNavigation";

export function AccessDenied() {
  const pathname = usePathname();
  const { logout } = useAdminAuth();
  const navigation = useAdminNavigation();
  const destination = flattenNavigation(
    navigation.flatMap((group) => group.items),
  ).find(({ item }) => item.href !== pathname)?.item;

  return (
    <div className="mx-auto w-full max-w-xl p-4 sm:p-6">
      <Card>
        <CardHeader>
          <Shield
            aria-hidden="true"
            className="mb-1 size-5 text-muted-foreground"
          />
          <CardTitle>
            <h1>دسترسی غیرمجاز</h1>
          </CardTitle>
          <CardDescription>
            شما مجوز لازم برای مشاهده این بخش را ندارید.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {destination ? (
            <Button asChild>
              <Link href={destination.href}>بازگشت به {destination.title}</Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              type="button"
              onClick={() => void logout()}
            >
              خروج از حساب
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
