"use client"

import * as React from "react"

import { cn } from "@vendure-io/ui/lib/utils"
import { Button } from "@vendure-io/ui/components/atoms/button"
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "lucide-react"
import { warnDeprecated } from "../../lib/deprecated.ts"
import { useMessages } from "../../lib/format-messages.ts"

// `aria-label` defaults to `messages.pagination.nav`, "pagination".
function Pagination({ className, "aria-label": ariaLabel, ...props }: React.ComponentProps<"nav">) {
  const t = useMessages("pagination", { nav: ariaLabel })
  return (
    <nav
      role="navigation"
      aria-label={t.nav}
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  )
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  )
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

type PaginationLinkProps = {
  active?: boolean
  /** @deprecated Use `active`. Removed in 4.0. */
  isActive?: boolean
} & Pick<React.ComponentProps<typeof Button>, "size"> &
  React.ComponentProps<"a">

function PaginationLink({
  className,
  active: activeProp,
  isActive,
  size = "icon",
  ...props
}: PaginationLinkProps) {
  if (isActive !== undefined) warnDeprecated("PaginationLink", "isActive", "active")
  const active = activeProp ?? isActive
  return (
    <Button
      variant={active ? "outline" : "ghost"}
      size={size}
      className={cn(className)}
      nativeButton={false}
      render={
        <a
          aria-current={active ? "page" : undefined}
          data-slot="pagination-link"
          data-active={active}
          {...props}
        />
      }
    />
  )
}

function PaginationPrevious({
  className,
  text,
  "aria-label": ariaLabel,
  ...props
}: React.ComponentProps<typeof PaginationLink> & {
  /**
   * The visible text, from the `sm` breakpoint up.
   * @default `messages.pagination.previousText`, "Previous"
   */
  text?: string
}) {
  // `aria-label` defaults to `messages.pagination.previous`, "Go to previous page".
  const t = useMessages("pagination", { previousText: text, previous: ariaLabel })
  return (
    <PaginationLink
      aria-label={t.previous}
      size="default"
      className={cn("ps-2!", className)}
      {...props}
    >
      <ChevronLeftIcon data-icon="inline-start" />
      <span className="hidden sm:block">{t.previousText}</span>
    </PaginationLink>
  )
}

function PaginationNext({
  className,
  text,
  "aria-label": ariaLabel,
  ...props
}: React.ComponentProps<typeof PaginationLink> & {
  /**
   * The visible text, from the `sm` breakpoint up.
   * @default `messages.pagination.nextText`, "Next"
   */
  text?: string
}) {
  // `aria-label` defaults to `messages.pagination.next`, "Go to next page".
  const t = useMessages("pagination", { nextText: text, next: ariaLabel })
  return (
    <PaginationLink
      aria-label={t.next}
      size="default"
      className={cn("pe-2!", className)}
      {...props}
    >
      <span className="hidden sm:block">{t.nextText}</span>
      <ChevronRightIcon data-icon="inline-end" />
    </PaginationLink>
  )
}

function PaginationEllipsis({
  className,
  label,
  ...props
}: React.ComponentProps<"span"> & {
  /**
   * Screen-reader text of the ellipsis.
   * @default `messages.pagination.more`, "More pages"
   */
  label?: string
}) {
  const t = useMessages("pagination", { more: label })
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn(
        "flex size-9 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <MoreHorizontalIcon className="stroke-2" />
      <span className="sr-only">{t.more}</span>
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
