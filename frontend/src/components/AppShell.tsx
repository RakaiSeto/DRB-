import { Link } from "@tanstack/react-router"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type AppShellProps = {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
          <div>
            <p className="text-sm text-[var(--muted-foreground)]">PT. Surabaya Autocomp Indonesia</p>
            <h1 className="text-base font-bold text-[var(--foreground)]">Kalkulator Pesangon</h1>
          </div>
          <nav className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--muted)] p-1">
            <NavLink to="/pesangon">Kalkulator</NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
    </div>
  )
}

function NavLink({ to, children }: { to: "/pesangon"; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="rounded-md px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white"
      activeProps={{
        className: cn(
          "rounded-md bg-white px-3 py-2 text-sm font-semibold text-[var(--foreground)] shadow-sm",
        ),
      }}
    >
      {children}
    </Link>
  )
}
