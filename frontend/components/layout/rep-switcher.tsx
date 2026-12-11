"use client";
import { useState } from "react";
import { Check, ChevronDown, UserRound } from "lucide-react";
import { useRepList } from "@/hooks/use-api";
import { useReps } from "@/lib/rep-context";

export function RepSwitcher() {
  const { reps: savedReps, activeRepId, setActiveRepId, saveRep } = useReps();
  const { data, isLoading, isError } = useRepList();
  const [open, setOpen] = useState(false);
  const apiReps = data?.reps ?? [];
  const active =
    apiReps.find((r) => r.id === activeRepId) ??
    savedReps.find((r) => r.id === activeRepId);

  function select(id: string, name: string) {
    saveRep({ id, name });
    setActiveRepId(id);
    setOpen(false);
  }

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog"
        className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm hover:bg-subtle cursor-pointer">
        <UserRound className="h-4 w-4 text-muted" />
        <span className="max-w-32 truncate font-medium">{active?.name ?? "Select sales rep"}</span>
        <ChevronDown className="h-3.5 w-3.5 text-faint" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <div role="dialog" aria-label="Sales rep" className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-3 shadow-xl">
            {isLoading ? (
              <p className="px-2 py-3 text-sm text-muted">Loading reps…</p>
            ) : isError ? (
              <p className="px-2 py-3 text-sm text-danger">Could not load sales reps.</p>
            ) : apiReps.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted">No sales reps found.</p>
            ) : (
              <ul className="max-h-72 space-y-0.5 overflow-y-auto">
                {apiReps.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => select(r.id, r.name)}
                      className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-subtle cursor-pointer ${r.id === activeRepId ? "bg-subtle font-medium" : ""}`}>
                      <span className="min-w-0 flex-1">
                        {r.name}
                        <span className="block truncate font-mono text-[10px] text-faint">{r.phone}</span>
                      </span>
                      {r.id === activeRepId && <Check className="h-4 w-4 shrink-0 text-accent" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
