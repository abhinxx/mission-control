#!/usr/bin/env node
// Proves the hardened merge behavior. Run: node scripts/test-merge.mjs
import { reconcileTasks, updateContext, sameIntent, validateCandidate, appendLessons, taskId } from "./engine.mjs";

let pass = 0, fail = 0;
const ok = (name, cond) => { (cond ? pass++ : fail++); console.log(`${cond ? "✓" : "✗ FAIL"}  ${name}`); };

const RUN = { runId: "test-run", now: "2026-06-02T17:00:00.000Z" };
const DOC = "https://docs.google.com/document/d/1P-cyEcS/edit";

const existing = [
  { id: "74702d4f7d", title: "Finalize the Q3 launch deck", status: "done", source: { type: "meet", ref: DOC }, history: [] },
  { id: "abc1230000", title: "Map billing epics to parent initiative", status: "open", source: { type: "meet", ref: DOC }, history: [] },
];

// 1) reworded duplicate of a DONE task → must NOT create, must NOT reopen
const r1 = reconcileTasks(existing, [
  { title: "Finish the Q3 launch deck", source: { type: "meet", ref: DOC, label: "x" } },
], RUN);
ok("reworded dup does not create a new task", r1.tasks.length === existing.length);
ok("reworded dup is counted as merged", r1.merged === 1 && r1.created === 0);
ok("sticky: done task stays done (no reopen)", r1.tasks.find((t) => t.id === "74702d4f7d").status === "done");

// 2) genuinely different task → must create
const r2 = reconcileTasks(existing, [
  { title: "Schedule the OK to Define meeting", source: { type: "meet", ref: DOC, label: "x" } },
], RUN);
ok("genuinely new task is created", r2.created === 1 && r2.tasks.length === existing.length + 1);

// 3) exact same task re-run → no-op (no dup, no new)
const r3 = reconcileTasks(existing, [
  { title: "Map billing epics to parent initiative", source: { type: "meet", ref: DOC } },
], RUN);
ok("exact re-run is a no-op (no duplicate)", r3.created === 0 && r3.tasks.length === existing.length);

// 4) sameIntent sanity
ok("sameIntent: paraphrase matches", sameIntent("Finalize Q3 launch deck", "Finish Q3 launch deck"));
ok("sameIntent: unrelated does not match", !sameIntent("Map mobile epics", "Book flight to Lisbon"));

// 5) context is non-destructive
const c1 = updateContext("# Billing overview\nTwo surfaces: web + mobile.", { update: "synced epics", runId: "2026-06-02-1700" });
ok("context keeps the overview", c1.includes("Two surfaces: web + mobile."));
ok("context adds an Update log entry", c1.includes("## Update log") && c1.includes("synced epics"));
const c2 = updateContext(c1, { update: "answered Priya", runId: "2026-06-02-1800" });
ok("context preserves prior log entries (nothing lost)", c2.includes("synced epics") && c2.includes("answered Priya"));
ok("context keeps overview after 2nd update", c2.includes("Two surfaces: web + mobile."));

// 6) enrichment: matching an existing OPEN task appends a note, never overwrites detail
const enrichBase = [
  // real hash id so the EXACT-id path (not semantic fallback) is exercised
  { id: taskId(DOC, "Map billing epics to parent initiative"), title: "Map billing epics to parent initiative", detail: "original core detail", status: "open", source: { type: "meet", ref: DOC }, history: [] },
];
const r6 = reconcileTasks(enrichBase, [
  { title: "Map billing epics to parent initiative", detail: "UPDATE: Priya says 6 left", source: { type: "meet", ref: DOC } },
], RUN);
const t6 = r6.tasks[0];
ok("enrich: detail is NOT overwritten", t6.detail === "original core detail");
ok("enrich: new info lands as a dated note", (t6.notes ?? []).some((n) => n.text.includes("6 left")));
ok("enrich: exact match counted as refreshed", r6.refreshed === 1 && r6.created === 0);
const r6b = reconcileTasks(r6.tasks, [
  { title: "Map billing epics to parent initiative", detail: "UPDATE: Priya says 6 left", source: { type: "meet", ref: DOC } },
], RUN);
ok("enrich: identical note is not duplicated", (r6b.tasks[0].notes ?? []).length === 1);

// 7) evidence gate: no evidence.quote → may refresh, may NOT create
const r7 = reconcileTasks(enrichBase, [
  { title: "A brand new task nobody has seen", detail: "x", source: { type: "slack", ref: "https://acme.slack.com/archives/C123/p1" }, _createBlocked: true },
], RUN);
ok("evidence gate: creation blocked without quote", r7.created === 0 && r7.blocked.length === 1);
const r7b = reconcileTasks(enrichBase, [
  { title: "Map billing epics to parent initiative", detail: "refresh works without quote", source: { type: "meet", ref: DOC }, _createBlocked: true },
], RUN);
ok("evidence gate: refresh allowed without quote", r7b.refreshed === 1 && r7b.blocked.length === 0);

// 8) validateCandidate: quarantine rules
const good = {
  title: "Confirm the billing phase split with Priya",
  source: { type: "slack", ref: "https://acme.slack.com/archives/C0B7Y9WHNH0/p178" },
  evidence: { quote: "could you please check if we have a partner" },
  people: ["priya@example.com"],
};
ok("validate: good candidate passes", validateCandidate(good).fatal.length === 0 && !validateCandidate(good).createBlocked);
ok("validate: missing quote only blocks creation", validateCandidate({ ...good, evidence: undefined }).fatal.length === 0 && validateCandidate({ ...good, evidence: undefined }).createBlocked);
ok("validate: off-allowlist ref is fatal", validateCandidate({ ...good, source: { type: "slack", ref: "https://evil.example.com/x" } }).fatal.length > 0);
ok("validate: bad email is fatal", validateCandidate({ ...good, people: ["not-an-email"] }).fatal.length > 0);
ok("validate: short title is fatal", validateCandidate({ ...good, title: "do it" }).fatal.length > 0);
ok("validate: manual source needs no ref", validateCandidate({ ...good, source: { type: "manual" } }).fatal.length === 0);

// 9) lessons: prepend, keep prior, cap
const l1 = appendLessons(null, ["Slack after: excludes that day — use unix after param"], "2026-06-10-1200");
const l2 = appendLessons(l1, ["Drive modifiedTime filter unreliable — re-check timestamps"], "2026-06-10-1300");
ok("lessons: new lesson prepended", l2.split("\n").filter((l) => l.startsWith("- "))[0].includes("Drive modifiedTime"));
ok("lessons: prior lesson kept", l2.includes("unix after param"));
const many = appendLessons(l2, Array.from({ length: 40 }, (_, i) => `lesson ${i}`), "r");
ok("lessons: capped at 30", many.split("\n").filter((l) => l.startsWith("- ")).length === 30);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
