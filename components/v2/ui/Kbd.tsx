"use client";

import React, { useEffect, useState } from "react";
import Link, { LinkProps } from "next/link";
import { cn } from "@/lib/utils";

/** Keyboard shortcut badge: renders ⌘ on macOS and Ctrl elsewhere. */
export function Kbd({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [isMac, setIsMac] = useState(true);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      setIsMac(/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent));
    }
  }, []);

  const content =
    typeof children === "string" && !isMac
      ? children.replace(/⌘/g, "Ctrl+")
      : children;

  return (
    <kbd
      className={cn(
        "inline-grid place-items-center min-w-[22px] h-[22px] px-1.5 rounded-[var(--rs-r-pill)] border border-line bg-surface text-[12px] leading-[16px] font-semibold text-ink-2 font-sans select-none",
        className
      )}
    >
      {content}
    </kbd>
  );
}

/** Hairline horizontal rule. */
export function Divider({
  spaced = false,
  className,
}: {
  spaced?: boolean;
  className?: string;
}) {
  return (
    <hr
      className={cn(
        "h-px w-full border-0 bg-line",
        spaced ? "my-3" : "my-0",
        className
      )}
    />
  );
}

/** V2 styled link: brand-ink, no underline, underline on hover. */
export function V2Link({
  className,
  children,
  ...props
}: LinkProps & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <Link
      className={cn(
        "text-brand-ink no-underline hover:underline focus-visible:rounded-[4px]",
        className
      )}
      {...props}
    >
      {children}
    </Link>
  );
}
