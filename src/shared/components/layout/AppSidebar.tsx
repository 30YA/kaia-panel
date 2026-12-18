"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { appConfig } from "@/core/config";
import { flattenNavigation } from "@/features/auth/authorization/navigation";
import { useAdminNavigation } from "@/features/auth/authorization/useAdminNavigation";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/shared/components/ui/sidebar";

export function AppSidebar() {
  const navigation = useAdminNavigation();
  const home = flattenNavigation(navigation.flatMap((group) => group.items))[0]
    ?.item;
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const closeMobile = () => setOpenMobile(false);

  return (
    <Sidebar
      collapsible="icon"
      dir={appConfig.direction}
      side={appConfig.direction === "rtl" ? "right" : "left"}
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            {home ? (
              <SidebarMenuButton size="lg" tooltip={appConfig.name} asChild>
                <Link
                  href={home.href}
                  aria-label={appConfig.name}
                  onClick={closeMobile}
                >
                  <Brand />
                </Link>
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton size="lg" asChild>
                <div>
                  <Brand />
                </div>
              </SidebarMenuButton>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="منوی مدیریت">
          {navigation.map((group) => (
            <SidebarGroup key={group.id}>
              <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {flattenNavigation(group.items).map(({ item, depth }) => (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        asChild
                        tooltip={item.title}
                        isActive={pathname === item.href}
                      >
                        <Link
                          href={item.href}
                          aria-current={
                            pathname === item.href ? "page" : undefined
                          }
                          onClick={closeMobile}
                        >
                          <item.icon aria-hidden="true" />
                          <span style={{ paddingInlineStart: depth * 12 }}>
                            {item.title}
                          </span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}

function Brand() {
  return (
    <>
      <span
        dir="ltr"
        className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground"
      >
        KAIA
      </span>
      <span className="font-semibold">مدیریت فروشگاه</span>
    </>
  );
}
