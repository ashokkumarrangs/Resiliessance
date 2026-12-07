"use client";

import React from "react";
import { Toaster, toast } from "sonner";

/** V2 Sonner Toaster mounted strictly inside .rs-v2 root. */
export function V2Toaster() {
  return (
    <Toaster
      position="bottom-center"
      visibleToasts={4}
      gap={8}
      toastOptions={{
        duration: 5000,
      }}
    />
  );
}

/** Standard V2 toast helpers: 5s auto-dismiss, 9s when Undo is provided. */
export const v2Toast = {
  info(message: string, undo?: () => void) {
    return toast(message, {
      duration: undo ? 9000 : 5000,
      action: undo
        ? {
            label: "Undo",
            onClick: undo,
          }
        : undefined,
    });
  },
  success(message: string, undo?: () => void) {
    return toast.success(message, {
      duration: undo ? 9000 : 5000,
      action: undo
        ? {
            label: "Undo",
            onClick: undo,
          }
        : undefined,
    });
  },
  error(message: string) {
    return toast.error(message, {
      duration: 5000,
    });
  },
};
