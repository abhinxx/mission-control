import type { Task, TaskPriority, TaskStatus } from "./types";

export function timeAgo(iso?: string): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return iso;
  const diff = Date.now() - t;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

// Format a real ISO timestamp, with the zone label. Pass an IANA `tz` to pin it
// (e.g. "Europe/Paris"); omit it to render in the viewer's own local timezone —
// the right default for a tool anyone can run.
// e.g. "2 Jun 2026 · 16:34 CEST"
export function formatStamp(iso?: string, tz?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...(tz ? { timeZone: tz } : {}),
    timeZoneName: "short",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")} · ${get("hour")}:${get("minute")} ${get("timeZoneName")}`;
}

// runId is "YYYY-MM-DD-HHmm" -> "Jun 1, 2026 · 17:00" (fallback when no ISO)
export function formatRunId(id: string): string {
  const m = id.match(/^(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})$/);
  if (!m) return id;
  const [, y, mo, d, hh, mm] = m;
  const date = new Date(Number(y), Number(mo) - 1, Number(d));
  const dateStr = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${dateStr} · ${hh}:${mm}`;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  open: "Open",
  done: "Done",
  snoozed: "Snoozed",
  dismissed: "Dismissed",
};

export function statusBadgeClass(status: TaskStatus): string {
  switch (status) {
    case "done":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
    case "snoozed":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
    case "dismissed":
      return "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400 line-through";
    default:
      return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
  }
}

export const PRIORITY_RANK: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };

export function priorityBadgeClass(p: TaskPriority): string {
  switch (p) {
    case "high":
      return "bg-red-100 text-red-700 ring-red-600/20 dark:bg-red-950 dark:text-red-300";
    case "medium":
      return "bg-amber-100 text-amber-800 ring-amber-600/20 dark:bg-amber-950 dark:text-amber-300";
    default:
      return "bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-400";
  }
}

// When a task entered the system: createdRun "YYYY-MM-DD-HHmm" → Date;
// manual ("dashboard") → first history timestamp.
export function taskAddedAt(t: Task): Date | null {
  const m = t.createdRun?.match(/^(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})$/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  const at = t.history?.[0]?.at;
  return at ? new Date(at) : null;
}

export const SOURCE_LABELS: Record<string, string> = {
  meet: "Meeting",
  slack: "Slack",
  jira: "Jira",
  doc: "Doc",
  gmail: "Gmail",
  calendar: "Calendar",
  manual: "Manual",
};

export function initials(name?: string, email?: string): string {
  const base = name || email || "?";
  const parts = base.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

// Deterministic, tasteful color per project tag — for fast visual scanning.
const PROJECT_PALETTE = [
  { dot: "bg-blue-500", badge: "bg-blue-50 text-blue-700 ring-blue-600/15" },
  { dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/15" },
  { dot: "bg-violet-500", badge: "bg-violet-50 text-violet-700 ring-violet-600/15" },
  { dot: "bg-amber-500", badge: "bg-amber-50 text-amber-800 ring-amber-600/15" },
  { dot: "bg-rose-500", badge: "bg-rose-50 text-rose-700 ring-rose-600/15" },
  { dot: "bg-cyan-500", badge: "bg-cyan-50 text-cyan-700 ring-cyan-600/15" },
  { dot: "bg-fuchsia-500", badge: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-600/15" },
  { dot: "bg-teal-500", badge: "bg-teal-50 text-teal-700 ring-teal-600/15" },
  { dot: "bg-orange-500", badge: "bg-orange-50 text-orange-700 ring-orange-600/15" },
  { dot: "bg-indigo-500", badge: "bg-indigo-50 text-indigo-700 ring-indigo-600/15" },
];

// Stable color per tag via a tiny string hash — no project names are baked in,
// so it colors your projects the same way it colors anyone else's.
export function projectColor(tag?: string | null) {
  if (!tag) return { dot: "bg-zinc-400", badge: "bg-zinc-100 text-zinc-600 ring-zinc-500/15" };
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  return PROJECT_PALETTE[h % PROJECT_PALETTE.length];
}
