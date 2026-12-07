"use client";

import React from "react";
import {
  BarChart as RechartsBarChart,
  Bar,
  Cell,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  Line,
  ReferenceLine,
  ScatterChart as RechartsScatterChart,
  Scatter,
  YAxis,
  ZAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { ProgressBar, ProgressVariant } from "./Status";

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: "var(--rs-surface)",
  border: "1px solid var(--rs-line)",
  borderRadius: "10px",
  padding: "8px 10px",
  boxShadow: "var(--rs-shadow-2)",
  color: "var(--rs-ink)",
  fontSize: "12px",
  lineHeight: "16px",
};

export interface BarsChartDatum {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
  tooltip?: string;
  [key: string]: unknown;
}

export interface BarsChartProps {
  data: BarsChartDatum[];
  height?: number;
  formatValue?: (v: number) => string;
  secondaryKey?: string;
  secondaryColor?: string;
  stacked?: boolean;
  labelInterval?: number;
  className?: string;
}

/** Recharts vertical bar chart styled per UI_SPEC §3.6 & Appendix C. */
export function BarsChart({
  data,
  height = 180,
  formatValue = (v) => String(v),
  secondaryKey,
  secondaryColor = "var(--rs-chart-3)",
  stacked = false,
  labelInterval = 0,
  className,
}: BarsChartProps) {
  return (
    <div className={cn("w-full min-w-0", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart data={data} margin={{ top: 6, right: 4, left: 4, bottom: 0 }} barCategoryGap="20%">
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            interval={labelInterval}
            tick={{ fill: "var(--rs-subtle)", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: "color-mix(in srgb, var(--rs-brand) 8%, transparent)" }}
            contentStyle={TOOLTIP_STYLE}
            formatter={(val) => [formatValue(Number(val ?? 0)), ""]}
          />
          <Bar
            dataKey="value"
            stackId={stacked ? "a" : undefined}
            radius={stacked ? [0, 0, 2, 2] : [4, 4, 2, 2]}
          >
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.color || "var(--rs-chart-1)"}
              />
            ))}
          </Bar>
          {secondaryKey && (
            <Bar
              dataKey={secondaryKey}
              stackId={stacked ? "a" : undefined}
              fill={secondaryColor}
              radius={[4, 4, 2, 2]}
            />
          )}
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Compact CSS proportional bars (7-day workout spark, 14-day brain spark, etc.). */
export function SparkBars({
  items,
  height = 64,
  className,
}: {
  items: Array<{ label: string; value: number; muted?: boolean; title?: string }>;
  height?: number;
  className?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {items.map((item, idx) => {
          const pct = item.value <= 0 ? 0 : Math.max(8, Math.round((item.value / max) * 100));
          return (
            <div key={idx} className="flex-1 h-full flex items-end">
              <div
                title={item.title || `${item.label}: ${item.value}`}
                className={cn(
                  "w-full rounded-t-[4px] rounded-b-[2px] transition-[height] duration-300 ease-out",
                  item.value <= 0 || item.muted ? "bg-track" : "bg-brand"
                )}
                style={{ height: item.value <= 0 ? "3px" : `${pct}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5">
        {items.map((item, idx) => (
          <span key={idx} className="flex-1 text-center text-[11px] leading-[14px] text-subtle truncate">
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export interface LineChartProps {
  data: Array<{ label: string; value: number; secondary?: number; [key: string]: unknown }>;
  height?: number;
  color?: string;
  secondaryColor?: string;
  secondaryLabel?: string;
  primaryLabel?: string;
  goalValue?: number;
  formatValue?: (v: number) => string;
  className?: string;
}

export function LineChart({
  data,
  height = 200,
  color = "var(--rs-chart-1)",
  secondaryColor = "var(--rs-chart-2)",
  primaryLabel = "Value",
  secondaryLabel = "Series 2",
  goalValue,
  formatValue = (v) => String(v),
  className,
}: LineChartProps) {
  const hasSecondary = data.some((d) => d.secondary !== undefined);

  return (
    <div className={cn("w-full min-w-0", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--rs-subtle)", fontSize: 12 }}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(val, name) => [
              formatValue(Number(val ?? 0)),
              name === "secondary" ? secondaryLabel : primaryLabel,
            ]}
          />
          {goalValue !== undefined && (
            <ReferenceLine
              y={goalValue}
              stroke="var(--rs-ink-2)"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
          )}
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: color }}
          />
          {hasSecondary && (
            <Line
              type="monotone"
              dataKey="secondary"
              stroke={secondaryColor}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: secondaryColor }}
            />
          )}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface HBarProps {
  label: React.ReactNode;
  valueLabel: React.ReactNode;
  percent: number;
  variant?: ProgressVariant;
  onClick?: () => void;
  className?: string;
}

export function HBar({
  label,
  valueLabel,
  percent,
  variant = "brand",
  onClick,
  className,
}: HBarProps) {
  const inner = (
    <div className={cn("flex flex-col gap-1.5 w-full", className)}>
      <div className="flex items-center justify-between gap-3 text-[13px] leading-[18px]">
        <span className="text-ink font-medium truncate">{label}</span>
        <span className="rs-num text-ink-2 shrink-0">{valueLabel}</span>
      </div>
      <ProgressBar value={percent} size="lg" variant={variant} />
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left bg-transparent border-0 p-1.5 -mx-1.5 rounded-[var(--rs-r-sm)] hover:bg-surface-2 cursor-pointer"
      >
        {inner}
      </button>
    );
  }
  return inner;
}

export interface HeatMapCell {
  date: string;
  level: 0 | 1 | 2 | 3 | 4;
  joker?: boolean;
  title?: string;
}

const HEATMAP_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-track",
  1: "bg-[color-mix(in_srgb,var(--rs-brand)_25%,var(--rs-track))]",
  2: "bg-[color-mix(in_srgb,var(--rs-brand)_50%,var(--rs-track))]",
  3: "bg-[color-mix(in_srgb,var(--rs-brand)_75%,var(--rs-track))]",
  4: "bg-brand",
};

/** 7-row column grid of 12×12 cells, gap 3, radius 3. */
export function HeatMap({
  cells,
  showJokerLegend = true,
  className,
}: {
  cells: HeatMapCell[];
  showJokerLegend?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2.5 min-w-0", className)}>
      <div className="overflow-x-auto pb-1">
        <div
          className="grid grid-rows-7 grid-flow-col gap-[3px] w-max"
          role="img"
          aria-label="Activity heat map"
        >
          {cells.map((cell, i) => (
            <span
              key={cell.date || i}
              title={cell.title || cell.date}
              className={cn(
                "block w-3 h-3 rounded-[3px]",
                cell.joker ? "bg-joker" : HEATMAP_COLORS[cell.level]
              )}
            />
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1.5 text-[12px] text-subtle">
        <span>Less</span>
        <span className="w-2.5 h-2.5 rounded-[2px] bg-track inline-block" />
        <span className={cn("w-2.5 h-2.5 rounded-[2px] inline-block", HEATMAP_COLORS[1])} />
        <span className={cn("w-2.5 h-2.5 rounded-[2px] inline-block", HEATMAP_COLORS[2])} />
        <span className={cn("w-2.5 h-2.5 rounded-[2px] inline-block", HEATMAP_COLORS[3])} />
        <span className={cn("w-2.5 h-2.5 rounded-[2px] inline-block", HEATMAP_COLORS[4])} />
        <span>More</span>
        {showJokerLegend && (
          <>
            <span className="ml-2 inline-flex items-center gap-1">
              (<span className="w-2.5 h-2.5 rounded-[2px] bg-joker inline-block" /> Joker)
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export type CalendarCellStatus =
  | "success"
  | "tolerance"
  | "failure"
  | "critical"
  | "joker"
  | "unlogged"
  | "off"
  | "future";

const CAL_CELL_STYLES: Record<CalendarCellStatus, string> = {
  success: "bg-success-soft text-rs-success",
  tolerance: "bg-tolerance-soft text-tolerance",
  failure: "bg-failure-soft text-failure",
  critical: "bg-critical-soft text-critical",
  joker: "bg-joker-soft text-joker",
  unlogged: "bg-unlogged-soft text-unlogged",
  off: "border border-dashed border-line-strong text-subtle bg-transparent",
  future: "border border-dashed border-line text-subtle/60 bg-transparent",
};

export function CalendarCell({
  day,
  status,
  title,
  onClick,
}: {
  day: React.ReactNode;
  status: CalendarCellStatus;
  title?: string;
  onClick?: () => void;
}) {
  const cls = cn(
    "w-full aspect-square rounded-[var(--rs-r-pill)] grid place-items-center text-[12px] font-semibold",
    CAL_CELL_STYLES[status],
    onClick && "cursor-pointer hover:opacity-85"
  );
  if (onClick) {
    return (
      <button type="button" title={title} onClick={onClick} className={cls}>
        {day}
      </button>
    );
  }
  return (
    <span title={title} className={cls}>
      {day}
    </span>
  );
}

export interface ScatterPoint {
  x: number;
  y: number;
  label?: string;
}

export function ScatterPlot({
  points,
  xLabel,
  yLabel,
  height = 260,
  className,
}: {
  points: ScatterPoint[];
  xLabel?: string;
  yLabel?: string;
  height?: number;
  className?: string;
}) {
  return (
    <div className={cn("w-full min-w-0", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsScatterChart margin={{ top: 10, right: 12, bottom: 16, left: 0 }}>
          <XAxis
            type="number"
            dataKey="x"
            name={xLabel || "X"}
            axisLine={{ stroke: "var(--rs-line-strong)" }}
            tickLine={false}
            tick={{ fill: "var(--rs-subtle)", fontSize: 12 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={yLabel || "Y"}
            axisLine={{ stroke: "var(--rs-line-strong)" }}
            tickLine={false}
            tick={{ fill: "var(--rs-subtle)", fontSize: 12 }}
            width={40}
          />
          <ZAxis range={[60, 60]} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Scatter data={points} fill="var(--rs-chart-1)" fillOpacity={0.7} />
        </RechartsScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
