"use client";
import { useState, type ReactNode } from "react";
import { CalendarDays, Menu } from "lucide-react";
import { formatLongDate } from "@/lib/utils";
import { useReps } from "@/lib/rep-context";
import { Sidebar } from "./sidebar";
import { RepSwitcher } from "./rep-switcher";

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { reps, activeRepId } = useReps();
  const active = reps.find((r) => r.id === activeRepId);
  const initials = active?.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-screen">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6">
          <button className="rounded-md p-2 text-muted hover:bg-subtle lg:hidden cursor-pointer" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu className="h-5 w-5" /></button>
          <div className="hidden items-center gap-2 text-sm text-muted sm:flex"><CalendarDays className="h-4 w-4" />{formatLongDate()}</div>
          <div className="ml-auto flex items-center gap-3">
            <RepSwitcher />
            <div className="flex items-center gap-2 border-l border-line pl-3">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent" aria-hidden>{initials ?? "–"}</div>
              <div className="hidden leading-tight md:block">
                <p className="text-sm font-medium">{active?.name ?? "No rep selected"}</p>
                <p className="text-xs text-muted">Sales representative</p>
              </div>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
