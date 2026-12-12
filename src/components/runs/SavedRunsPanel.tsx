"use client";

import { useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { removeRun, saveRun } from "@/server/actions/runs";
import type { RunValues, SavedRun, Viewer } from "@/simulations/types";

interface Props {
  slug: string;
  viewer: Viewer | null;
  initialRuns: SavedRun[];
  /** Captures the simulation's current inputs and outcome when "Save" is pressed. */
  snapshot: () => { params: RunValues; results: RunValues };
  /** Suggested name for a new run. */
  suggestName: () => string;
  onLoad: (run: SavedRun) => void;
  /** Short per-run summary, e.g. gain chips. */
  renderSummary: (run: SavedRun) => React.ReactNode;
}

const dateFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/**
 * Save / list / load runs for any simulation. Logged-out users see a prompt to
 * log in instead; the simulation itself keeps working either way.
 */
export default function SavedRunsPanel({ slug, viewer, initialRuns, snapshot, suggestName, onLoad, renderSummary }: Props) {
  const [runs, setRuns] = useState(initialRuns);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  if (!viewer) {
    return (
      <div className="text-sm">
        <p className="text-body">
          Log in to save this run&apos;s gains and results, and reload them later. Everything else works without an account.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ButtonLink href={`/login?next=/simulations/${slug}`} size="sm" arrow>
            Log in to save
          </ButtonLink>
          <ButtonLink href={`/login?mode=signup&next=/simulations/${slug}`} size="sm" variant="secondary">
            Create account
          </ButtonLink>
        </div>
      </div>
    );
  }

  const save = () => {
    const { params, results } = snapshot();
    const runName = name.trim() || suggestName();
    setError(null);
    startTransition(async () => {
      const res = await saveRun({ slug, name: runName, params, results });
      if (!res.ok) return setError(res.error);
      setRuns((r) => [res.value, ...r]);
      setSavedId(res.value.id);
      setName("");
    });
  };

  const remove = (id: number) => {
    const prev = runs;
    setRuns((r) => r.filter((x) => x.id !== id));
    startTransition(async () => {
      const res = await removeRun(id);
      if (!res.ok) {
        setRuns(prev);
        setError(res.error);
      }
    });
  };

  return (
    <div className="text-sm">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={suggestName()}
          maxLength={60}
          aria-label="Run name"
          className="h-8 min-w-0 flex-1 rounded-[var(--radius-control)] border border-line-strong px-2.5 text-sm text-ink placeholder:text-faint focus:border-accent focus:outline-none"
        />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save run"}
        </Button>
      </form>
      {error && <p className="mt-2 text-xs text-gravity">{error}</p>}
      <p className="mt-2 text-xs text-faint">Results are measured with a standard test, so runs are comparable.</p>

      {runs.length === 0 ? (
        <p className="mt-4 text-xs text-muted">No saved runs yet. Tune the arm, then save it here.</p>
      ) : (
        <ul className="mt-4 max-h-72 divide-y divide-line overflow-y-auto rounded-[var(--radius-control)] border border-line">
          {runs.map((run) => (
            <li
              key={run.id}
              className={`flex items-center gap-3 px-3 py-2.5 transition-colors ${savedId === run.id ? "bg-accent-soft" : "hover:bg-surface"}`}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-ink">{run.name}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                  {renderSummary(run)}
                  <span className="text-faint">{dateFmt.format(new Date(run.createdAt))}</span>
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => onLoad(run)}>
                Load
              </Button>
              <button
                type="button"
                onClick={() => remove(run.id)}
                aria-label={`Delete ${run.name}`}
                className="grid size-8 place-items-center rounded-[var(--radius-control)] text-faint hover:bg-[#fff1f2] hover:text-gravity"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                  <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
