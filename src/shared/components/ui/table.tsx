"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";

import { cn } from "@/core/utils/index";
import { Button } from "@/shared/components/ui/button";

type TableProps = React.ComponentProps<"table"> & {
  viewportRef?: React.RefObject<HTMLDivElement | null>;
  viewportStyle?: React.CSSProperties;
  scrollControls?: boolean;
};

function Table({
  className,
  viewportRef,
  viewportStyle,
  scrollControls = true,
  ...props
}: TableProps) {
  const localRef = React.useRef<HTMLDivElement>(null);
  const scrollRef = viewportRef ?? localRef;
  const viewportId = React.useId();
  const [edges, setEdges] = React.useState({ left: false, right: false });
  const canScroll = edges.left || edges.right;

  const measure = React.useCallback(() => {
    const viewport = scrollRef.current;
    const table = viewport?.firstElementChild;
    if (!viewport || !table) return;

    const bounds = viewport.getBoundingClientRect();
    const content = table.getBoundingClientRect();
    const leftEdge = bounds.left + viewport.clientLeft;
    const rightEdge = leftEdge + viewport.clientWidth;
    const overflowing = viewport.scrollWidth > viewport.clientWidth + 1;
    const left = overflowing && content.left < leftEdge - 1;
    const right = overflowing && content.right > rightEdge + 1;
    setEdges((current) =>
      current.left === left && current.right === right
        ? current
        : { left, right },
    );
  }, [scrollRef]);

  React.useEffect(() => {
    const viewport = scrollRef.current;
    const table = viewport?.firstElementChild;
    if (!scrollControls || !viewport || !table) return;

    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(table);
    return () => observer.disconnect();
  }, [measure, scrollControls, scrollRef]);

  function scroll(direction: -1 | 1) {
    const viewport = scrollRef.current;
    if (!viewport) return;
    viewport.scrollBy({
      left: direction * Math.floor(viewport.clientWidth * 0.8),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  function handleNavigation(event: React.KeyboardEvent<HTMLDivElement>) {
    if (
      event.target !== event.currentTarget ||
      (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
    )
      return;

    event.preventDefault();
    scroll(event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <div
      data-slot="table-frame"
      className="@container/table min-w-0 w-full max-w-full"
    >
      {scrollControls && canScroll && (
        <div className="flex items-center justify-between gap-2 border-b bg-muted/30 px-2 py-1 text-xs text-muted-foreground print:hidden">
          <span>پیمایش افقی جدول</span>
          <div dir="ltr" className="flex shrink-0 gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-controls={viewportId}
              aria-label="پیمایش جدول به چپ"
              disabled={!edges.left}
              onClick={() => scroll(-1)}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-controls={viewportId}
              aria-label="پیمایش جدول به راست"
              disabled={!edges.right}
              onClick={() => scroll(1)}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
      <div
        ref={scrollRef}
        id={viewportId}
        data-slot="table-container"
        className="relative min-w-0 w-full max-w-full overflow-auto overscroll-x-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring print:max-h-none print:overflow-visible"
        style={viewportStyle}
        {...(scrollControls && canScroll
          ? {
              role: "region",
              "aria-label": props["aria-label"] ?? "جدول قابل پیمایش افقی",
              tabIndex: 0,
              onKeyDown: handleNavigation,
            }
          : {})}
        onScroll={scrollControls ? measure : undefined}
      >
        <table
          data-slot="table"
          className={cn("w-full caption-bottom text-sm", className)}
          {...props}
        />
      </div>
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className,
      )}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className,
      )}
      {...props}
    />
  );
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2 text-start align-middle font-medium @2xl/table:whitespace-nowrap print:whitespace-normal text-foreground [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle @2xl/table:whitespace-nowrap print:whitespace-normal [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
