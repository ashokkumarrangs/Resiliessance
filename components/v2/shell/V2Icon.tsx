"use client";

import React from "react";
import {
  Activity,
  BookOpen,
  Briefcase,
  Calendar,
  Car,
  ChartColumn,
  CircleCheck,
  Clock,
  Dumbbell,
  GraduationCap,
  House,
  Inbox,
  KeyRound,
  LayoutGrid,
  Leaf,
  MessageSquare,
  Network,
  Package,
  PawPrint,
  Plus,
  Repeat,
  Shield,
  SlidersHorizontal,
  Target,
  Timer,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { V2IconName } from "@/lib/v2/navigation";

const ICON_MAP: Record<V2IconName, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  home: House,
  clock: Clock,
  wallet: Wallet,
  key: KeyRound,
  repeat: Repeat,
  target: Target,
  shield: Shield,
  chart: ChartColumn,
  routines: CircleCheck,
  inbox: Inbox,
  briefcase: Briefcase,
  skill: GraduationCap,
  dumbbell: Dumbbell,
  leaf: Leaf,
  car: Car,
  paw: PawPrint,
  box: Package,
  users: Users,
  book: BookOpen,
  calendar: Calendar,
  pulse: Activity,
  chat: MessageSquare,
  sliders: SlidersHorizontal,
  bolt: Zap,
  grid: LayoutGrid,
  timer: Timer,
  tree: Network,
  plus: Plus,
};

export function V2Icon({
  name,
  className = "w-4 h-4",
  strokeWidth = 1.75,
}: {
  name: V2IconName;
  className?: string;
  strokeWidth?: number;
}) {
  const Comp = ICON_MAP[name] || House;
  return <Comp className={className} strokeWidth={strokeWidth} />;
}
