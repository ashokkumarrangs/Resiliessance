"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ChipNavLink } from "@/lib/v2/navigation";
import { EmptyState, ErrorState, ScreenSkeleton } from "@/components/v2/ui";

export type PageViewState = "normal" | "loading" | "empty" | "error";

export interface PageConfig {
  title?: string;
  breadcrumb?: string;
  actions?: React.ReactNode;
  chipGroup?: ChipNavLink[] | null;
}

interface PageContextValue {
  config: PageConfig;
  setConfig: (next: PageConfig) => void;
}

const PageContext = createContext<PageContextValue>({
  config: {},
  setConfig: () => {},
});

export function V2PageProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfigState] = useState<PageConfig>({});
  const setConfig = useCallback((next: PageConfig) => {
    setConfigState(next);
  }, []);

  return (
    <PageContext.Provider value={{ config, setConfig }}>
      {children}
    </PageContext.Provider>
  );
}

export function useV2PageConfig() {
  return useContext(PageContext);
}

export interface V2PageProps {
  title?: string;
  breadcrumb?: string;
  actions?: React.ReactNode;
  chipGroup?: ChipNavLink[] | null;
  viewState?: PageViewState;
  emptyIcon?: React.ReactNode;
  emptyTitle?: string;
  emptyBody?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Standard V2 page wrapper.
 * Registers page title, breadcrumb, top-bar/mobile actions, and optional chipGroup
 * with the V2 Shell, and handles Normal / Loading / Empty / Error frames identically.
 */
export function V2Page({
  title,
  breadcrumb,
  actions,
  chipGroup,
  viewState = "normal",
  emptyIcon,
  emptyTitle,
  emptyBody,
  emptyActionLabel,
  onEmptyAction,
  onRetry,
  retrying = false,
  className,
  children,
}: V2PageProps) {
  const { setConfig } = useV2PageConfig();

  useEffect(() => {
    setConfig({ title, breadcrumb, actions, chipGroup });
    return () => setConfig({});
  }, [title, breadcrumb, actions, chipGroup, setConfig]);

  return (
    <div
      className={cn(
        "w-full max-w-[1280px] mx-auto px-4 pt-1 pb-[124px] sm:px-6 lg:px-10 sm:pt-7 sm:pb-16 flex flex-col gap-4 sm:gap-6",
        className
      )}
    >
      {viewState === "loading" ? (
        <ScreenSkeleton />
      ) : viewState === "error" ? (
        <ErrorState onRetry={onRetry || (() => window.location.reload())} retrying={retrying} />
      ) : viewState === "empty" && emptyTitle && emptyBody && emptyIcon ? (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          body={emptyBody}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
        />
      ) : (
        children
      )}
    </div>
  );
}
