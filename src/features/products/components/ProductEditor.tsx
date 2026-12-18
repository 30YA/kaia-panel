"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { formatPersianNumber, formatToman } from "@/core/utils/persian";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import {
  StockBadge,
  number as stockNumber,
} from "@/features/inventory/components/inventory-ui";
import {
  ProductInventory,
  useProductInventory,
} from "@/features/inventory/components/ProductInventory";
import { MediaThumbnail } from "@/features/media/MediaUi";
import { parseLocalizedMeasurement } from "@/features/product-attributes/model";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Label } from "@/shared/components/ui/label";
import { Toaster } from "@/shared/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { Textarea } from "@/shared/components/ui/textarea";
import {
  effectivePrice,
  type Price,
  type Product,
  type ProductGeneral,
  type Variant,
} from "../model";
import { products } from "../service";
import {
  Choice,
  catalogDependencies,
  Field,
  mediaKey,
  PriceLabel,
  productKey,
  QueryState,
  statusLabels,
  useCatalogActor,
  useCatalogCommand,
  useCatalogReferences,
} from "./catalog-ui";

type Refs = Awaited<ReturnType<typeof products.references>>;
const skip = "none";

export function ProductEditor({
  id,
  preview = false,
}: {
  id?: string;
  preview?: boolean;
}) {
  const actor = useCatalogActor();
  return actor ? (
    <EditorData
      key={JSON.stringify([id, actor.id, actor.permissions])}
      id={id}
      preview={preview}
    />
  ) : null;
}

function EditorData({ id, preview }: { id?: string; preview: boolean }) {
  const actor = useCatalogActor();
  const refs = useCatalogReferences(actor);
  const detail = useQuery({
    queryKey: [...productKey, "detail", actor?.id, id],
    queryFn: () => products.get(actor, id ?? ""),
    enabled: Boolean(id),
  });
  if (refs.isError || detail.isError || !refs.data || (id && !detail.data)) {
    return (
      <QueryState
        pending={!refs.isError && !detail.isError}
        error={refs.error ?? detail.error}
        retry={() => {
          void refs.refetch();
          if (id) void detail.refetch();
        }}
      />
    );
  }
  return preview && detail.data ? (
    <Preview product={detail.data} refs={refs.data} />
  ) : (
    <Editor
      product={detail.data}
      refs={refs.data}
      reload={() => void detail.refetch()}
    />
  );
}

function Editor({
  product,
  refs,
  reload,
}: {
  product?: Product;
  refs: Refs;
  reload: () => void;
}) {
  const router = useRouter();
  const { can } = usePermissions();
  const params = useSearchParams();
  const [section, setSection] = useState(
    product && params.get("section") === "publication"
      ? "publication"
      : "general",
  );
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState<"archive" | "discard" | null>(null);
  const [next, setNext] = useState("");
  const task = useCatalogCommand();
  const editable =
    product?.status !== "archived" &&
    can(product ? p.productsUpdate : p.productsCreate);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function move(value: string) {
    if (task.pending) return;
    if (dirty) {
      setNext(value);
      setConfirm("discard");
    } else if (value.startsWith("/")) router.push(value);
    else setSection(value);
  }
  return (
    <div className="mx-auto w-full max-w-6xl min-w-0 space-y-4 p-4 sm:p-6">
      <Toaster dir="rtl" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{product?.name ?? "محصول جدید"}</h1>
          {product && (
            <div className="mt-1 flex gap-2">
              <Badge variant="outline">{statusLabels[product.status]}</Badge>
              <bdi dir="ltr" className="text-sm text-muted-foreground">
                {product.id}
              </bdi>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => move("/products")}>
            بازگشت به محصولات
          </Button>
          {product && (
            <Button
              variant="outline"
              onClick={() =>
                move(`/products/${encodeURIComponent(product.id)}/preview`)
              }
            >
              پیش‌نمایش
            </Button>
          )}
          {product &&
            product.status !== "archived" &&
            can(p.productsArchive) && (
              <Button
                variant="outline"
                disabled={dirty || task.pending}
                onClick={() => setConfirm("archive")}
              >
                آرشیو محصول
              </Button>
            )}
        </div>
      </div>
      {task.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 text-sm text-destructive"
        >
          {task.error}
          {product && (
            <Button size="sm" variant="outline" onClick={reload}>
              بازخوانی داده
            </Button>
          )}
        </div>
      )}
      <Tabs value={section} onValueChange={move}>
        {product && (
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="general">اطلاعات و دسته‌بندی</TabsTrigger>
            <TabsTrigger value="content">محتوا</TabsTrigger>
            <TabsTrigger value="variants">تنوع و SKU</TabsTrigger>
            <TabsTrigger value="prices">قیمت</TabsTrigger>
            <TabsTrigger value="media">رسانه</TabsTrigger>
            {can(p.inventoryRead) && (
              <TabsTrigger value="inventory">موجودی</TabsTrigger>
            )}
            <TabsTrigger value="publication">آمادگی انتشار</TabsTrigger>
          </TabsList>
        )}
        <TabsContent value="general">
          <General
            key={product?.revision ?? "new"}
            product={product}
            refs={refs}
            disabled={!editable || task.pending}
            changed={setDirty}
            save={(fields) =>
              void task.run(
                product ? p.productsUpdate : p.productsCreate,
                (actor) =>
                  product
                    ? products.updateGeneral(
                        actor,
                        product.id,
                        product.revision,
                        fields,
                      )
                    : products.create(actor, fields),
                (saved) => {
                  setDirty(false);
                  if (!product)
                    router.push(`/products/${encodeURIComponent(saved.id)}`);
                },
                catalogDependencies,
              )
            }
          />
        </TabsContent>
        {product && (
          <>
            <TabsContent value="content">
              <ContentForm
                key={product.revision}
                product={product}
                changed={setDirty}
                disabled={!editable || task.pending}
                save={(content) =>
                  void task.run(
                    p.productsUpdate,
                    (actor) =>
                      products.updateContent(
                        actor,
                        product.id,
                        product.revision,
                        content,
                      ),
                    () => setDirty(false),
                  )
                }
              />
            </TabsContent>
            <TabsContent value="variants">
              <Variants
                key={product.revision}
                product={product}
                refs={refs}
                changed={setDirty}
              />
            </TabsContent>
            <TabsContent value="prices">
              <Prices
                key={product.revision}
                product={product}
                changed={setDirty}
              />
            </TabsContent>
            <TabsContent value="media">
              <Gallery
                key={product.revision}
                product={product}
                refs={refs}
                changed={setDirty}
              />
            </TabsContent>
            {can(p.inventoryRead) && (
              <TabsContent value="inventory">
                <ProductInventory id={product.id} />
              </TabsContent>
            )}
            <TabsContent value="publication">
              <Publication product={product} />
            </TabsContent>
          </>
        )}
      </Tabs>
      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "archive"
                ? `آرشیو «${product?.name}»`
                : "خروج بدون ذخیره"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "archive"
                ? `وضعیت فعلی: ${product ? statusLabels[product.status] : ""}. محصول از انتشار خارج می‌شود. شناسه، تنوع‌ها، SKU و رسانه‌های مشترک حفظ می‌شوند.`
                : "تغییرات ذخیره نشده‌اند."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirm === "archive" && product)
                  void task.run(
                    p.productsArchive,
                    (actor) =>
                      products.archive(actor, product.id, product.revision),
                    undefined,
                    catalogDependencies,
                  );
                else {
                  setDirty(false);
                  if (next.startsWith("/")) router.push(next);
                  else setSection(next);
                }
              }}
            >
              {confirm === "archive" ? "تأیید آرشیو" : "خروج بدون ذخیره"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function General({
  product,
  refs,
  disabled,
  changed,
  save,
}: {
  product?: Product;
  refs: Refs;
  disabled: boolean;
  changed: (dirty: boolean) => void;
  save: (value: ProductGeneral) => void;
}) {
  const [fields, setFields] = useState<ProductGeneral>(
    product
      ? {
          name: product.name,
          slug: product.slug,
          categoryId: product.categoryId,
          collectionIds: product.collectionIds,
          sizeGuideId: product.sizeGuideId,
        }
      : {
          name: "",
          slug: "",
          categoryId: "",
          collectionIds: [],
          sizeGuideId: null,
        },
  );
  const modify = (patch: Partial<ProductGeneral>) => {
    changed(true);
    setFields({ ...fields, ...patch });
  };
  const locked = disabled || product?.status === "published";
  return (
    <form
      className="grid gap-4 rounded-lg border p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled) save(fields);
      }}
    >
      <Field
        id="product-name"
        label="نام محصول"
        value={fields.name}
        onChange={(name) => modify({ name })}
        disabled={disabled}
      />
      <Field
        id="product-slug"
        label="اسلاگ"
        value={fields.slug}
        onChange={(slug) => modify({ slug })}
        disabled={locked}
        ltr
      />
      <Choice
        label="دسته‌بندی محصول"
        value={fields.categoryId}
        disabled={locked}
        onChange={(categoryId) => modify({ categoryId })}
        choices={refs.categories
          .filter((c) => c.status === "active" || c.id === fields.categoryId)
          .map((c) => ({
            value: c.id,
            label: c.status === "active" ? c.name : `${c.name} (آرشیوشده)`,
          }))}
      />
      <fieldset className="flex flex-wrap gap-3" disabled={disabled}>
        <legend className="mb-2 text-sm font-medium">کالکشن‌ها</legend>
        {refs.collections
          .filter(
            (c) =>
              c.status === "published" || fields.collectionIds.includes(c.id),
          )
          .map((c) => (
            <Label key={c.id}>
              <Checkbox
                checked={fields.collectionIds.includes(c.id)}
                onCheckedChange={(checked) =>
                  modify({
                    collectionIds: checked
                      ? [...fields.collectionIds, c.id]
                      : fields.collectionIds.filter((id) => id !== c.id),
                  })
                }
              />
              {c.name}
              {c.status !== "published" && " (غیرفعال)"}
            </Label>
          ))}
      </fieldset>
      <Choice
        label="راهنمای سایز سازگار"
        value={fields.sizeGuideId ?? skip}
        onChange={(value) =>
          modify({ sizeGuideId: value === skip ? null : value })
        }
        disabled={disabled}
        choices={[
          { value: skip, label: "بدون راهنمای سایز" },
          ...refs.guides
            .filter(
              (g) =>
                (g.status === "active" &&
                  g.compatibleCategoryIds.includes(fields.categoryId)) ||
                g.id === fields.sizeGuideId,
            )
            .map((g) => ({ value: g.id, label: g.name })),
        ]}
      />
      {!disabled && (
        <Button type="submit" className="w-fit">
          {product ? "ذخیره اطلاعات" : "ایجاد پیش‌نویس"}
        </Button>
      )}
    </form>
  );
}

function ContentForm({
  product,
  changed,
  disabled,
  save,
}: {
  product: Product;
  changed: (dirty: boolean) => void;
  disabled: boolean;
  save: (value: Product["content"]) => void;
}) {
  const [description, setDescription] = useState(product.content.description);
  const [designNote, setDesignNote] = useState(product.content.designNote);
  const [specs, setSpecs] = useState(
    product.content.specifications
      .map(({ label, value }) => `${label}: ${value}`)
      .join("\n"),
  );
  const [care, setCare] = useState(product.content.care.join("\n"));
  const [invalid, setInvalid] = useState(false);
  const fields: {
    id: string;
    label: string;
    value: string;
    set: (value: string) => void;
  }[] = [
    {
      id: "description",
      label: "توضیحات محصول",
      value: description,
      set: setDescription,
    },
    {
      id: "design",
      label: "یادداشت طرح",
      value: designNote,
      set: setDesignNote,
    },
    {
      id: "specs",
      label: "مشخصات (عنوان: مقدار، هر مورد در یک سطر)",
      value: specs,
      set: setSpecs,
    },
    {
      id: "care",
      label: "مراقبت (هر مورد در یک سطر)",
      value: care,
      set: setCare,
    },
  ];
  return (
    <form
      className="grid gap-4 rounded-lg border p-4"
      onSubmit={(event) => {
        event.preventDefault();
        const specifications = specs
          .split("\n")
          .filter((line) => line.trim())
          .map((line) => {
            const index = line.indexOf(":");
            return index < 0
              ? { label: "", value: "" }
              : {
                  label: line.slice(0, index).trim(),
                  value: line.slice(index + 1).trim(),
                };
          });
        if (specifications.some(({ label, value }) => !label || !value)) {
          setInvalid(true);
          return;
        }
        setInvalid(false);
        save({
          description,
          designNote,
          specifications,
          care: care
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
        });
      }}
    >
      {fields.map((field) => (
        <div key={field.id} className="grid gap-1">
          <Label htmlFor={field.id}>{field.label}</Label>
          <Textarea
            id={field.id}
            disabled={disabled}
            value={field.value}
            onChange={(event) => {
              field.set(event.target.value);
              changed(true);
            }}
          />
        </div>
      ))}
      {invalid && (
        <p role="alert" className="text-destructive">
          مشخصات را به صورت «عنوان: مقدار» وارد کنید.
        </p>
      )}
      {!disabled && (
        <Button type="submit" className="w-fit">
          ذخیره محتوا
        </Button>
      )}
    </form>
  );
}

function Variants({
  product,
  refs,
  changed,
}: {
  product: Product;
  refs: Refs;
  changed: (dirty: boolean) => void;
}) {
  const { can } = usePermissions();
  const inventory = useProductInventory([product.id]);
  const stocks = new Map(inventory.data?.map((row) => [row.variantId, row]));
  const viewStock = can(p.inventoryRead);
  const task = useCatalogCommand();
  const [colors, setColors] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [batch, setBatch] = useState<
    { colorId: string; sizeId: string; sku: string; include: boolean }[]
  >([]);
  const [skuEdit, setSkuEdit] = useState<{ id: string; text: string } | null>(
    null,
  );
  const [archive, setArchive] = useState<Variant | null>(null);
  const editable = can(p.productsUpdate) && product.status === "draft";
  const combinations = colors.flatMap((colorId) =>
    sizes.map((sizeId) => ({ colorId, sizeId })),
  );
  const missing = combinations.filter(
    (pair) =>
      !product.variants.some(
        (v) => v.colorId === pair.colorId && v.sizeId === pair.sizeId,
      ),
  );
  const colorName = (id: string) =>
    refs.colors.find((item) => item.id === id)?.name ?? id;
  const sizeName = (id: string) =>
    refs.sizes.find((item) => item.id === id)?.code ?? id;
  return (
    <div className="space-y-4 rounded-lg border p-4">
      {editable && (
        <div className="space-y-3">
          <fieldset className="flex flex-wrap gap-3" disabled={task.pending}>
            <legend className="mb-2 text-sm">رنگ‌ها</legend>
            {refs.colors
              .filter((c) => c.status === "active")
              .map((c) => (
                <Label key={c.id}>
                  <Checkbox
                    checked={colors.includes(c.id)}
                    onCheckedChange={(checked) => {
                      setColors(
                        checked
                          ? [...colors, c.id]
                          : colors.filter((id) => id !== c.id),
                      );
                      setBatch([]);
                      changed(false);
                    }}
                  />
                  {c.name}
                </Label>
              ))}
          </fieldset>
          <fieldset className="flex flex-wrap gap-3" disabled={task.pending}>
            <legend className="mb-2 text-sm">سایزها</legend>
            {refs.sizes
              .filter((s) => s.status === "active")
              .map((s) => (
                <Label key={s.id}>
                  <Checkbox
                    checked={sizes.includes(s.id)}
                    onCheckedChange={(checked) => {
                      setSizes(
                        checked
                          ? [...sizes, s.id]
                          : sizes.filter((id) => id !== s.id),
                      );
                      setBatch([]);
                      changed(false);
                    }}
                  />
                  <bdi>{s.code}</bdi>
                </Label>
              ))}
          </fieldset>
          <p className="text-sm">
            {formatPersianNumber(missing.length)} ترکیب جدید و{" "}
            {formatPersianNumber(combinations.length - missing.length)} ترکیب
            موجود
          </p>
          <Button
            variant="outline"
            disabled={!missing.length || missing.length > 100}
            onClick={() => {
              setBatch(
                missing.map((pair) => ({
                  ...pair,
                  include: true,
                  sku: `${product.slug}-${pair.colorId}-${sizeName(pair.sizeId)}`.toUpperCase(),
                })),
              );
              changed(true);
            }}
          >
            بررسی ترکیب‌ها
          </Button>
          {batch.map((pair, index) => (
            <div
              key={`${pair.colorId}/${pair.sizeId}`}
              className="flex flex-wrap items-end gap-3"
            >
              <Label>
                <Checkbox
                  checked={pair.include}
                  onCheckedChange={(checked) =>
                    setBatch(
                      batch.map((item, i) =>
                        i === index
                          ? { ...item, include: checked === true }
                          : item,
                      ),
                    )
                  }
                />
                {colorName(pair.colorId)} · {sizeName(pair.sizeId)}
              </Label>
              <Field
                id={`new-sku-${index}`}
                label="SKU تنوع جدید"
                ltr
                value={pair.sku}
                onChange={(sku) =>
                  setBatch(
                    batch.map((item, i) =>
                      i === index ? { ...item, sku } : item,
                    ),
                  )
                }
              />
            </div>
          ))}
          {batch.length > 0 && (
            <Button
              disabled={task.pending || !batch.some((item) => item.include)}
              onClick={() =>
                void task.run(
                  p.productsUpdate,
                  (actor) =>
                    products.generateVariants(
                      actor,
                      product.id,
                      product.revision,
                      batch
                        .filter((item) => item.include)
                        .map(({ include: _include, ...item }) => item),
                    ),
                  () => {
                    changed(false);
                    setBatch([]);
                  },
                  catalogDependencies,
                )
              }
            >
              ایجاد ترکیب‌های انتخاب‌شده
            </Button>
          )}
        </div>
      )}
      {!product.variants.length ? (
        <p className="text-sm text-muted-foreground">تنوعی ثبت نشده است.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>رنگ</TableHead>
              <TableHead>سایز</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>قیمت مؤثر</TableHead>
              <TableHead>وضعیت</TableHead>
              {viewStock && (
                <>
                  <TableHead>فیزیکی</TableHead>
                  <TableHead>رزروشده</TableHead>
                  <TableHead>قابل فروش</TableHead>
                  <TableHead>وضعیت موجودی</TableHead>
                </>
              )}
              <TableHead>عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {product.variants.map((v) => (
              <TableRow key={v.id}>
                <TableCell>{colorName(v.colorId)}</TableCell>
                <TableCell>
                  <bdi>{sizeName(v.sizeId)}</bdi>
                </TableCell>
                <TableCell>
                  <bdi>{v.sku}</bdi>
                </TableCell>
                <TableCell>
                  {effectivePrice(product, v)
                    ? formatToman(effectivePrice(product, v)?.amount ?? 0)
                    : "—"}
                </TableCell>
                <TableCell>
                  {v.status === "active" ? "فعال" : "آرشیوشده"}
                </TableCell>
                {viewStock && (
                  <>
                    <TableCell>
                      {stockNumber(stocks.get(v.id)?.record?.onHand)}
                    </TableCell>
                    <TableCell>
                      {stockNumber(stocks.get(v.id)?.record?.reserved)}
                    </TableCell>
                    <TableCell>
                      {stockNumber(stocks.get(v.id)?.available)}
                    </TableCell>
                    <TableCell>
                      <Link href={`/inventory/${encodeURIComponent(v.id)}`}>
                        <StockBadge
                          status={stocks.get(v.id)?.stockStatus ?? "unknown"}
                        />
                      </Link>
                    </TableCell>
                  </>
                )}
                <TableCell>
                  <div className="flex gap-2">
                    {v.status === "active" && editable && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSkuEdit({ id: v.id, text: v.sku })}
                      >
                        ویرایش SKU
                      </Button>
                    )}
                    {v.status === "active" &&
                      product.status === "draft" &&
                      can(p.productsArchive) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setArchive(v)}
                        >
                          آرشیو تنوع
                        </Button>
                      )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {skuEdit && (
        <div className="flex flex-wrap items-end gap-2">
          <Field
            id="edit-sku"
            label="SKU جدید"
            ltr
            value={skuEdit.text}
            onChange={(text) => {
              setSkuEdit({ ...skuEdit, text });
              changed(true);
            }}
          />
          <Button
            disabled={task.pending}
            onClick={() =>
              void task.run(
                p.productsUpdate,
                (actor) =>
                  products.updateSku(
                    actor,
                    product.id,
                    product.revision,
                    skuEdit.id,
                    skuEdit.text,
                  ),
                () => {
                  setSkuEdit(null);
                  changed(false);
                },
              )
            }
          >
            ذخیره SKU
          </Button>
        </div>
      )}
      {task.error && (
        <p role="alert" className="text-destructive">
          {task.error}
        </p>
      )}
      <AlertDialog
        open={archive !== null}
        onOpenChange={(open) => {
          if (!open) setArchive(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>آرشیو تنوع</AlertDialogTitle>
            <AlertDialogDescription>
              شناسه و SKU «{archive?.sku}» حفظ می‌شوند.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            {archive && (
              <AlertDialogAction
                onClick={() =>
                  void task.run(
                    p.productsArchive,
                    (actor) =>
                      products.archiveVariant(
                        actor,
                        product.id,
                        product.revision,
                        archive.id,
                      ),
                    undefined,
                    catalogDependencies,
                  )
                }
              >
                تأیید
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Prices({
  product,
  changed,
}: {
  product: Product;
  changed: (dirty: boolean) => void;
}) {
  const { can } = usePermissions();
  const task = useCatalogCommand();
  const [target, setTarget] = useState("base");
  const current =
    target === "base"
      ? product.price
      : (product.variants.find((v) => v.id === target)?.price ?? null);
  const [amount, setAmount] = useState(String(current?.amount ?? ""));
  const [compareAt, setCompareAt] = useState(String(current?.compareAt ?? ""));
  const allowed = can(p.productsPriceUpdate) && product.status !== "archived";
  function select(value: string) {
    if (
      (amount !== String(current?.amount ?? "") ||
        compareAt !== String(current?.compareAt ?? "")) &&
      !window.confirm("تغییرات قیمت ذخیره نشده‌اند. ادامه می‌دهید؟")
    )
      return;
    const selected =
      value === "base"
        ? product.price
        : product.variants.find((v) => v.id === value)?.price;
    setTarget(value);
    setAmount(String(selected?.amount ?? ""));
    setCompareAt(String(selected?.compareAt ?? ""));
    changed(false);
  }
  function save() {
    const fields: Price | null =
      !amount.trim() && !compareAt.trim()
        ? null
        : {
            amount: parseLocalizedMeasurement(amount) ?? Number.NaN,
            compareAt: compareAt.trim()
              ? (parseLocalizedMeasurement(compareAt) ?? Number.NaN)
              : null,
          };
    void task.run(
      p.productsPriceUpdate,
      (actor) =>
        products.setPrice(
          actor,
          product.id,
          product.revision,
          fields,
          target === "base" ? undefined : target,
        ),
      () => changed(false),
    );
  }
  return (
    <div className="grid gap-3 rounded-lg border p-4">
      <p>
        قیمت قابل نمایش: <PriceLabel product={product} />
      </p>
      <Choice
        label="سطح قیمت"
        value={target}
        onChange={select}
        choices={[
          { value: "base", label: "قیمت پایه محصول" },
          ...product.variants
            .filter((v) => v.status === "active")
            .map((v) => ({ value: v.id, label: v.sku })),
        ]}
      />
      <p className="text-sm text-muted-foreground">
        مبالغ به تومان صحیح وارد می‌شوند. قیمت خالی تنوع از محصول ارث می‌برد.
      </p>
      <Field
        id="amount"
        label="قیمت فروش (تومان)"
        ltr
        value={amount}
        disabled={!allowed || task.pending}
        onChange={(value) => {
          setAmount(value);
          changed(true);
        }}
      />
      <Field
        id="compare-at"
        label="قیمت قبل از تخفیف (تومان)"
        ltr
        value={compareAt}
        disabled={!allowed || task.pending}
        onChange={(value) => {
          setCompareAt(value);
          changed(true);
        }}
      />
      {allowed && (
        <Button className="w-fit" disabled={task.pending} onClick={save}>
          ذخیره قیمت
        </Button>
      )}
      {task.error && (
        <p role="alert" className="text-destructive">
          {task.error}
        </p>
      )}
    </div>
  );
}

function Gallery({
  product,
  refs,
  changed,
}: {
  product: Product;
  refs: Refs;
  changed: (dirty: boolean) => void;
}) {
  const { can } = usePermissions();
  const task = useCatalogCommand();
  const [media, setMedia] = useState(product.media);
  const [selected, setSelected] = useState("");
  const allowed =
    product.status !== "archived" && can(p.productsUpdate) && can(p.mediaRead);
  const choices = refs.media.filter(
    (item) =>
      item.status === "active" &&
      !media.gallery.some(({ assetId }) => assetId === item.id),
  );
  const options = refs.colors.filter((color) =>
    product.variants.some(
      (v) => v.colorId === color.id && v.status === "active",
    ),
  );
  const update = (patch: typeof media) => {
    changed(true);
    setMedia(patch);
  };
  function reorder(index: number, direction: number) {
    const gallery = [...media.gallery];
    const other = index + direction;
    if (other < 0 || other >= gallery.length) return;
    [gallery[index], gallery[other]] = [gallery[other], gallery[index]];
    update({ ...media, gallery });
  }
  return (
    <div className="space-y-3 rounded-lg border p-4">
      {allowed && (
        <div className="flex flex-wrap gap-2">
          <Choice
            label="انتخاب تصویر از کتابخانه"
            value={selected}
            onChange={setSelected}
            choices={choices.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
          />
          <Button
            variant="outline"
            disabled={!choices.some(({ id }) => id === selected)}
            onClick={() => {
              update({
                ...media,
                gallery: [
                  ...media.gallery,
                  { assetId: selected, colorId: null, alt: null },
                ],
              });
              setSelected("");
            }}
          >
            افزودن به گالری
          </Button>
          <Button asChild variant="outline">
            <Link href="/media">کتابخانه رسانه</Link>
          </Button>
        </div>
      )}
      {!media.gallery.length && (
        <p className="text-sm text-muted-foreground">
          تصویری به گالری اضافه نشده است.
        </p>
      )}
      {media.gallery.map((link, index) => {
        const asset = refs.media.find((item) => item.id === link.assetId);
        return (
          <div
            key={link.assetId}
            className="flex flex-wrap items-end gap-2 rounded border p-2"
          >
            <MediaThumbnail
              assetId={link.assetId}
              alt={link.alt ?? asset?.alt}
            />
            <span className="max-w-40 break-all text-sm">
              {asset?.name ?? link.assetId}
              {media.primaryId === link.assetId && " · اصلی"}
            </span>
            {allowed && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => update({ ...media, primaryId: link.assetId })}
                >
                  تصویر اصلی
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={index === 0}
                  onClick={() => reorder(index, -1)}
                >
                  بالاتر
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={index === media.gallery.length - 1}
                  onClick={() => reorder(index, 1)}
                >
                  پایین‌تر
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    update({
                      primaryId:
                        media.primaryId === link.assetId
                          ? null
                          : media.primaryId,
                      gallery: media.gallery.filter(
                        (item) => item.assetId !== link.assetId,
                      ),
                    })
                  }
                >
                  برداشتن از محصول
                </Button>
                <Choice
                  label="رنگ اختصاصی تصویر"
                  value={link.colorId ?? skip}
                  onChange={(value) =>
                    update({
                      ...media,
                      gallery: media.gallery.map((item) =>
                        item.assetId === link.assetId
                          ? { ...item, colorId: value === skip ? null : value }
                          : item,
                      ),
                    })
                  }
                  choices={[
                    { value: skip, label: "همه رنگ‌ها" },
                    ...options.map(({ id, name }) => ({
                      value: id,
                      label: name,
                    })),
                  ]}
                />
                <Field
                  id={`alt-${index}`}
                  label="متن جایگزین اختصاصی"
                  value={link.alt ?? ""}
                  onChange={(value) =>
                    update({
                      ...media,
                      gallery: media.gallery.map((item) =>
                        item.assetId === link.assetId
                          ? { ...item, alt: value || null }
                          : item,
                      ),
                    })
                  }
                />
              </>
            )}
          </div>
        );
      })}
      {allowed && (
        <Button
          disabled={task.pending}
          onClick={() =>
            void task.run(
              p.productsUpdate,
              (actor) =>
                products.updateGallery(
                  actor,
                  product.id,
                  product.revision,
                  media,
                ),
              () => changed(false),
              [productKey, mediaKey],
            )
          }
        >
          ذخیره گالری
        </Button>
      )}
      {task.error && (
        <p role="alert" className="text-destructive">
          {task.error}
        </p>
      )}
    </div>
  );
}

function Publication({ product }: { product: Product }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const task = useCatalogCommand();
  const checks = useQuery({
    queryKey: [
      ...productKey,
      "readiness",
      actor?.id,
      product.id,
      product.revision,
    ],
    queryFn: () => products.checkPublication(actor, product.id),
  });
  return (
    <div className="space-y-3 rounded-lg border p-4">
      <p className="text-sm">انتشار آزمایشی فقط وضعیت پنل را تغییر می‌دهد.</p>
      {checks.isPending || checks.isError ? (
        <QueryState
          pending={checks.isPending}
          error={checks.error}
          retry={() => void checks.refetch()}
        />
      ) : (
        <ul className="space-y-2">
          {checks.data.map((check) => (
            <li key={check.label}>
              <Badge
                variant={
                  check.ok
                    ? "secondary"
                    : check.warning
                      ? "outline"
                      : "destructive"
                }
              >
                {check.ok ? "کامل" : check.warning ? "هشدار" : "مانع انتشار"}
              </Badge>{" "}
              {check.label}
            </li>
          ))}
        </ul>
      )}
      {product.status === "draft" && can(p.productsPublish) && (
        <Button
          disabled={task.pending || checks.isPending}
          onClick={() =>
            void task.run(
              p.productsPublish,
              (actor) => products.publish(actor, product.id, product.revision),
              undefined,
              catalogDependencies,
            )
          }
        >
          انتشار آزمایشی
        </Button>
      )}
      {task.error && (
        <p role="alert" className="text-destructive">
          {task.error}
        </p>
      )}
    </div>
  );
}

function Preview({ product, refs }: { product: Product; refs: Refs }) {
  const guide = refs.guides.find((item) => item.id === product.sizeGuideId);
  const measures = [...(guide?.measurements ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id),
  );
  const sizeOrder = new Map(
    refs.sizes.map((size) => [size.id, size.sortOrder]),
  );
  const rows = [...(guide?.rows ?? [])].sort(
    (a, b) => (sizeOrder.get(a.sizeId) ?? 0) - (sizeOrder.get(b.sizeId) ?? 0),
  );
  const description: ReactNode =
    product.content.description || "توضیحات ثبت نشده است.";
  return (
    <div className="mx-auto max-w-5xl min-w-0 space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">پیش‌نمایش «{product.name}»</h1>
          <p className="text-sm text-muted-foreground">
            نسخهٔ ذخیره‌شده · {statusLabels[product.status]}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={`/products/${encodeURIComponent(product.id)}`}>
            بازگشت به محصول
          </Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{product.name}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <MediaThumbnail assetId={product.media.primaryId} />
          <div className="flex flex-wrap gap-2">
            {product.media.gallery.map(({ assetId, alt }) => (
              <MediaThumbnail
                key={assetId}
                assetId={assetId}
                alt={alt ?? refs.media.find((item) => item.id === assetId)?.alt}
              />
            ))}
          </div>
          <p>
            <PriceLabel product={product} />
          </p>
          <p className="whitespace-pre-wrap">{description}</p>
          {product.content.designNote && (
            <p className="whitespace-pre-wrap">{product.content.designNote}</p>
          )}
          {[
            ...new Map(
              product.content.specifications.map((spec) => [
                JSON.stringify(spec),
                spec,
              ]),
            ).values(),
          ].map(({ label, value }) => (
            <p key={JSON.stringify([label, value])}>
              {label} · {value}
            </p>
          ))}
          {[...new Set(product.content.care)].map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p>
            {product.variants
              .filter((v) => v.status === "active")
              .map(
                (v) =>
                  `${refs.colors.find((c) => c.id === v.colorId)?.name ?? v.colorId} / ${refs.sizes.find((s) => s.id === v.sizeId)?.code ?? v.sizeId}`,
              )
              .join("، ")}
          </p>
          {guide && (
            <>
              <p className="font-medium">{guide.name} (سانتی‌متر)</p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>سایز</TableHead>
                    {measures.map((column) => (
                      <TableHead key={column.id}>{column.label}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.sizeId}>
                      <TableCell>
                        <bdi>
                          {refs.sizes.find((s) => s.id === row.sizeId)?.code ??
                            row.sizeId}
                        </bdi>
                      </TableCell>
                      {measures.map((column) => (
                        <TableCell key={column.id}>
                          {formatPersianNumber(row.values[column.id])}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
