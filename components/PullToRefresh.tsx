"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, ArrowDown } from "lucide-react";

interface PullToRefreshProps {
  children: React.ReactNode;
}

const PULL_THRESHOLD = 60; // px threshold to trigger refresh
const DAMPING = 0.45; // Resistance factor for drag

export function PullToRefresh({ children }: PullToRefreshProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const startYRef = useRef(0);
  const isPullingRef = useRef(false);
  const wheelAccumulatorRef = useRef(0);
  const wheelTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setPullDistance(52); // Hold visible indicator height while refreshing

    try {
      router.refresh();
      window.dispatchEvent(new CustomEvent("app-refresh"));
      await new Promise((res) => setTimeout(res, 750));
    } catch (err) {
      console.error("Pull to refresh error:", err);
    } finally {
      setIsRefreshing(false);
      setPullDistance(0);
      wheelAccumulatorRef.current = 0;
    }
  }, [router]);

  // Check scroll position of parent scroll container or window
  const getScrollTop = useCallback(() => {
    const container = containerRef.current;
    const parent = container?.parentElement;
    const parentScroll = parent ? parent.scrollTop : 0;
    const windowScroll = window.scrollY || document.documentElement.scrollTop || 0;
    return Math.max(parentScroll, windowScroll);
  }, []);

  // ─── 1. Touch Events (Mobile) ────────────────────────────────────────────────
  const onTouchStart = (e: React.TouchEvent) => {
    if (isRefreshing) return;
    if (getScrollTop() <= 0) {
      startYRef.current = e.touches[0].pageY;
      isPullingRef.current = true;
      setIsDragging(true);
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!isPullingRef.current || isRefreshing) return;
    const dy = e.touches[0].pageY - startYRef.current;
    if (dy > 0) {
      const dist = Math.min(dy * DAMPING, 90);
      setPullDistance(dist);
    } else {
      setPullDistance(0);
    }
  };

  const onTouchEnd = () => {
    if (!isPullingRef.current || isRefreshing) return;
    setIsDragging(false);
    isPullingRef.current = false;
    setPullDistance((prev) => {
      if (prev >= PULL_THRESHOLD) {
        handleRefresh();
        return 52;
      }
      return 0;
    });
  };

  // ─── 2. Mouse Drag Events (Desktop Mouse) ──────────────────────────────────
  const onMouseDown = (e: React.MouseEvent) => {
    if (isRefreshing || e.button !== 0) return;
    if (getScrollTop() <= 0) {
      startYRef.current = e.pageY;
      isPullingRef.current = true;
      setIsDragging(true);
    }
  };

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isPullingRef.current || isRefreshing) return;
      const dy = e.pageY - startYRef.current;
      if (dy > 0) {
        const dist = Math.min(dy * DAMPING, 90);
        setPullDistance(dist);
      } else {
        setPullDistance(0);
      }
    };

    const onMouseUp = () => {
      if (!isPullingRef.current || isRefreshing) return;
      setIsDragging(false);
      isPullingRef.current = false;
      setPullDistance((prev) => {
        if (prev >= PULL_THRESHOLD) {
          handleRefresh();
          return 52;
        }
        return 0;
      });
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [isRefreshing, handleRefresh]);

  // ─── 3. Trackpad / Wheel Events (Mac Trackpad) ─────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    const scrollParent = container?.parentElement || window;

    const onWheel = (e: WheelEvent) => {
      if (isRefreshing) return;
      const currentScroll = getScrollTop();

      // Negative deltaY on wheel means pulling content down at top
      if (currentScroll <= 0 && e.deltaY < 0) {
        wheelAccumulatorRef.current += Math.abs(e.deltaY) * 0.45;
        const currentDist = Math.min(wheelAccumulatorRef.current, 85);
        setPullDistance(currentDist);

        if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
        wheelTimerRef.current = setTimeout(() => {
          if (wheelAccumulatorRef.current >= PULL_THRESHOLD) {
            handleRefresh();
          } else {
            setPullDistance(0);
            wheelAccumulatorRef.current = 0;
          }
        }, 220);
      }
    };

    scrollParent.addEventListener("wheel", onWheel as EventListener, { passive: true });
    return () => {
      scrollParent.removeEventListener("wheel", onWheel as EventListener);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, [isRefreshing, getScrollTop, handleRefresh]);

  return (
    <div
      ref={containerRef}
      className="relative w-full min-h-full flex flex-col"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
      onMouseDown={onMouseDown}
    >
      {/* Pull down indicator container */}
      <div
        className="w-full overflow-hidden flex items-center justify-center transition-all ease-out shrink-0 pointer-events-none"
        style={{
          height: `${pullDistance}px`,
          transitionDuration: isDragging ? "0ms" : "250ms",
        }}
      >
        <div className="flex items-center gap-2 py-2 text-xs font-bold text-muted-foreground/80 select-none">
          {isRefreshing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-primary" />
              <span>Refreshing...</span>
            </>
          ) : pullDistance >= PULL_THRESHOLD ? (
            <>
              <RefreshCw className="w-4 h-4 text-primary transition-transform duration-200 rotate-180" />
              <span className="text-primary font-black">Release to refresh</span>
            </>
          ) : (
            <>
              <ArrowDown
                className="w-4 h-4 text-muted-foreground/60 transition-transform duration-150"
                style={{ transform: `scale(${Math.min(1, pullDistance / PULL_THRESHOLD)})` }}
              />
              <span className="text-muted-foreground/60">Pull down to refresh</span>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 w-full">{children}</div>
    </div>
  );
}
