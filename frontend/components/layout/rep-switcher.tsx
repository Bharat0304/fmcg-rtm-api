"use client";
import { useState } from "react";
import { ChevronDown, Loader2, Plus, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api-client";
import { useReps } from "@/lib/rep-context";
import { isUuid, todayInBusinessTz } from "@/lib/utils";
import { Button } from "@/components/ui/primitives";

export function RepSwitcher() {
  const { reps, activeRepId, setActiveRepId, saveRep, removeRep } = useReps();
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const active = reps.find((r) => r.id === activeRepId);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!isUuid(id)) return setErr("Enter a valid sales rep UUID.");
    setBusy(true);
    try {
      const plan = await api.beatPlan(id.trim(), { date: todayInBusinessTz() });
      saveRep({ id: plan.rep.id, name: plan.rep.name });
      toast.success(`Switched to ${plan.rep.name}`);
      setId(""); setOpen(false);
    } catch (x) {
      setErr(x instanceof ApiError ? (x.code === "NOT_FOUND" ? "No sales rep exists with this ID." : x.message) : "Something went wrong.");
    } finally { setBusy(false); }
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
            {reps.length > 0 && (
              <ul className="mb-3 space-y-0.5">
                {reps.map((r) => (
                  <li key={r.id} className="flex items-center gap-1">
                    <button onClick={() => { setActiveRepId(r.id); setOpen(false); }}
                      className={`flex-1 rounded-md px-2.5 py-2 text-left text-sm hover:bg-subtle cursor-pointer ${r.id === activeRepId ? "bg-subtle font-medium" : ""}`}>
                      {r.name}<span className="block truncate font-mono text-[10px] text-faint">{r.id}</span>
                    </button>
                    <button onClick={() => removeRep(r.id)} className="rounded-md p-2 text-faint hover:bg-subtle hover:text-danger cursor-pointer" aria-label={`Remove ${r.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={add} className="space-y-2 border-t border-line pt-3 first:border-0 first:pt-0">
              <label htmlFor="rep-id" className="text-xs font-medium text-muted">Add a sales rep by ID</label>
              <input id="rep-id" value={id} onChange={(e) => setId(e.target.value)} placeholder="b0000000-0000-4000-8000-…" spellCheck={false}
                className="h-9 w-full rounded-lg border border-line bg-surface px-3 font-mono text-xs placeholder:text-faint" aria-invalid={!!err} aria-describedby={err ? "rep-err" : undefined} />
              {err && <p id="rep-err" className="text-xs text-danger">{err}</p>}
              <Button type="submit" variant="primary" size="sm" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Verify &amp; add
              </Button>
              <p className="text-[11px] leading-snug text-faint">The API has no rep-list endpoint, so reps are verified against the beat-plan endpoint and remembered in this browser.</p>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
