"use client";
import { Fragment, type ReactNode } from "react";
import { useCatalogActor } from "@/features/products/components/catalog-ui";

export function SessionScope({ children }: { children: ReactNode }) {
  const actor = useCatalogActor();
  return actor ? (
    <Fragment key={JSON.stringify([actor.id, actor.permissions])}>
      {children}
    </Fragment>
  ) : null;
}
