"use client";

import React, { useState } from "react";
import { KeyRound, Lock, X } from "lucide-react";
import { toast } from "sonner";
import { setSessionPin } from "@/lib/vault";

interface MasterPinModalProps {
  isOpen: boolean;
  title?: string;
  description?: string;
  onSuccess: (pin: string) => void;
  onClose: () => void;
}

export function MasterPinModal({
  isOpen,
  title = "Unlock Financial Vault",
  description = "Enter your Master Passcode to decrypt sensitive banking credentials.",
  onSuccess,
  onClose,
}: MasterPinModalProps) {
  const [pin, setPin] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin || pin.length < 4) {
      toast.error("Please enter a valid passcode (minimum 4 characters)");
      return;
    }

    setIsVerifying(true);
    try {
      setSessionPin(pin);
      onSuccess(pin);
      setPin("");
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to unlock vault");
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4 transition-all animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-card w-full max-w-sm rounded-2xl border border-border/40 shadow-2xl p-6 flex flex-col relative"
      >
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 text-primary rounded-xl">
              <Lock size={18} />
            </div>
            <h3 className="text-base font-black text-foreground">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-xs text-muted-foreground font-medium mb-6">
          {description}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block mb-2">
              Master Passcode / PIN
            </label>
            <div className="relative">
              <input
                type="password"
                autoFocus
                placeholder="••••••"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full h-12 bg-muted/30 border border-border/40 rounded-xl px-4 text-center text-lg font-black tracking-widest text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <KeyRound
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/40 pointer-events-none"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 rounded-xl font-bold text-xs bg-muted/30 text-muted-foreground hover:bg-muted/50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isVerifying || !pin}
              className="flex-1 h-11 rounded-xl font-black text-xs bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
            >
              {isVerifying ? "Unlocking..." : "Unlock Vault"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
