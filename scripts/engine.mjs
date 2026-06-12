#!/usr/bin/env node
// Shared /sync persistence engine — hardened merge logic used by every run.
//
// The AI fetch+extract step writes data/runs/<runId>/payload.json, then runs:
//   node scripts/engine.mjs <runId|auto>
// and this module performs ALL writes with non-destructive, idempotent merges.
//
// Principle: THE MODEL PROPOSES, THE ENGINE DISPOSES.
//  1. Task dedup is exact-id first, then SEMANTIC fallback (title similarity vs
//     existing tasks in the same project) so reworded duplicates refresh the
//     existing task instead of creating a new one. Statuses are sticky.
//  2. Context is non-destructive: a curated overview is preserved; each run only
//     PREPENDS a dated entry to an append-only "## Update log" (capped).
//  3. Validation gate: candidates with bad titles/refs/emails are QUARANTINED to
//     runs/<id>/rejected.json — never silently written. Creating a NEW task
//     requires evidence.quote (verbatim from the source); refreshing doesn't.
//  4. Enrichment: matching an existing open task APPENDS a dated note (capped)
//     instead of overwriting detail — tasks accumulate knowledge over runs.
//  5. New tags always get a project.json stub (no orphan projects).
//  6. Staleness: open tasks untouched for STALE_DAYS get listed in the summary.
//  7. data/ is its own git repo: every run ENDS with a mandatory commit
//     (and a push when a remote is configured). Failure is loud (exit 1).
//
// Exports the pure functions too, so they can be unit-tested (see test-merge.mjs).

import fs from "node:fs/promises";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";

const DATA = path.join(process.cwd(), "data");
const LOG_HEADER = "## Update log";
const MAX_LOG_ENTRIES = 12;
const MAX_NOTES = 12;
const MAX_LESSONS = 30;
const STALE_DAYS = 4;

// ---------- pure helpers (tested) ----------

export const normTitle = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
export const taskId = (ref, title) =>
  createHash("sha1").update(`${ref ?? ""}\n${normTitle(title)}`).digest("hex").slice(0, 10);

const STOP = new Set([
  "the", "a", "an", "to", "of", "for", "and", "or", "with", "on", "in", "at", "by",
  "is", "are", "be", "this", "that", "it", "as", "from", "into", "per", "via", "you",
  "your", "my", "we", "i", "re", "new",
]);

export function sigTokens(title) {
  return new Set(
    normTitle(title)
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/[\s-]+/)
      .filter((t) => t.length >= 3 && !STOP.has(t)),
  );
}

export function similarity(a, b) {
  const A = sigTokens(a), B = sigTokens(b);
  if (A.size === 0 || B.size === 0) return { jaccard: 0, shared: 0 };
  let shared = 0;
  for (const t of A) if (B.has(t)) shared++;
  const union = new Set([...A, ...B]).size;
  return { jaccard: shared / union, shared };
}

// Same intent if exact title match OR (>=2 shared significant tokens AND jaccard>=0.5).
export function sameIntent(a, b) {
  if (normTitle(a) === normTitle(b)) return true;
  const { jaccard, shared } = similarity(a, b);
  return shared >= 2 && jaccard >= 0.5;
}

// ---------- validation gate (anti-hallucination) ----------

// Sources we trust the extractor to cite. type:"manual" is exempt (dashboard-only).
const REF_ALLOW =
  /^https:\/\/([\w-]+\.)*(slack\.com|atlassian\.net|docs\.google\.com|drive\.google\.com|calendar\.google\.com|github\.com)([/?#]|$)/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Screen one task candidate. Returns { fatal: string[], createBlocked: boolean }.
 * - fatal problems  → candidate is quarantined entirely.
 * - createBlocked   → candidate may REFRESH an existing task but cannot CREATE
 *                     a new one (missing verbatim evidence.quote).
 */
export function validateCandidate(c) {
  const fatal = [];
  if (!c?.title || normTitle(c.title).length < 8) fatal.push("title missing or too short");
  const st = c?.source?.type;
  if (!st) fatal.push("source.type missing");
  else if (st !== "manual") {
    if (!c.source.ref) fatal.push("source.ref missing");
    else if (!REF_ALLOW.test(c.source.ref)) fatal.push(`source.ref not in allowlist: ${c.source.ref}`);
  }
  for (const p of c?.people ?? []) if (!EMAIL_RE.test(p)) fatal.push(`invalid people email: ${p}`);
  if (c?.due && !/^\d{4}-\d{2}-\d{2}$/.test(c.due)) fatal.push(`invalid due date: ${c.due}`);
  if (c?.priority && !["high", "medium", "low"].includes(c.priority)) fatal.push(`invalid priority: ${c.priority}`);
  const quote = c?.evidence?.quote;
  const createBlocked = !(typeof quote === "string" && quote.trim().length >= 12);
  return { fatal, createBlocked };
}

/**
 * Merge candidate tasks into a project's existing tasks.
 * - exact id match → refresh fields (append note), keep status (sticky)
 * - else semantic match vs an existing task → refresh that one, keep id+status
 * - else → new task (status open) — REQUIRES evidence (createBlocked candidates
 *   are returned in `blocked`, not created)
 * Unseen existing tasks are never deleted. Detail is NEVER overwritten: changed
 * detail text is appended to an append-only, capped `notes` array.
 */
export function reconcileTasks(existing, candidates, { runId, now }) {
  const tasks = existing.map((t) => ({ ...t }));
  const byId = new Map(tasks.map((t) => [t.id, t]));
  let created = 0, merged = 0, refreshed = 0;
  const blocked = [];

  for (const c of candidates) {
    const id = taskId(c.source?.ref, c.title);
    let target = byId.get(id);
    let viaSemantic = false;

    if (!target) {
      target = tasks.find((t) => sameIntent(t.title, c.title));
      if (target) { merged++; viaSemantic = true; }
    }

    if (target) {
      if (!viaSemantic) refreshed++;
      target.updatedRun = runId;
      if (target.status === "open" || target.status === "snoozed") {
        // active task → enrich. Detail is sticky; new info becomes a dated note.
        const text = c.detail?.trim();
        const dup = text === (target.detail ?? "").trim() ||
          (target.notes ?? []).some((n) => n.text === text);
        if (text && !dup) {
          target.notes = [...(target.notes ?? []), { run: runId, at: now, text }].slice(-MAX_NOTES);
        }
        target.source = c.source ?? target.source;
        if (c.people?.length) target.people = [...new Set([...(target.people ?? []), ...c.people])];
        target.due = c.due ?? target.due;
        target.priority = c.priority ?? target.priority;
        if (normTitle(target.title) !== normTitle(c.title)) {
          target.history = [
            ...(target.history ?? []),
            { run: runId, change: `refreshed (also phrased: "${c.title}")`, at: now },
          ];
        }
      } else {
        // done/dismissed → do NOT resurrect or alter; just record it resurfaced
        target.history = [
          ...(target.history ?? []),
          { run: runId, change: `seen again (already ${target.status})`, at: now },
        ];
      }
    } else if (c._createBlocked) {
      blocked.push({ title: c.title, reason: "no evidence.quote — refused to create new task" });
    } else {
      const nt = {
        id, title: c.title, detail: c.detail, project: c.project ?? null,
        status: "open", priority: c.priority, source: c.source, evidence: c.evidence,
        people: c.people ?? [], due: c.due ?? null,
        createdRun: runId, updatedRun: runId,
        history: [{ run: runId, change: "created", at: now }],
      };
      tasks.push(nt);
      byId.set(id, nt);
      created++;
    }
  }
  return { tasks, created, merged, refreshed, blocked };
}

/**
 * Non-destructive context. Preserves the curated overview; prepends a dated entry
 * to an append-only "## Update log" (capped). `overview` only replaces the overview
 * region when explicitly provided.
 */
export function updateContext(prev, { overview, update, runId }) {
  let overviewPart = "", logLines = [];
  if (prev) {
    const idx = prev.indexOf(LOG_HEADER);
    if (idx === -1) {
      overviewPart = prev.trim();
    } else {
      overviewPart = prev.slice(0, idx).trim();
      logLines = prev
        .slice(idx + LOG_HEADER.length)
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.startsWith("- "));
    }
  }
  if (overview != null) overviewPart = overview.trim();
  if (update) logLines = [`- ${runId} — ${update}`, ...logLines];
  logLines = logLines.slice(0, MAX_LOG_ENTRIES);

  const parts = [];
  if (overviewPart) parts.push(overviewPart);
  parts.push(`${LOG_HEADER}\n\n${logLines.join("\n")}`.trimEnd());
  return parts.join("\n\n") + "\n";
}

/**
 * Lessons file: extraction guidance LEARNED FROM USER ACTIONS (dismissals,
 * reopens, retags) — never from the model's own musings. Prepend, cap.
 */
export function appendLessons(prev, lessons, runId) {
  const HEADER = "# Lessons — extraction guidance learned from user feedback";
  const old = (prev ?? "").split("\n").filter((l) => l.startsWith("- "));
  const fresh = lessons.map((l) => `- ${runId} — ${String(l).trim()}`);
  const all = [...fresh, ...old].slice(0, MAX_LESSONS);
  return `${HEADER}\n\n${all.join("\n")}\n`;
}

export function mergeByKey(existing, incoming, key, arrayFields = [], now) {
  const map = new Map(existing.map((e) => [e[key], { ...e }]));
  for (const item of incoming) {
    const prev = map.get(item[key]);
    if (!prev) {
      map.set(item[key], { ...item, lastSeen: now });
      continue;
    }
    const out = { ...prev, ...item, lastSeen: now };
    for (const f of arrayFields) {
      if (prev[f] || item[f]) {
        if (f === "docs") {
          out.docs = [...new Map([...(prev.docs ?? []), ...(item.docs ?? [])].map((d) => [d.ref, d])).values()];
        } else {
          out[f] = [...new Set([...(prev[f] ?? []), ...(item[f] ?? [])])];
        }
      }
    }
    map.set(item[key], out);
  }
  return [...map.values()];
}

// ---------- git: data/ is its own repo; every run ends with a commit ----------

function sh(cmd) {
  return execSync(cmd, { cwd: DATA, stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
}

export function commitData(runId) {
  sh("git rev-parse --git-dir"); // throws if data/ is not a git repo — that's fatal by design
  sh("git add -A");
  const dirty = sh("git status --porcelain");
  if (dirty) sh(`git commit -q -m "sync ${runId}"`);
  const remote = sh("git remote");
  if (remote) sh("git push -q");
  return { committed: Boolean(dirty), pushed: Boolean(remote) };
}

// ---------- CLI: apply a run payload ----------

const readJson = async (rel, fb) => {
  try { return JSON.parse(await fs.readFile(path.join(DATA, rel), "utf8")); } catch { return fb; }
};
const readText = async (rel) => {
  try { return await fs.readFile(path.join(DATA, rel), "utf8"); } catch { return null; }
};
const writeOut = async (rel, data) => {
  const file = path.join(DATA, rel);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, typeof data === "string" ? data : JSON.stringify(data, null, 2) + "\n", "utf8");
};

// Quarantine-screen a candidate list; returns { ok, rejected }.
function screen(list, tag) {
  const ok = [], rejected = [];
  for (const c of list ?? []) {
    const v = validateCandidate(c);
    if (v.fatal.length) rejected.push({ project: tag, title: c?.title ?? "(untitled)", problems: v.fatal });
    else ok.push({ ...c, _createBlocked: v.createBlocked });
  }
  return { ok, rejected };
}

async function listProjectDirs() {
  try {
    return (await fs.readdir(path.join(DATA, "projects"), { withFileTypes: true }))
      .filter((e) => e.isDirectory()).map((e) => e.name);
  } catch { return []; }
}

async function applyPayload(runId) {
  const payload = await readJson(path.join("runs", runId, "payload.json"), null);
  if (!payload) throw new Error(`No payload at data/runs/${runId}/payload.json`);
  const now = payload.now ?? new Date().toISOString();

  // global people + channels
  if (payload.people)
    await writeOut("people.json", mergeByKey(await readJson("people.json", []), payload.people, "email", ["projects"], now));
  if (payload.channels)
    await writeOut("channels.json", mergeByKey(await readJson("channels.json", []), payload.channels, "id", [], now));

  let createdTotal = 0, mergedTotal = 0, refreshedTotal = 0;
  const rejectedAll = [];

  const reconcileInto = async (tag, candidates) => {
    const rel = path.join("projects", tag, "tasks.json");
    const existing = await readJson(rel, []);
    const { tasks, created, merged, refreshed, blocked } = reconcileTasks(existing, candidates, { runId, now });
    await writeOut(rel, tasks);
    createdTotal += created; mergedTotal += merged; refreshedTotal += refreshed;
    for (const b of blocked) rejectedAll.push({ project: tag, title: b.title, problems: [b.reason] });
  };

  for (const proj of payload.projects ?? []) {
    const tag = proj.tag;
    // meta (union-merge); NEW tags always get at least a stub — no orphan projects
    const pjRel = path.join("projects", tag, "project.json");
    const curMeta = await readJson(pjRel, null);
    if (proj.meta) {
      const [m] = mergeByKey([curMeta ?? { tag }], [{ ...proj.meta, tag }], "tag", ["people", "channels", "jiraKeys", "docs"], now);
      await writeOut(pjRel, m);
    } else if (!curMeta) {
      const name = tag.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
      await writeOut(pjRel, { tag, name, status: "active", summary: "(auto-created by /sync — curate name/summary)", lastSeen: now });
      console.log(`• new project tag "${tag}" — wrote stub project.json (curate it)`);
    }
    // context (non-destructive)
    if (proj.overview != null || proj.contextUpdate) {
      const prevStr = await readText(path.join("projects", tag, "context.md"));
      await writeOut(path.join("projects", tag, "context.md"),
        updateContext(prevStr, { overview: proj.overview, update: proj.contextUpdate, runId }));
    }
    // tasks (screened)
    if (proj.tasks) {
      const { ok, rejected } = screen(proj.tasks, tag);
      rejectedAll.push(...rejected);
      await reconcileInto(tag, ok);
    }
  }
  if (payload.unassignedTasks) {
    const { ok, rejected } = screen(payload.unassignedTasks, "_unassigned");
    rejectedAll.push(...rejected);
    await reconcileInto("_unassigned", ok);
  }

  // lessons (only ever derived from user actions — see skill)
  if (payload.lessons?.length) {
    await writeOut("lessons.md", appendLessons(await readText("lessons.md"), payload.lessons, runId));
  }

  // quarantine report
  if (rejectedAll.length) {
    await writeOut(path.join("runs", runId, "rejected.json"), rejectedAll);
    console.warn(`⚠ ${rejectedAll.length} candidate(s) quarantined → data/runs/${runId}/rejected.json`);
  }

  // coverage: did the run actually sweep the channel registry?
  let coverage = null;
  if (payload.coverage?.channelsRead) {
    const registry = await readJson("channels.json", []);
    const read = new Set(payload.coverage.channelsRead);
    const missing = registry.filter((ch) => !read.has(ch.id)).map((ch) => `${ch.id} ${ch.name ?? ""}`.trim());
    coverage = { channelsRead: read.size, registry: registry.length, missing };
  } else {
    console.warn("⚠ payload.coverage.channelsRead not reported — Lane B coverage unknown.");
  }

  // staleness: open tasks nobody touched in STALE_DAYS+
  const cutoff = Date.now() - STALE_DAYS * 864e5;
  const stale = [];
  for (const tag of await listProjectDirs()) {
    for (const t of await readJson(path.join("projects", tag, "tasks.json"), [])) {
      if (t.status !== "open") continue;
      const touches = (t.history ?? []).map((h) => Date.parse(h.at)).filter(Number.isFinite);
      const last = touches.length ? Math.max(...touches) : NaN;
      if (Number.isFinite(last) && last < cutoff) {
        stale.push({ project: tag, title: t.title, last: new Date(last).toISOString().slice(0, 10) });
      }
    }
  }

  // summary (+ generated stale section so review-to-close is one glance away)
  let summaryOut = payload.summary ?? "";
  if (stale.length) {
    summaryOut += `\n\n## Stale open tasks (untouched ${STALE_DAYS}+ days — review: still real? close? snooze?)\n` +
      stale.slice(0, 15).map((s) => `- [${s.project}] ${s.title} (last touch ${s.last})`).join("\n") + "\n";
  }
  if (summaryOut) await writeOut(path.join("runs", runId, "summary.md"), summaryOut);

  await writeOut(path.join("runs", runId, "run.json"), {
    id: runId, startedAt: now, finishedAt: now,
    sources: payload.sources ?? [],
    newTasks: createdTotal, mergedTasks: mergedTotal, refreshedTasks: refreshedTotal,
    rejectedTasks: rejectedAll.length, staleOpen: stale.length, coverage,
    meetingsProcessed: payload.meetingsProcessed ?? 0,
  });
  const state = await readJson("state.json", { cursors: {} });
  state.lastRun = runId;
  for (const s of payload.sources ?? []) if (s.status === "ok") state.cursors[s.name] = now;
  await writeOut("state.json", state);

  console.log(`Run ${runId}: +${createdTotal} new, ${refreshedTotal} refreshed, ${mergedTotal} merged, ` +
    `${rejectedAll.length} rejected, ${stale.length} stale-open. No deletions.`);

  // MANDATORY: the run is not done until data/ is committed (and pushed if a remote exists).
  try {
    const { committed, pushed } = commitData(runId);
    console.log(committed ? `✓ data/ committed (${runId})${pushed ? " + pushed" : ""}` : "✓ data/ clean — nothing to commit");
  } catch (e) {
    console.error("✗ MANDATORY git commit/push of data/ FAILED:", e.stderr?.toString?.().trim() || e.message);
    console.error("  Fix the git state in data/ and re-run: node scripts/engine.mjs", runId);
    process.exitCode = 1;
  }
}

// runId "YYYY-MM-DD-HHmm" from a real Date in the given IANA timezone
export function localRunId(date = new Date(), tz = "UTC") {
  const p = new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz,
  }).formatToParts(date);
  const g = (t) => p.find((x) => x.type === t)?.value ?? "00";
  return `${g("year")}-${g("month")}-${g("day")}-${g("hour")}${g("minute")}`;
}

// run as CLI only when invoked directly
if (process.argv[1] && process.argv[1].endsWith("engine.mjs")) {
  let runId = process.argv[2];
  // "auto" (or omitted) → stamp the REAL local time, never a hand-typed value
  if (!runId || runId === "auto") {
    let tz = "UTC";
    try {
      const { readFileSync } = await import("node:fs");
      tz = JSON.parse(readFileSync(path.join(DATA, "config.json"), "utf8")).timezone || tz;
    } catch {}
    runId = localRunId(new Date(), tz);
  }
  applyPayload(runId).catch((e) => { console.error(e); process.exit(1); });
}
