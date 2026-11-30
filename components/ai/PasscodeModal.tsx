"use client";

import React, { useState } from "react";
import { Lock, KeyRound, Check, X } from "lucide-react";
import { toast } from "sonner";

interface PasscodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (passcode: string) => void;
  title?: string;
  description?: string;
}

export const PASSCODE_STORAGE_KEY = "resiliessance_ai_passcode";

export function getStoredPasscode(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(PASSCODE_STORAGE_KEY) || "";
}

export function setStoredPasscode(passcode: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(PASSCODE_STORAGE_KEY, passcode.trim());
  }
}

export function clearStoredPasscode(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(PASSCODE_STORAGE_KEY);
  }
}

export function PasscodeModal({
  isOpen,
  onClose,
  onSuccess,
  title = "AI Agent Passcode",
  description = "Please enter your passcode to access the AI Voice Agent on this device.",
}: PasscodeModalProps) {
  const [passcode, setPasscode] = useState("");
  const [remember, setRemember] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      toast.error("Please enter a passcode");
      return;
    }

    if (remember) {
      setStoredPasscode(passcode);
    }
    toast.success("Passcode saved for this device");
    onSuccess(passcode.trim());
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[300] bg-background/80 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[310] w-[92vw] max-w-md bg-card border border-border rounded-2xl shadow-zenith p-6 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Lock size={18} />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight">{title}</h3>
              <p className="text-xs text-muted-foreground font-medium">Device Security</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            {description}
          </p>

          <div className="relative">
            <KeyRound
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode..."
              autoFocus
              className="w-full pl-10 pr-4 py-3 bg-muted/60 border border-border rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-muted-foreground/60"
            />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-muted-foreground select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded border-border text-primary focus:ring-primary w-4 h-4 cursor-pointer"
            />
            Remember passcode on this device
          </label>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check size={14} />
              Unlock Agent
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
