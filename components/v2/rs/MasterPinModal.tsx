"use client";

import React, { useEffect, useRef, useState } from "react";
import { Delete, Lock } from "lucide-react";
import { setSessionPin } from "@/lib/vault";
import { Button, Lead, ResponsiveModal } from "@/components/v2/ui";
import { cn } from "@/lib/utils";

export interface MasterPinModalProps {
  open: boolean;
  onClose: () => void;
  /**
   * Called when the user submits a PIN (>= 4 chars).
   * If this throws (e.g., decryption failed), the modal shakes and shows
   * "Incorrect Master PIN. Secrets stay encrypted on this device."
   */
  onUnlock: (pin: string) => Promise<void> | void;
}

export function MasterPinModal({ open, onClose, onUnlock }: MasterPinModalProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [shaking, setShaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const hiddenInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setPin("");
      setError("");
      setShaking(false);
      setBusy(false);
      const t = window.setTimeout(() => hiddenInputRef.current?.focus(), 30);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  function triggerShake(msg: string) {
    setError(msg);
    setShaking(true);
    window.setTimeout(() => setShaking(false), 380);
  }

  async function handleSubmit(candidate = pin) {
    if (busy) return;
    if (candidate.length < 4) {
      triggerShake("Minimum 4 characters");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onUnlock(candidate);
      setSessionPin(candidate);
      onClose();
    } catch {
      setPin("");
      triggerShake("Incorrect Master PIN. Secrets stay encrypted on this device.");
    } finally {
      setBusy(false);
    }
  }

  function appendDigit(d: string) {
    if (pin.length >= 8) return;
    setError("");
    setPin((p) => p + d);
  }

  function backspace() {
    setError("");
    setPin((p) => p.slice(0, -1));
  }

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "DEL", "0", "OK"];

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      maxWidth={400}
      zIndex={80}
      title={
        <div className="flex items-center gap-2.5">
          <Lead variant="acc" size="sm">
            <Lock className="w-4 h-4" strokeWidth={1.75} />
          </Lead>
          <span>Enter Master PIN</span>
        </div>
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={busy}
            onClick={() => handleSubmit()}
          >
            Unlock
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-4">
        <p className="rs-sm text-ink-2 text-center">
          Unlocks card and banking secrets. Kept only for this browser session, never saved to the server.
        </p>

        {/* Hidden input for hardware keyboard entry */}
        <input
          ref={hiddenInputRef}
          type="password"
          inputMode="numeric"
          value={pin}
          maxLength={8}
          aria-label="Master PIN"
          onChange={(e) => {
            setError("");
            setPin(e.target.value.slice(0, 8));
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSubmit();
            }
          }}
          className="sr-only"
          data-autofocus
        />

        {/* Dot indicators + Pin pad */}
        <div
          className={cn(
            "flex flex-col items-center gap-4 w-full",
            shaking && "animate-[rs-shake_350ms]"
          )}
          onClick={() => hiddenInputRef.current?.focus()}
        >
          <div className="flex items-center justify-center gap-2.5 h-5" aria-hidden="true">
            {Array.from({ length: Math.max(4, Math.min(8, Math.max(4, pin.length))) }).map(
              (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "w-3 h-3 rounded-full transition-colors",
                    i < pin.length ? "bg-brand" : "bg-track border border-line-strong"
                  )}
                />
              )
            )}
          </div>

          {error && (
            <p role="alert" className="rs-xs text-rs-danger text-center font-medium">
              {error}
            </p>
          )}

          <div className="grid grid-cols-3 gap-3">
            {keys.map((k) => {
              if (k === "DEL") {
                return (
                  <button
                    key={k}
                    type="button"
                    aria-label="Delete digit"
                    onClick={backspace}
                    className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] rounded-full bg-surface-2 border border-line text-ink grid place-items-center cursor-pointer hover:bg-track active:scale-95 transition-transform"
                  >
                    <Delete className="w-5 h-5" strokeWidth={1.75} />
                  </button>
                );
              }
              if (k === "OK") {
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleSubmit()}
                    className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] rounded-full bg-brand-soft border border-brand/30 font-display text-[15px] font-semibold text-brand-ink grid place-items-center cursor-pointer hover:brightness-95 active:scale-95 transition-transform"
                  >
                    Unlock
                  </button>
                );
              }
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => appendDigit(k)}
                  className="w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] rounded-full bg-surface-2 border border-line font-display text-[26px] font-medium text-ink grid place-items-center cursor-pointer hover:bg-track active:scale-95 transition-transform"
                >
                  {k}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ResponsiveModal>
  );
}
