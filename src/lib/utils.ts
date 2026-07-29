import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Keyboard focus ring — applied to every interactive element. */
export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-1 focus-visible:ring-offset-background"

/** Square icon-only button (36px). */
export const iconButton = cn(
  "w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground",
  "hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer",
  "disabled:opacity-30 disabled:pointer-events-none",
  focusRing
)

/** Square icon-only button (32px), for dense toolbars. */
export const iconButtonSm = cn(iconButton, "w-8 h-8")

/** Text input / select / textarea. */
export const fieldInput = cn(
  "w-full px-3 py-2 rounded-xl bg-background border border-border text-sm",
  "placeholder:text-muted-foreground/60 transition-all",
  "focus:outline-none focus:ring-2 focus:ring-primary/40"
)

/** Solid primary action button. */
export const primaryButton = cn(
  "flex items-center justify-center gap-2 px-4 py-2 rounded-xl",
  "bg-primary text-primary-foreground text-sm font-medium",
  "hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer",
  "disabled:opacity-50 disabled:pointer-events-none",
  focusRing
)

/** Quiet bordered button used for secondary/toolbar actions. */
export const subtleButton = cn(
  "flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border",
  "text-xs font-medium text-muted-foreground hover:text-foreground transition-all cursor-pointer",
  "disabled:opacity-50 disabled:pointer-events-none",
  focusRing
)
