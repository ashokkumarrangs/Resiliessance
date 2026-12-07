"use client";

import React, { useEffect, useState } from "react";
import { Copy, Eye, EyeOff } from "lucide-react";
import { copyToClipboardSecure } from "@/lib/vault";
import { Button, Pill, v2Toast } from "@/components/v2/ui";

export interface VaultSecretRowProps {
  label: string;
  hasValue: boolean;
  revealedValue?: string | null;
  lastFour?: string | null;
  onRequestReveal: () => Promise<string | null> | void;
  onRequestCopy: () => Promise<string | null>;
}

export function VaultSecretRow({
  label,
  hasValue,
  revealedValue,
  lastFour,
  onRequestReveal,
  onRequestCopy,
}: VaultSecretRowProps) {
  const [showing, setShowing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    if (!revealedValue) setShowing(false);
  }, [revealedValue]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      v2Toast.info("Clipboard cleared");
      return;
    }
    const t = window.setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(t);
  }, [countdown]);

  async function handleToggleShow() {
    if (showing) {
      setShowing(false);
      return;
    }
    if (revealedValue) {
      setShowing(true);
      return;
    }
    const res = await onRequestReveal();
    if (res) setShowing(true);
  }

  async function handleCopy() {
    const secret = await onRequestCopy();
    if (!secret) return;
    const ok = await copyToClipboardSecure(secret, label, 30000);
    if (ok) {
      setCountdown(30);
    } else {
      v2Toast.error("Couldn’t copy to clipboard.");
    }
  }

  const maskedText = lastFour ? `•••• •••• •••• ${lastFour}` : "••••••••";

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[var(--rs-r-lg)] bg-surface border border-line">
      <div className="min-w-0 flex flex-col gap-0.5">
        <span className="rs-xs text-subtle">{label}</span>
        {!hasValue ? (
          <span className="rs-sm text-subtle">Not set</span>
        ) : (
          <span className="font-display text-[14px] font-semibold tracking-[0.08em] text-ink truncate">
            {showing && revealedValue ? revealedValue : maskedText}
          </span>
        )}
      </div>

      {hasValue && (
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            icon
            aria-label={showing ? `Hide ${label}` : `Reveal ${label}`}
            onClick={handleToggleShow}
          >
            {showing ? (
              <EyeOff className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Eye className="w-4 h-4" strokeWidth={1.75} />
            )}
          </Button>
          {countdown !== null ? (
            <Pill variant="acc">Clears in {countdown}s</Pill>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              icon
              aria-label={`Copy ${label}`}
              onClick={handleCopy}
            >
              <Copy className="w-4 h-4" strokeWidth={1.75} />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
