"use client";

import { formatPersianNumber } from "@/core/utils/persian";
import { sizeGuidesPath } from "@/features/auth/redirect";
import type {
  Color,
  ColorFields,
  GuideFields,
  Size,
  SizeFields,
  SizeGuide,
} from "../model";
import { attributeServices } from "../service";
import { AttributeDialog, Swatch } from "./AttributeDialog";
import { AttributeList } from "./AttributeList";

export function ColorsPage() {
  return (
    <AttributeList<Color, ColorFields>
      config={{
        key: "colors",
        title: "رنگ‌ها",
        singular: "رنگ",
        description: "رنگ‌های قابل استفاده در کاتالوگ را مدیریت کنید.",
        service: attributeServices.colors,
        name: (row) => row.name,
        editor: (props) => <AttributeDialog kind="color" {...props} />,
        columns: () => [
          {
            id: "swatch",
            header: "نمونه",
            cell: ({ row }) => <Swatch hex={row.original.hexCode} />,
          },
          { accessorKey: "name", header: "نام رنگ" },
          {
            accessorKey: "slug",
            header: "اسلاگ",
            cell: ({ row }) => <bdi dir="ltr">{row.original.slug}</bdi>,
          },
          {
            accessorKey: "hexCode",
            header: "کد HEX",
            cell: ({ row }) => <bdi dir="ltr">{row.original.hexCode}</bdi>,
          },
          {
            accessorKey: "sortOrder",
            header: "ترتیب نمایش",
            cell: ({ row }) => formatPersianNumber(row.original.sortOrder),
          },
        ],
      }}
    />
  );
}

export function SizesPage() {
  return (
    <AttributeList<Size, SizeFields>
      config={{
        key: "sizes",
        title: "سایزها",
        singular: "سایز",
        description: "عنوان، کد و ترتیب نمایش سایزهای کاتالوگ را تنظیم کنید.",
        service: attributeServices.sizes,
        name: (row) => row.displayName,
        editor: (props) => <AttributeDialog kind="size" {...props} />,
        columns: () => [
          {
            accessorKey: "code",
            header: "کد سایز",
            cell: ({ row }) => <bdi dir="ltr">{row.original.code}</bdi>,
          },
          { accessorKey: "displayName", header: "عنوان نمایشی" },
          {
            accessorKey: "sortOrder",
            header: "ترتیب نمایش",
            cell: ({ row }) => formatPersianNumber(row.original.sortOrder),
          },
        ],
      }}
    />
  );
}

export function SizeGuidesPage() {
  return (
    <AttributeList<SizeGuide, GuideFields>
      config={{
        key: "size-guides",
        title: "راهنمای سایز",
        singular: "راهنمای سایز",
        description:
          "جدول اندازه‌های لباس را برای دسته‌بندی‌های سازگار مدیریت کنید.",
        service: attributeServices.guides,
        name: (row) => row.name,
        routes: {
          create: `${sizeGuidesPath}/new`,
          edit: (id) => `${sizeGuidesPath}/${encodeURIComponent(id)}/edit`,
        },
        columns: (labels) => [
          { accessorKey: "name", header: "نام راهنما" },
          {
            id: "categories",
            header: "دسته‌بندی‌های سازگار",
            cell: ({ row }) =>
              row.original.compatibleCategoryIds
                .map((id) => labels.get(id) ?? id)
                .join("، "),
          },
          {
            id: "sizeCount",
            header: "تعداد سایزها",
            cell: ({ row }) => formatPersianNumber(row.original.rows.length),
          },
          { id: "unit", header: "واحد", cell: () => "سانتی‌متر" },
        ],
      }}
    />
  );
}
