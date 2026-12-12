"use server";

import { revalidatePath } from "next/cache";
import { getSimulation } from "@/simulations/registry";
import type { RunValues, SavedRun } from "@/simulations/types";
import { countRuns, deleteRun, insertRun, MAX_RUNS_PER_USER } from "../runs";
import { getSessionUser } from "../session";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const KEY_RE = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;

/** Accept only small objects of finite numbers (or null), since these come from the browser. */
function cleanValues(input: unknown): RunValues | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const entries = Object.entries(input as Record<string, unknown>);
  if (entries.length > 24) return null;
  const out: RunValues = {};
  for (const [k, v] of entries) {
    if (!KEY_RE.test(k)) return null;
    if (v === null) out[k] = null;
    else if (typeof v === "number" && Number.isFinite(v)) out[k] = Math.round(v * 1e4) / 1e4;
    else return null;
  }
  return out;
}

export async function saveRun(input: {
  slug: string;
  name: string;
  params: RunValues;
  results: RunValues;
}): Promise<Result<SavedRun>> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Log in to save runs." };
  if (!getSimulation(input.slug)) return { ok: false, error: "Unknown simulation." };

  const name = String(input.name ?? "").trim().slice(0, 60) || "Untitled run";
  const params = cleanValues(input.params);
  const results = cleanValues(input.results);
  if (!params || !results) return { ok: false, error: "That run couldn't be saved." };
  if ((await countRuns(user.id)) >= MAX_RUNS_PER_USER)
    return { ok: false, error: `You can keep up to ${MAX_RUNS_PER_USER} runs. Delete some to save more.` };

  const run = await insertRun(user.id, { slug: input.slug, name, params, results });
  revalidatePath("/account");
  return { ok: true, value: run };
}

export async function removeRun(id: number): Promise<Result<null>> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Log in to manage runs." };
  if (!Number.isInteger(id)) return { ok: false, error: "Invalid run." };
  const slug = await deleteRun(user.id, id);
  if (!slug) return { ok: false, error: "Run not found." };
  revalidatePath("/account");
  revalidatePath(`/simulations/${slug}`);
  return { ok: true, value: null };
}
