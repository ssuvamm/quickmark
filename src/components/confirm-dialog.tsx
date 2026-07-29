"use client";

import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { cn, focusRing } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";

/**
 * Confirmation prompt for destructive actions. Built on the Radix primitive so
 * it traps focus and closes on Escape, but styled to match the app's cards.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-5 shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="min-w-0 space-y-1">
              <AlertDialog.Title className="text-sm font-semibold">
                {title}
              </AlertDialog.Title>
              <AlertDialog.Description className="text-xs text-muted-foreground">
                {description}
              </AlertDialog.Description>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <AlertDialog.Cancel
              className={cn(
                "px-4 py-2 rounded-xl bg-muted/60 text-sm font-medium hover:bg-muted transition-all cursor-pointer",
                focusRing
              )}
            >
              Cancel
            </AlertDialog.Cancel>
            <AlertDialog.Action
              onClick={onConfirm}
              className={cn(
                "px-4 py-2 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-all cursor-pointer",
                focusRing
              )}
            >
              {confirmLabel}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
