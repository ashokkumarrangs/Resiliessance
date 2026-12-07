"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { Button, Card, CardHeader, Pill } from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { WorkoutRouteTabs } from "@/components/v2/rs/WorkoutNav";
import { formatStopwatch } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

interface LapEntry {
  lapNo: number;
  splitMs: number;
  cumulativeMs: number;
}

export default function V2WorkoutStopwatchPage() {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<LapEntry[]>([]);

  const accMsRef = useRef(0);
  const startMsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    startMsRef.current = Date.now() - accMsRef.current;
    const id = setInterval(() => {
      if (startMsRef.current !== null) {
        const delta = Date.now() - startMsRef.current;
        accMsRef.current = delta;
        setElapsedMs(delta);
      }
    }, 25);
    return () => clearInterval(id);
  }, [running]);

  const handleReset = () => {
    setRunning(false);
    accMsRef.current = 0;
    startMsRef.current = null;
    setElapsedMs(0);
    setLaps([]);
  };

  const handleLap = () => {
    if (!running) return;
    setLaps((prev) => {
      const prevCum = prev.length > 0 ? prev[prev.length - 1].cumulativeMs : 0;
      return [
        ...prev,
        {
          lapNo: prev.length + 1,
          splitMs: elapsedMs - prevCum,
          cumulativeMs: elapsedMs,
        },
      ];
    });
  };

  const { fastestIdx, slowestIdx } = useMemo(() => {
    if (laps.length < 2) return { fastestIdx: -1, slowestIdx: -1 };
    let fIdx = 0;
    let sIdx = 0;
    laps.forEach((l, i) => {
      if (l.splitMs < laps[fIdx].splitMs) fIdx = i;
      if (l.splitMs > laps[sIdx].splitMs) sIdx = i;
    });
    return { fastestIdx: fIdx, slowestIdx: sIdx };
  }, [laps]);

  return (
    <V2Page title="Stopwatch" breadcrumb="Workouts">
      <div className="space-y-4">
        <WorkoutRouteTabs />

        <Card className="py-10 text-center space-y-6">
          <div className="rs-cap">Elapsed time</div>
          <div className="font-display font-bold text-[52px] sm:text-[64px] leading-none tracking-[-0.03em] text-ink tabular-nums">
            {formatStopwatch(elapsedMs)}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              variant="primary"
              onClick={() => setRunning((r) => !r)}
              className="min-w-[140px]"
            >
              {running ? (
                <>
                  <Pause className="w-4 h-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  {elapsedMs > 0 ? "Resume" : "Start"}
                </>
              )}
            </Button>

            <Button
              size="lg"
              variant="secondary"
              disabled={!running}
              onClick={handleLap}
            >
              <Flag className="w-4 h-4" />
              Lap
            </Button>

            <Button
              size="lg"
              variant="ghost"
              disabled={elapsedMs === 0 && laps.length === 0}
              onClick={handleReset}
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </Button>
          </div>
        </Card>

        {laps.length > 0 && (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Lap splits" overline={`${laps.length} recorded`} />
            </div>
            <div className="divide-y divide-line-soft">
              {[...laps].reverse().map((l) => {
                const origIdx = l.lapNo - 1;
                const isFastest = origIdx === fastestIdx;
                const isSlowest = origIdx === slowestIdx;
                return (
                  <div
                    key={l.lapNo}
                    className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-[13px] tabular-nums"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink w-14">
                        Lap {l.lapNo}
                      </span>
                      {isFastest && <Pill variant="ok">Fastest</Pill>}
                      {isSlowest && <Pill variant="err">Slowest</Pill>}
                    </div>
                    <div className="flex items-center gap-4">
                      <span
                        className={cn(
                          "font-semibold",
                          isFastest
                            ? "text-rs-success"
                            : isSlowest
                            ? "text-rs-danger"
                            : "text-ink"
                        )}
                      >
                        +{formatStopwatch(l.splitMs)}
                      </span>
                      <span className="text-subtle">{formatStopwatch(l.cumulativeMs)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>
    </V2Page>
  );
}
