import type { ButtonHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

type Variant = "primary" | "outline" | "ghost" | "danger"

const variants: Record<Variant, string> = {
  primary:
    "bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 focus-visible:outline-[var(--ring)]",
  outline:
    "border border-[var(--border)] bg-white text-[var(--foreground)] hover:bg-[var(--accent)] focus-visible:outline-[var(--ring)]",
  ghost:
    "bg-transparent text-[var(--foreground)] hover:bg-[var(--accent)] focus-visible:outline-[var(--ring)]",
  danger:
    "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-300",
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
}

export function Button({ className, variant = "primary", ...props }: Props) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}
