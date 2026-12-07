"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { Modal } from "@/components/v2/ui/Overlay";
import { Field } from "@/components/v2/ui/Field";
import { Input } from "@/components/v2/ui/Input";
import { Button } from "@/components/v2/ui/Button";
import { Switch } from "@/components/v2/ui/Toggle";
import { v2Toast } from "@/components/v2/ui/Toaster";

export const AI_PASSCODE_KEY = "resiliessance_ai_passcode";

export function getStoredAiPasscode(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(AI_PASSCODE_KEY) || "";
}

export function setStoredAiPasscode(passcode: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(AI_PASSCODE_KEY, passcode.trim());
}

export function clearStoredAiPasscode(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(AI_PASSCODE_KEY);
}

interface AppPasscodeModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (passcode: string) => void;
  title?: string;
  description?: string;
}

export function AppPasscodeModal({
  open,
  onClose,
  onSuccess,
  title = "AI agent passcode",
  description = "Enter your device passcode to unlock AI capture and batch undo.",
}: AppPasscodeModalProps) {
  const [passcode, setPasscode] = useState("");
  const [remember, setRemember] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = passcode.trim();
    if (!cleaned) {
      v2Toast.error("Enter a passcode");
      return;
    }
    if (remember) {
      setStoredAiPasscode(cleaned);
    }
    v2Toast.success("Passcode saved on this device");
    onSuccess(cleaned);
    setPasscode("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      maxWidth={440}
      zIndex={120}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="rs-sm text-ink-2">{description}</p>
        <div className="flex items-center gap-3 rounded-[var(--rs-r-lg)] border border-line bg-sunk p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--rs-r-md)] bg-brand-soft text-brand">
            <KeyRound size={16} />
          </div>
          <p className="rs-xs text-ink-2">
            Stored only in this browser&apos;s local storage as the{" "}
            <span className="font-mono text-ink">x-app-passcode</span> header.
          </p>
        </div>

        <Field label="Passcode" htmlFor="v2-ai-passcode">
          <Input
            id="v2-ai-passcode"
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter passcode"
            autoFocus
          />
        </Field>

        <div className="flex items-center justify-between rounded-[var(--rs-r-md)] border border-line px-3 py-2.5">
          <span className="rs-sm text-ink">Remember on this device</span>
          <Switch checked={remember} onCheckedChange={setRemember} aria-label="Remember passcode on this device" />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save passcode
          </Button>
        </div>
      </form>
    </Modal>
  );
}
