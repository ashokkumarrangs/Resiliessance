"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

/** Hook for responsive mobile detection (< 640px). SSR-safe, live-switches on resize. */
export function useIsMobileViewport(breakpoint = 640): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [breakpoint]);

  return isMobile;
}

/** Shared overlay focus management + Esc handling + body scroll lock. */
function useOverlayBehavior(open: boolean, onClose: () => void, containerRef: React.RefObject<HTMLElement | null>) {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Focus first autofocus element or first focusable inside container
    const timer = window.setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      const auto = container.querySelector<HTMLElement>("[data-autofocus]");
      if (auto) {
        auto.focus({ preventScroll: true });
        return;
      }
      const focusable = container.querySelector<HTMLElement>(
        'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      focusable?.focus({ preventScroll: true });
    }, 10);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === "Tab" && containerRef.current) {
        const focusables = Array.from(
          containerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose, containerRef]);
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  maxWidth?: 400 | 440 | 480 | 560 | 640 | 680 | 760;
  zIndex?: number;
  hideCloseButton?: boolean;
  children: React.ReactNode;
  className?: string;
}

const MODAL_WIDTHS: Record<NonNullable<ModalProps["maxWidth"]>, string> = {
  400: "max-w-[400px]",
  440: "max-w-[440px]",
  480: "max-w-[480px]",
  560: "max-w-[560px]",
  640: "max-w-[640px]",
  680: "max-w-[680px]",
  760: "max-w-[760px]",
};

export function Modal({
  open,
  onClose,
  title,
  maxWidth = 440,
  zIndex = 60,
  hideCloseButton = false,
  children,
  className,
}: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlayBehavior(open, onClose, ref);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 flex justify-center items-start pt-[72px] px-6 pb-6 overflow-y-auto"
      style={{ zIndex }}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[var(--rs-scrim)] animate-[rs-fade-in_150ms_ease-out]"
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn(
          "relative w-full bg-surface rounded-[var(--rs-r-modal)] p-6 shadow-overlay flex flex-col gap-4 animate-[rs-pop_180ms_var(--rs-ease)]",
          MODAL_WIDTHS[maxWidth],
          className
        )}
      >
        {(title || !hideCloseButton) && (
          <div className="flex items-center justify-between gap-3">
            {title ? (
              <h2 id={titleId} className="rs-h2 text-ink truncate">
                {title}
              </h2>
            ) : (
              <span />
            )}
            {!hideCloseButton && (
              <Button variant="ghost" size="sm" icon aria-label="Close" onClick={onClose}>
                <X className="w-4 h-4" strokeWidth={1.75} />
              </Button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  body: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}

/** Confirm dialog: Enter = confirm, Esc = cancel, centred alert on mobile. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlayBehavior(open, onClose, ref);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Enter" && !loading) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== "BUTTON") {
          e.preventDefault();
          onConfirm();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onConfirm]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 flex justify-center items-center sm:items-start sm:pt-[72px] p-6"
      style={{ zIndex: 75 }}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[var(--rs-scrim)] animate-[rs-fade-in_150ms_ease-out]"
      />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-[320px] sm:max-w-[440px] bg-surface rounded-[18px] sm:rounded-[var(--rs-r-modal)] p-5 sm:p-6 shadow-overlay flex flex-col gap-4 animate-[rs-pop_180ms_var(--rs-ease)]"
      >
        <h2 id={titleId} className="rs-h2 text-ink">
          {title}
        </h2>
        <div className="rs-sm text-ink-2">{body}</div>
        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose} className="flex-1 sm:flex-none">
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? "danger" : "primary"}
            loading={loading}
            onClick={onConfirm}
            className="flex-1 sm:flex-none"
            data-autofocus
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  width?: 480 | 520 | 540;
  zIndex?: number;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const DRAWER_WIDTHS: Record<NonNullable<DrawerProps["width"]>, string> = {
  480: "max-w-[480px]",
  520: "max-w-[520px]",
  540: "max-w-[540px]",
};

export function Drawer({
  open,
  onClose,
  title,
  width = 480,
  zIndex = 65,
  footer,
  children,
  className,
}: DrawerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlayBehavior(open, onClose, ref);

  if (!open) return null;

  return (
    <div className="fixed inset-0 flex justify-end" style={{ zIndex }}>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[var(--rs-scrim)] animate-[rs-fade-in_150ms_ease-out]"
      />
      <aside
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn(
          "relative w-full h-dvh bg-surface border-l border-line shadow-overlay flex flex-col animate-[rs-slide-in_220ms_var(--rs-ease)]",
          DRAWER_WIDTHS[width],
          className
        )}
      >
        <header className="flex items-center justify-between gap-3 px-6 py-4 border-b border-line shrink-0">
          {title ? (
            <h2 id={titleId} className="rs-h2 text-ink truncate">
              {title}
            </h2>
          ) : (
            <span />
          )}
          <Button variant="ghost" size="sm" icon aria-label="Close" onClick={onClose}>
            <X className="w-4 h-4" strokeWidth={1.75} />
          </Button>
        </header>
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">{children}</div>
        {footer && (
          <footer className="px-6 py-4 border-t border-line bg-surface shrink-0 flex items-center justify-end gap-2">
            {footer}
          </footer>
        )}
      </aside>
    </div>
  );
}

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  tall?: boolean;
  zIndex?: number;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * BottomSheet: enter `rs-sheet-up` 260ms ONLY on first open (re-renders must not replay it).
 * Grabber tap or swipe-down closes it.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  tall = false,
  zIndex = 65,
  footer,
  children,
  className,
}: BottomSheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const hasEnteredRef = useRef(false);
  const touchStartYRef = useRef<number | null>(null);
  useOverlayBehavior(open, onClose, ref);

  useEffect(() => {
    if (!open) {
      hasEnteredRef.current = false;
    } else {
      hasEnteredRef.current = true;
    }
  }, [open]);

  if (!open) return null;

  const shouldAnimateEnter = !hasEnteredRef.current;

  return (
    <div className="fixed inset-0 flex flex-col justify-end" style={{ zIndex }}>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[var(--rs-scrim)] animate-[rs-fade-in_150ms_ease-out]"
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn(
          "relative w-full bg-surface rounded-t-[var(--rs-r-sheet)] shadow-overlay flex flex-col max-h-[calc(100dvh-56px)]",
          tall && "min-h-[calc(100dvh-56px)]",
          shouldAnimateEnter && "animate-[rs-sheet-up_260ms_var(--rs-ease)]",
          className
        )}
      >
        <div
          className="pt-2 pb-1 px-4 shrink-0"
          onTouchStart={(e) => {
            touchStartYRef.current = e.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartYRef.current !== null) {
              const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
              if (endY - touchStartYRef.current > 48) {
                onClose();
              }
              touchStartYRef.current = null;
            }
          }}
        >
          <button
            type="button"
            aria-label="Close sheet"
            onClick={onClose}
            className="block mx-auto my-1 w-9 h-[5px] rounded-full bg-line-strong border-0 p-0 cursor-pointer"
          />
          {title && (
            <div className="flex items-center justify-between gap-3 pt-2 pb-2">
              <h2 id={titleId} className="rs-h2 text-ink truncate">
                {title}
              </h2>
            </div>
          )}
        </div>
        <div className="flex-1 overflow-y-auto rs-no-scrollbar px-[18px] pb-[34px] flex flex-col gap-4">
          {children}
        </div>
        {footer && (
          <footer className="px-[18px] pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] border-t border-line bg-surface shrink-0 flex items-center justify-end gap-2">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

export interface ResponsiveModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  maxWidth?: ModalProps["maxWidth"] | DrawerProps["width"];
  variant?: "modal" | "drawer";
  tall?: boolean;
  zIndex?: number;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** Desktop: Modal or Drawer. Mobile (< 640px): BottomSheet. */
export function ResponsiveModal({
  open,
  onClose,
  title,
  maxWidth = 480,
  variant = "modal",
  tall = false,
  zIndex = 65,
  footer,
  children,
  className,
}: ResponsiveModalProps) {
  const isMobile = useIsMobileViewport(640);

  if (isMobile) {
    return (
      <BottomSheet
        open={open}
        onClose={onClose}
        title={title}
        tall={tall || variant === "drawer"}
        zIndex={zIndex}
        footer={footer}
        className={className}
      >
        {children}
      </BottomSheet>
    );
  }

  if (variant === "drawer") {
    return (
      <Drawer
        open={open}
        onClose={onClose}
        title={title}
        width={maxWidth === 520 ? 520 : maxWidth === 540 ? 540 : 480}
        zIndex={zIndex}
        footer={footer}
        className={className}
      >
        {children}
      </Drawer>
    );
  }

  const modalWidth: ModalProps["maxWidth"] =
    maxWidth === 520 || maxWidth === 540 ? 560 : maxWidth;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      maxWidth={modalWidth}
      zIndex={zIndex}
      className={className}
    >
      {children}
      {footer && (
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
          {footer}
        </div>
      )}
    </Modal>
  );
}

export interface PopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef?: React.RefObject<HTMLElement | null>;
  align?: "left" | "right";
  width?: number;
  children: React.ReactNode;
  className?: string;
}

export function Popover({
  open,
  onClose,
  anchorRef,
  align = "right",
  width = 380,
  children,
  className,
}: PopoverProps) {
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      if (
        popRef.current &&
        !popRef.current.contains(target) &&
        (!anchorRef?.current || !anchorRef.current.contains(target))
      ) {
        onClose();
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;

  return (
    <div
      ref={popRef}
      role="dialog"
      className={cn(
        "absolute top-[42px] z-50 bg-surface rounded-[var(--rs-r-xl)] shadow-overlay border border-line max-h-[440px] overflow-y-auto px-3 py-2 animate-[rs-pop_180ms_var(--rs-ease)]",
        align === "right" ? "right-0" : "left-0",
        className
      )}
      style={{ width: `min(${width}px, calc(100vw - 24px))` }}
    >
      {children}
    </div>
  );
}
