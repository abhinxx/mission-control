#!/usr/bin/env node
// Seeds data/ with a crafted DEMO dataset so a fresh clone — and your live demo —
// shows a populated, good-looking dashboard immediately. It's a fictional PM
// (Sam Rivera) at a made-up product company; no real data anywhere. The first
// real `/sync` (or `/setup`) overwrites all of this with your actual work.
//
//   npm run seed:demo              # seed (refuses if data/ already has projects)
//   npm run seed:demo -- --force   # wipe data/ and re-seed
//
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { taskId } from "./engine.mjs";

const DATA = path.join(process.cwd(), "data");
const force = process.argv.includes("--force");

// ---- safety: never silently clobber real data ----
const projectsDir = path.join(DATA, "projects");
if (fs.existsSync(projectsDir) && fs.readdirSync(projectsDir).length && !force) {
  console.error("✗ data/ already has projects. This would overwrite it.");
  console.error("  Re-run with --force to wipe and re-seed:  npm run seed:demo -- --force");
  process.exit(1);
}
if (fs.existsSync(DATA)) fs.rmSync(DATA, { recursive: true, force: true });

const writeJson = (rel, data) => {
  const f = path.join(DATA, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(data, null, 2) + "\n");
};
const writeText = (rel, text) => {
  const f = path.join(DATA, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
};

const OLDEST = "2026-06-05-1400", OLDEST_AT = "2026-06-05T18:00:00.000Z";
const EARLY = "2026-06-09-0930", EARLY_AT = "2026-06-09T13:30:00.000Z";
const LATEST = "2026-06-12-1015", LATEST_AT = "2026-06-12T14:15:00.000Z";

// build a task with sensible defaults + a real engine-compatible id
const task = (t) => ({
  id: taskId(t.source?.ref, t.title),
  title: t.title,
  ...(t.detail ? { detail: t.detail } : {}),
  project: t.project ?? null,
  status: t.status ?? "open",
  ...(t.priority ? { priority: t.priority } : {}),
  source: t.source,
  ...(t.evidence ? { evidence: t.evidence } : {}),
  people: t.people ?? [],
  due: t.due ?? null,
  createdRun: t.createdRun ?? EARLY,
  updatedRun: t.updatedRun ?? LATEST,
  history: t.history ?? [{ run: t.createdRun ?? EARLY, change: "created", at: t.at ?? EARLY_AT }],
  ...(t.notes ? { notes: t.notes } : {}),
});

// ---- people ----
writeJson("people.json", [
  { email: "sam@example.com", name: "Sam Rivera", slackId: "U0SAMRIVERA", role: "Product Manager (you)", projects: ["mobile-app", "billing", "onboarding", "api-platform", "data-platform", "growth", "security", "infra", "partnerships"], lastSeen: LATEST_AT },
  { email: "priya@example.com", name: "Priya Nair", slackId: "U0PRIYANAIR", role: "Engineering Lead", projects: ["billing", "api-platform", "infra"], lastSeen: LATEST_AT },
  { email: "marco@example.com", name: "Marco Rossi", slackId: "U0MARCOROSS", role: "Product Designer", projects: ["mobile-app", "onboarding", "growth"], lastSeen: LATEST_AT },
  { email: "lena@example.com", name: "Lena Schmidt", slackId: "U0LENASCHMI", role: "Data Scientist", projects: ["data-platform", "growth"], lastSeen: LATEST_AT },
  { email: "james@example.com", name: "James Okoro", slackId: "U0JAMESOKOR", role: "Backend Engineer", projects: ["api-platform", "billing", "infra"], lastSeen: EARLY_AT },
  { email: "aisha@example.com", name: "Aisha Khan", slackId: "U0AISHAKHAN", role: "Product Marketing", projects: ["mobile-app", "growth"], lastSeen: LATEST_AT },
  { email: "tom@example.com", name: "Tom Becker", slackId: "U0TOMBECKER", role: "Support Lead", projects: ["billing", "security"], lastSeen: EARLY_AT },
  { email: "yuki@example.com", name: "Yuki Tanaka", slackId: "U0YUKITANAK", role: "Partner — Acme (external)", projects: ["api-platform", "partnerships"], lastSeen: LATEST_AT },
  { email: "noah@example.com", name: "Noah Bennett", slackId: "U0NOAHBENNE", role: "iOS Engineer", projects: ["mobile-app"], lastSeen: LATEST_AT },
  { email: "sofia@example.com", name: "Sofia Marino", slackId: "U0SOFIAMARI", role: "Security Engineer", projects: ["security", "infra"], lastSeen: LATEST_AT },
  { email: "dev@example.com", name: "Dev Patel", slackId: "U0DEVPATEL0", role: "Frontend Engineer", projects: ["onboarding", "mobile-app"], lastSeen: EARLY_AT },
  { email: "clara@example.com", name: "Clara Fontaine", slackId: "U0CLARAFONT", role: "Legal Counsel", projects: ["security", "partnerships"], lastSeen: LATEST_AT },
  { email: "ravi@example.com", name: "Ravi Menon", slackId: "U0RAVIMENON", role: "Data Engineer", projects: ["data-platform", "infra"], lastSeen: EARLY_AT },
  { email: "mia@example.com", name: "Mia Larsson", slackId: "U0MIALARSSO", role: "Partnerships Lead", projects: ["partnerships", "api-platform"], lastSeen: LATEST_AT },
]);

// ---- channels ----
writeJson("channels.json", [
  { id: "C0MOBILE01", name: "mobile-app-build", project: "mobile-app", external: false, lastSeen: LATEST_AT },
  { id: "C0BILLING1", name: "billing-eng", project: "billing", external: false, lastSeen: LATEST_AT },
  { id: "C0ONBOARD1", name: "onboarding-squad", project: "onboarding", external: false, lastSeen: LATEST_AT },
  { id: "C0API00001", name: "api-platform-dev", project: "api-platform", external: false, lastSeen: LATEST_AT },
  { id: "C0PARTNER1", name: "partner-acme-yuki", aka: ["acme-integration"], project: "api-platform", external: true, lastSeen: LATEST_AT },
  { id: "C0DATA0001", name: "data-analytics", project: "data-platform", external: false, lastSeen: LATEST_AT },
  { id: "C0GROWTH01", name: "growth-experiments", project: "growth", external: false, lastSeen: LATEST_AT },
  { id: "C0SEC00001", name: "security-compliance", project: "security", external: false, lastSeen: LATEST_AT },
  { id: "C0INFRA001", name: "platform-infra", project: "infra", external: false, lastSeen: EARLY_AT },
  { id: "C0PARTNR02", name: "partnerships-deals", project: "partnerships", external: false, lastSeen: LATEST_AT },
  { id: "C0PRODUCT1", name: "team-product", project: null, external: false, lastSeen: LATEST_AT },
]);

// ---- config (demo identity — /setup overwrites this) ----
writeJson("config.json", {
  identity: { email: "sam@example.com", name: "Sam Rivera", slackId: "U0SAMRIVERA", atlassianAccountId: "demo:sam-rivera" },
  slack: { channels: [], includeMentions: true, includeDMs: true },
  jira: {
    jql: "assignee = currentUser() OR reporter = currentUser() ORDER BY updated DESC",
    mentionJql: 'comment ~ "Sam Rivera" ORDER BY updated DESC',
  },
  drive: { meetNotesTitleContains: "Notes by Gemini", includeRecentSharedDocs: true },
  google: { gmailConnected: false, calendarConnected: false },
  lookbackDays: 7,
  timezone: "America/New_York",
});

// ---- state ----
writeJson("state.json", {
  lastRun: LATEST,
  cursors: { drive: LATEST_AT, slack: LATEST_AT, jira: LATEST_AT },
});

// ---- lessons ----
writeText("lessons.md", `# Lessons — extraction guidance learned from user feedback

- ${EARLY} — When a Slack thread and a meeting note describe the same ask, prefer the meeting note's phrasing as the task title (Sam reworded two duplicates by hand).
- ${EARLY} — Partner (external) channel asks are real tasks even when nobody @-mentions you; Sam reopened the Yuki rate-limit item after it was dropped.
- ${OLDEST} — Security/compliance asks in Jira comments are real tasks even when Sam isn't the assignee — don't skip them.
`);

// ---- projects: meta + context + tasks ----
const projects = {
  "mobile-app": {
    meta: { name: "Mobile App Revamp", status: "active", summary: "v3 redesign of the iOS/Android app — new nav, faster cold start, refreshed store presence.", people: ["sam@example.com", "marco@example.com", "aisha@example.com", "noah@example.com"], channels: ["C0MOBILE01"], jiraKeys: ["MOB-204", "MOB-219"], docs: [{ title: "Mobile v3 PRD", ref: "https://docs.google.com/document/d/DEMOmob/edit" }] },
    context: `# Mobile App Revamp\n\nGround-up refresh of the mobile experience for the v3 release (target: end of Q3). Three pillars: a simpler tab navigation, sub-second cold start, and an updated App Store listing. Marco owns design, Aisha owns store/marketing, Noah leads iOS, Sam is PM.\n`,
    tasks: [
      task({ project: "mobile-app", title: "Finalize the v3 navigation spec with Marco", detail: "Lock the 4-tab layout and the 'More' overflow before eng picks it up Monday.", priority: "high", due: "2026-06-13", people: ["sam@example.com", "marco@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOmob/edit", label: "Mobile sync — 2026-06-12" }, evidence: { quote: "Sam to finalize the v3 nav spec with Marco before eng starts Monday." }, createdRun: LATEST, at: LATEST_AT }),
      task({ project: "mobile-app", title: "Review the App Store screenshots from Aisha", detail: "Aisha sent 6 candidate screenshots; pick the hero set and reply in #mobile-app-build.", priority: "medium", due: "2026-06-11", people: ["sam@example.com", "aisha@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0MOBILE01/p1749550000", label: "#mobile-app-build" }, evidence: { quote: "@Sam can you pick the hero screenshots? Need them for the store submission." } }),
      task({ project: "mobile-app", title: "Decide the cold-start performance budget", detail: "Noah needs a target: <1.0s or <1.5s p95 cold start? Affects the image-loading rework.", priority: "medium", people: ["sam@example.com", "noah@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOmob2/edit", label: "Mobile perf review — 2026-06-09" }, evidence: { quote: "We need a cold-start budget from Sam before I commit to the loader rewrite." } }),
      task({ project: "mobile-app", title: "Approve the v3 app icon set", status: "done", priority: "low", people: ["sam@example.com", "marco@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0MOBILE01/p1749100000", label: "#mobile-app-build" }, history: [{ run: OLDEST, change: "created", at: OLDEST_AT }, { run: "dashboard", change: "status: open->done", at: "2026-06-08T10:00:00.000Z" }] }),
    ],
  },
  billing: {
    meta: { name: "Billing & Payments", status: "active", summary: "Q3 billing overhaul — usage-based pricing, dunning email revamp, cleaner refund policy.", people: ["sam@example.com", "priya@example.com", "james@example.com", "tom@example.com"], channels: ["C0BILLING1"], jiraKeys: ["BILL-512", "BILL-530", "BILL-541"], docs: [{ title: "Q3 Billing initiative", ref: "https://acme.atlassian.net/browse/BILL-512" }] },
    context: `# Billing & Payments\n\nMoving to usage-based pricing in Q3 and cleaning up the payment-failure (dunning) flow. Priya leads eng, Tom represents support, Sam is PM. The parent initiative is BILL-512.\n`,
    tasks: [
      task({ project: "billing", title: "Map billing epics to the Q3 parent initiative", detail: "Link the 5 billing epics under BILL-512 so the roadmap rolls up correctly.", priority: "high", people: ["sam@example.com", "priya@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMObill/edit", label: "Billing planning — 2026-06-09" }, evidence: { quote: "Sam will map the billing epics under the BILL-512 parent this week." }, notes: [{ run: LATEST, at: LATEST_AT, text: "Priya says 2 epics still need estimates before they can be linked." }] }),
      task({ project: "billing", title: "Spec the usage-based pricing tiers", detail: "Define the 3 metered tiers + overage rates for the Q3 launch.", priority: "high", due: "2026-06-18", people: ["sam@example.com", "priya@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMObill2/edit", label: "Pricing workshop — 2026-06-12" }, evidence: { quote: "Action: Sam to draft the three usage tiers and overage pricing." }, createdRun: LATEST, at: LATEST_AT }),
      task({ project: "billing", title: "Confirm the dunning email copy with Tom", detail: "Support wants softer language on the first failed-payment email.", priority: "medium", people: ["sam@example.com", "tom@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0BILLING1/p1749299000", label: "#billing-eng" }, evidence: { quote: "Can we soften the first dunning email? Customers are reading it as a shutdown notice." } }),
      task({ project: "billing", title: "Approve the refund policy doc", status: "done", priority: "low", people: ["sam@example.com"], source: { type: "jira", ref: "https://acme.atlassian.net/browse/BILL-530", label: "BILL-530" }, history: [{ run: EARLY, change: "created", at: EARLY_AT }, { run: "dashboard", change: "status: open->done", at: "2026-06-11T16:00:00.000Z" }] }),
    ],
  },
  onboarding: {
    meta: { name: "Onboarding Flow", status: "active", summary: "Cutting time-to-value: shorter signup checklist, clearer first-run, welcome-modal experiments.", people: ["sam@example.com", "marco@example.com", "dev@example.com"], channels: ["C0ONBOARD1"], jiraKeys: ["ONB-88", "ONB-94"], docs: [] },
    context: `# Onboarding Flow\n\nReducing time-to-first-value for new signups. Current checklist is 7 steps; data says drop-off spikes after step 3. Marco iterates on the welcome modal, Dev builds the flow.\n`,
    tasks: [
      task({ project: "onboarding", title: "Cut the onboarding checklist from 7 steps to 4", detail: "Decide which 3 steps move to in-product nudges instead of blocking the checklist.", priority: "high", due: "2026-06-16", people: ["sam@example.com", "marco@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOonb/edit", label: "Onboarding review — 2026-06-12" }, evidence: { quote: "Action: Sam to decide the 4 steps that stay in the blocking checklist." }, createdRun: LATEST, at: LATEST_AT }),
      task({ project: "onboarding", title: "Wire up the activation event in the new flow", detail: "Dev needs the exact event definition to instrument step 4.", priority: "medium", people: ["sam@example.com", "dev@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0ONBOARD1/p1749480000", label: "#onboarding-squad" }, evidence: { quote: "@Sam what's the canonical 'activated' event so I can fire it from the new flow?" } }),
      task({ project: "onboarding", title: "A/B test the welcome modal headline", status: "snoozed", priority: "low", people: ["sam@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0ONBOARD1/p1749120000", label: "#onboarding-squad" }, history: [{ run: EARLY, change: "created", at: EARLY_AT }, { run: "dashboard", change: "status: open->snoozed", at: "2026-06-10T09:00:00.000Z" }] }),
    ],
  },
  "api-platform": {
    meta: { name: "Public API Platform", status: "active", summary: "Launching the public API: rate limits, deprecation policy, key rotation, and the Acme partner integration.", people: ["sam@example.com", "priya@example.com", "james@example.com", "yuki@example.com"], channels: ["C0API00001", "C0PARTNER1"], jiraKeys: ["API-301", "API-318"], docs: [{ title: "Rate-limit proposal", ref: "https://docs.google.com/document/d/DEMOapi/edit" }] },
    context: `# Public API Platform\n\nStanding up the public API. Open questions: rate-limit tiers, a deprecation policy, key rotation UX, and the first external partner (Acme, contact Yuki). James owns the gateway, Priya reviews.\n\n## Update log\n\n- ${LATEST} — Yuki pushed back on the proposed 100 req/min default; wants 300 for partners.\n`,
    tasks: [
      task({ project: "api-platform", title: "Reply to Yuki on the rate-limit proposal", detail: "Partner wants 300 req/min for the partner tier vs the proposed 100. Decide and respond.", priority: "high", due: "2026-06-12", people: ["sam@example.com", "yuki@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0PARTNER1/p1749700000", label: "#partner-acme-yuki (external)" }, evidence: { quote: "100/min will throttle our sync jobs — can we get 300 for the partner tier?" }, createdRun: LATEST, at: LATEST_AT }),
      task({ project: "api-platform", title: "Publish the public API docs v1", detail: "Reference docs + a quickstart for the launch. Blocked on the auth section.", priority: "high", due: "2026-06-20", people: ["sam@example.com", "james@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOapi3/edit", label: "API launch sync — 2026-06-09" }, evidence: { quote: "Sam owns getting the v1 docs published before the launch date." } }),
      task({ project: "api-platform", title: "Finalize the API key rotation UX", detail: "How users rotate keys without downtime — needs a design review.", priority: "medium", people: ["sam@example.com", "james@example.com"], source: { type: "jira", ref: "https://acme.atlassian.net/browse/API-318", label: "API-318" } }),
      task({ project: "api-platform", title: "Draft the API deprecation timeline", detail: "How long do we support a version after a new one ships? Propose 6 months.", priority: "medium", people: ["sam@example.com", "james@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOapi2/edit", label: "API design — 2026-06-05" }, createdRun: OLDEST, at: OLDEST_AT, history: [{ run: OLDEST, change: "created", at: OLDEST_AT }] }),
    ],
  },
  "data-platform": {
    meta: { name: "Data & Analytics", status: "active", summary: "Activation metric definition, an exec metrics digest, and retiring the slow legacy dashboards.", people: ["sam@example.com", "lena@example.com", "ravi@example.com"], channels: ["C0DATA0001"], jiraKeys: ["DATA-77", "DATA-91"], docs: [] },
    context: `# Data & Analytics\n\nDefining the activation north-star, shipping an exec metrics digest, and cleaning up the legacy analytics stack. Lena owns the models, Ravi owns the pipelines.\n`,
    tasks: [
      task({ project: "data-platform", title: "Define the north-star metric for activation", detail: "Align with Lena on whether activation = 'completed onboarding + 1 key action in 7 days'.", priority: "high", people: ["sam@example.com", "lena@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOdata/edit", label: "Data sync — 2026-06-09" }, evidence: { quote: "Sam and Lena to lock the activation definition before the metrics review." } }),
      task({ project: "data-platform", title: "Build the weekly exec metrics digest", detail: "Automated Monday digest: activation, revenue, churn. Ravi to wire the pipeline.", priority: "medium", people: ["sam@example.com", "lena@example.com", "ravi@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0DATA0001/p1749460000", label: "#data-analytics" }, evidence: { quote: "@Sam can you confirm the 3 metrics for the exec digest so Ravi can build it?" } }),
      task({ project: "data-platform", title: "Sunset the legacy dashboard queries", status: "dismissed", priority: "low", people: ["sam@example.com"], source: { type: "jira", ref: "https://acme.atlassian.net/browse/DATA-77", label: "DATA-77" }, history: [{ run: EARLY, change: "created", at: EARLY_AT }, { run: "dashboard", change: "status: open->dismissed", at: "2026-06-10T11:00:00.000Z" }] }),
    ],
  },
  growth: {
    meta: { name: "Growth & Experiments", status: "active", summary: "Referral program, pricing-page experiments, and Q3 growth OKRs.", people: ["sam@example.com", "marco@example.com", "lena@example.com", "aisha@example.com"], channels: ["C0GROWTH01"], jiraKeys: ["GRO-42"], docs: [] },
    context: `# Growth & Experiments\n\nDriving signups and conversion through structured experiments. Lena runs the analysis, Marco designs, Aisha handles messaging.\n`,
    tasks: [
      task({ project: "growth", title: "Launch the referral program experiment", detail: "Double-sided incentive, 10% holdout. Needs final reward amounts.", priority: "high", due: "2026-06-17", people: ["sam@example.com", "marco@example.com", "aisha@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOgro/edit", label: "Growth review — 2026-06-12" }, evidence: { quote: "Sam to confirm the referral reward amounts so we can ship the experiment." }, createdRun: LATEST, at: LATEST_AT }),
      task({ project: "growth", title: "Review last week's pricing-page A/B results", detail: "Variant B (annual-default) is +4% conversion but p=0.08 — decide whether to extend.", priority: "medium", people: ["sam@example.com", "lena@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0GROWTH01/p1749500000", label: "#growth-experiments" }, evidence: { quote: "@Sam pricing A/B is close but not significant — extend another week or call it?" } }),
      task({ project: "growth", title: "Draft Q3 growth OKRs", detail: "3 objectives, measurable KRs, aligned with the activation north-star.", priority: "medium", due: "2026-06-19", people: ["sam@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOgro2/edit", label: "OKR planning — 2026-06-09" } }),
    ],
  },
  security: {
    meta: { name: "Security & Compliance", status: "active", summary: "SOC 2 evidence collection, pen-test remediation, and data-retention policy.", people: ["sam@example.com", "sofia@example.com", "tom@example.com", "clara@example.com"], channels: ["C0SEC00001"], jiraKeys: ["SEC-15", "SEC-23"], docs: [{ title: "SOC 2 tracker", ref: "https://acme.atlassian.net/browse/SEC-15" }] },
    context: `# Security & Compliance\n\nDriving the SOC 2 Type II audit and remediating the latest pen test. Sofia leads security engineering, Clara handles legal/policy.\n`,
    tasks: [
      task({ project: "security", title: "Close out the SOC 2 evidence requests", detail: "Auditor needs 8 more pieces of evidence by EOW; 3 are on Sam.", priority: "high", due: "2026-06-13", people: ["sam@example.com", "sofia@example.com"], source: { type: "jira", ref: "https://acme.atlassian.net/browse/SEC-15", label: "SEC-15" }, evidence: { quote: "@Sam — still need the access-review and vendor-list evidence from you for the audit." }, createdRun: EARLY, at: EARLY_AT }),
      task({ project: "security", title: "Review the pen-test findings with Sofia", detail: "2 highs, 5 mediums. Agree on what ships before launch vs. fast-follow.", priority: "high", people: ["sam@example.com", "sofia@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOsec/edit", label: "Security review — 2026-06-12" }, evidence: { quote: "Sam and Sofia to triage the pen-test highs before the launch gate." }, createdRun: LATEST, at: LATEST_AT }),
      task({ project: "security", title: "Update the data-retention policy", status: "snoozed", priority: "low", people: ["sam@example.com", "clara@example.com"], source: { type: "jira", ref: "https://acme.atlassian.net/browse/SEC-23", label: "SEC-23" }, history: [{ run: OLDEST, change: "created", at: OLDEST_AT }, { run: "dashboard", change: "status: open->snoozed", at: "2026-06-09T15:00:00.000Z" }] }),
    ],
  },
  infra: {
    meta: { name: "Platform Infra", status: "active", summary: "Staging→prod migration and picking an observability vendor.", people: ["sam@example.com", "priya@example.com", "james@example.com", "sofia@example.com", "ravi@example.com"], channels: ["C0INFRA001"], jiraKeys: ["INF-7"], docs: [] },
    context: `# Platform Infra\n\nHardening the platform: a zero-downtime staging→prod migration and choosing an observability stack. Priya and James lead.\n`,
    tasks: [
      task({ project: "infra", title: "Approve the staging-to-prod migration plan", detail: "Blue/green cutover plan from Priya; needs a go/no-go and a window.", priority: "medium", people: ["sam@example.com", "priya@example.com", "james@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOinf/edit", label: "Infra sync — 2026-06-09" }, evidence: { quote: "Need Sam's sign-off on the cutover plan and a maintenance window." } }),
      task({ project: "infra", title: "Decide on the observability vendor", detail: "Datadog vs. Grafana Cloud vs. self-host. Cost vs. effort tradeoff doc is ready.", priority: "medium", due: "2026-06-16", people: ["sam@example.com", "ravi@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0INFRA001/p1749470000", label: "#platform-infra" }, evidence: { quote: "@Sam the observability tradeoff doc is ready — can you make the call this week?" } }),
    ],
  },
  partnerships: {
    meta: { name: "Partnerships", status: "active", summary: "Acme QBR prep and the partnerships pipeline.", people: ["sam@example.com", "mia@example.com", "yuki@example.com", "clara@example.com"], channels: ["C0PARTNR02"], jiraKeys: [], docs: [] },
    context: `# Partnerships\n\nManaging the Acme relationship and the broader partner pipeline. Mia leads partnerships, Clara on contracts.\n`,
    tasks: [
      task({ project: "partnerships", title: "Prep the Acme QBR deck", detail: "Quarterly business review with Acme — usage, roadmap, the rate-limit ask.", priority: "high", due: "2026-06-15", people: ["sam@example.com", "mia@example.com", "yuki@example.com"], source: { type: "meet", ref: "https://docs.google.com/document/d/DEMOpar/edit", label: "Partnerships sync — 2026-06-12" }, evidence: { quote: "Sam to own the product section of the Acme QBR deck." }, createdRun: LATEST, at: LATEST_AT }),
      task({ project: "partnerships", title: "Review the partnerships pipeline with Mia", detail: "3 inbound partners; decide which to prioritize for Q3 integration support.", priority: "medium", people: ["sam@example.com", "mia@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0PARTNR02/p1749450000", label: "#partnerships-deals" }, evidence: { quote: "@Sam can we sync on which of the 3 inbound partners to prioritize?" } }),
    ],
  },
};

for (const [tag, p] of Object.entries(projects)) {
  writeJson(`projects/${tag}/project.json`, { tag, ...p.meta, lastSeen: LATEST_AT });
  writeText(`projects/${tag}/context.md`, p.context);
  writeJson(`projects/${tag}/tasks.json`, p.tasks);
}

// ---- unassigned tasks ----
writeJson("projects/_unassigned/tasks.json", [
  task({ project: null, title: "Book the team offsite venue", detail: "Q3 offsite, ~15 people, week of July 14. Get 3 quotes.", priority: "medium", source: { type: "manual", label: "Added manually" }, createdRun: "dashboard", history: [{ run: "dashboard", change: "created (manual)", at: "2026-06-11T10:00:00.000Z" }] }),
  task({ project: null, title: "Follow up with Legal on the DPA redlines", detail: "Acme partner DPA — Legal sent redlines last week, needs a reply.", priority: "medium", due: "2026-06-10", people: ["sam@example.com", "clara@example.com"], source: { type: "slack", ref: "https://acme.slack.com/archives/C0PARTNER1/p1749000000", label: "#partner-acme-yuki" }, evidence: { quote: "@Sam legal redlined the DPA — can you review section 4 on subprocessors?" } }),
  task({ project: null, title: "Submit the Q2 expense report", detail: "Conferences + team lunches. Due to finance by end of month.", priority: "low", source: { type: "manual", label: "Added manually" }, createdRun: "dashboard", history: [{ run: "dashboard", change: "created (manual)", at: "2026-06-12T09:00:00.000Z" }] }),
]);

// ---- runs ----
writeJson(`runs/${OLDEST}/run.json`, {
  id: OLDEST, startedAt: OLDEST_AT, finishedAt: OLDEST_AT,
  sources: [
    { name: "drive", status: "ok", count: 3 },
    { name: "slack", status: "ok", count: 9 },
    { name: "jira", status: "ok", count: 5 },
  ],
  newTasks: 9, mergedTasks: 0, refreshedTasks: 0, rejectedTasks: 0, staleOpen: 0,
  coverage: { channelsRead: 8, registry: 11, missing: ["C0GROWTH01 growth-experiments", "C0PARTNR02 partnerships-deals", "C0PRODUCT1 team-product"] },
  meetingsProcessed: 3,
});
writeText(`runs/${OLDEST}/summary.md`, `# Work summary — ${OLDEST}

## TL;DR
- First broad sweep — stood up 9 projects across product, platform, and ops.
- API deprecation policy and the SOC 2 evidence work both landed on your plate.

## Meetings processed
- API design (2026-06-05) — deprecation timeline.
- Security review kickoff (2026-06-05) — SOC 2 evidence owners.
`);

writeJson(`runs/${EARLY}/run.json`, {
  id: EARLY, startedAt: EARLY_AT, finishedAt: EARLY_AT,
  sources: [
    { name: "drive", status: "ok", count: 4 },
    { name: "slack", status: "ok", count: 16 },
    { name: "jira", status: "ok", count: 7 },
  ],
  newTasks: 11, mergedTasks: 2, refreshedTasks: 1, rejectedTasks: 1, staleOpen: 0,
  coverage: { channelsRead: 10, registry: 11, missing: ["C0PRODUCT1 team-product"] },
  meetingsProcessed: 4,
});
writeText(`runs/${EARLY}/summary.md`, `# Work summary — ${EARLY}

## TL;DR
- Billing planning + data sync produced the week's biggest commitments.
- 1 candidate quarantined (no evidence quote) — see rejected.json.

## New tasks
- [billing] Map billing epics to the Q3 parent initiative — Billing planning (meeting)
- [data-platform] Define the north-star metric for activation — Data sync (meeting)
- [growth] Draft Q3 growth OKRs — OKR planning (meeting)

## Meetings processed
- Billing planning (2026-06-09) — map epics under BILL-512.
- Data sync (2026-06-09) — lock the activation definition.
- Mobile perf review (2026-06-09) — cold-start budget.
- API launch sync (2026-06-09) — v1 docs ownership.
`);

writeJson(`runs/${LATEST}/run.json`, {
  id: LATEST, startedAt: LATEST_AT, finishedAt: LATEST_AT,
  sources: [
    { name: "drive", status: "ok", count: 5 },
    { name: "slack", status: "ok", count: 13 },
    { name: "jira", status: "ok", count: 6 },
    { name: "confluence", status: "skipped", note: "no new @-mentions" },
  ],
  newTasks: 6, mergedTasks: 1, refreshedTasks: 3, rejectedTasks: 0, staleOpen: 1,
  coverage: { channelsRead: 11, registry: 11, missing: [] },
  meetingsProcessed: 5,
});
writeText(`runs/${LATEST}/summary.md`, `# Work summary — ${LATEST}

## TL;DR
- **Mobile v3 nav** spec is due tomorrow — finalize with Marco before eng starts Monday.
- **Yuki (Acme)** is blocked on the API rate-limit decision — wants 300 req/min for partners.
- **SOC 2** evidence is due EOW (Jun 13) — 3 items are on you.
- The **onboarding checklist** cut (7→4 steps) needs your call by Jun 16.
- One stale item resurfaced — the API deprecation timeline hasn't moved since Jun 5.

## New tasks
- [mobile-app] Finalize the v3 navigation spec with Marco — Mobile sync (meeting)
- [onboarding] Cut the onboarding checklist from 7 steps to 4 — Onboarding review (meeting)
- [api-platform] Reply to Yuki on the rate-limit proposal — #partner-acme-yuki (Slack)
- [security] Review the pen-test findings with Sofia — Security review (meeting)
- [growth] Launch the referral program experiment — Growth review (meeting)
- [partnerships] Prep the Acme QBR deck — Partnerships sync (meeting)

## Meetings processed
- Mobile sync (2026-06-12) — finalize v3 nav spec.
- Onboarding review (2026-06-12) — decide the 4 blocking steps.
- Security review (2026-06-12) — triage pen-test highs.
- Growth review (2026-06-12) — referral reward amounts.
- Partnerships sync (2026-06-12) — Acme QBR ownership.

## Slack highlights
- #partner-acme-yuki — Yuki wants 300 req/min for the partner tier (was proposed 100).
- #billing-eng — Tom asking to soften the first dunning email.
- #platform-infra — observability vendor decision waiting on you.

## Jira/Confluence (verify)
- BILL-512 — Q3 billing parent initiative, 2 epics still missing estimates.
- SEC-15 — SOC 2 evidence, 3 items assigned to you, due Jun 13.
- API-318 — key rotation UX, open.

## Projects touched
- mobile-app: v3 nav + store screenshots in flight.
- billing: epic mapping + usage-tier spec underway.
- onboarding: checklist cut pending your decision.
- api-platform: partner rate-limit decision blocking Yuki; v1 docs due Jun 20.
- security: SOC 2 + pen-test remediation hot.
- growth/partnerships: experiment + QBR prep kicked off.
`);

// ---- data/ must be its own git repo (the engine commits to it every run) ----
execSync("git init -q", { cwd: DATA });
execSync("git add -A", { cwd: DATA });
execSync(
  'git -c user.name="Mission Control" -c user.email="noreply@local" commit -q -m "seed demo data"',
  { cwd: DATA },
);

const projectCount = Object.keys(projects).length;
console.log(`✓ Seeded demo data into data/ (${projectCount} projects, ~31 tasks, 14 people, 3 runs) and initialized its git repo.`);
console.log("  Start the dashboard:  npm run dev   →   http://localhost:3000");
console.log("  Replace it for real:  /setup  then  /sync  in Claude Code.");
