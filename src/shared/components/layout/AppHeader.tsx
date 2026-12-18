"use client";

import { Moon, Search, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState } from "react";
import { normalizePersianSearch } from "@/core/utils/persian";
import { flattenNavigation } from "@/features/auth/authorization/navigation";
import { useAdminNavigation } from "@/features/auth/authorization/useAdminNavigation";
import { AccountMenu } from "@/features/auth/components/AccountMenu";
import { Button } from "@/shared/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import { Separator } from "@/shared/components/ui/separator";
import { SidebarTrigger } from "@/shared/components/ui/sidebar";

export function AppHeader() {
  const navigation = useAdminNavigation();
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60 px-4 sm:px-6">
      <SidebarTrigger aria-label="تغییر وضعیت منو" />
      <Separator
        orientation="vertical"
        className="h-5 data-vertical:self-center"
      />

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="min-w-0 max-w-xs flex-1 justify-start bg-muted/40"
          >
            <Search aria-hidden="true" />
            جستجوی صفحه
          </Button>
        </DialogTrigger>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>جستجوی صفحه</DialogTitle>
            <DialogDescription>
              نام یکی از صفحه‌های پنل را وارد کنید.
            </DialogDescription>
          </DialogHeader>
          <Command
            label="صفحه‌های پنل"
            filter={(value, query) =>
              Number(
                normalizePersianSearch(value).includes(
                  normalizePersianSearch(query),
                ),
              )
            }
          >
            <CommandInput placeholder="نام صفحه" />
            <CommandList>
              <CommandEmpty>صفحه‌ای یافت نشد.</CommandEmpty>
              {flattenNavigation(
                navigation.flatMap((group) => group.items),
              ).map(({ item }) => (
                <CommandItem
                  key={item.id}
                  value={item.title}
                  onSelect={() => {
                    setSearchOpen(false);
                    router.push(item.href);
                  }}
                >
                  {item.title}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>

      <Button
        variant="ghost"
        size="icon"
        className="ms-auto shrink-0"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        aria-label="تغییر تم"
      >
        <Sun
          aria-hidden="true"
          className="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90"
        />
        <Moon
          aria-hidden="true"
          className="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0"
        />
      </Button>
      <AccountMenu />
    </header>
  );
}
