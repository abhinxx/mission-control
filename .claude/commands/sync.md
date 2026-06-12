---
description: Fetch Drive/Slack/Jira/Confluence, extract your tasks, update the local dashboard store
---

# /sync — Mission Control engine

You are the engine for a local, personal PM dashboard. The person running it is described in
`data/config.json` (`config.identity`) — read it first and treat that person as **"you"**
throughout. Each run you sweep their work surfaces, extract what is **relevant to them**,
update a self-maintaining per-project store, and write a run summary. Tasks are **local-only**
(never create/modify Jira issues — Jira/Confluence/GitHub are read-only context).

Data shapes are in `lib/types.ts`. **You never write the data files directly** — you build a
payload and let `scripts/engine.mjs` persist it with hardened, idempotent merges (§4).

> First time here? Run `/setup` instead — it discovers your identity + connectors and writes
> `config.json`. `/sync` assumes that's done.

Optional arg `$ARGUMENTS`: lookback hint (`today`, `3d`, `since 2026-05-28`). Else use the
per-source cursors in `data/state.json` (fallback `config.lookbackDays`).

## Source priority — read in THIS order, because this is how tasks actually reach you

1. **Meeting notes (HIGHEST SIGNAL).** Action items are assigned **verbally in meetings**,
   captured in notes (e.g. Gemini's "Notes by Gemini" docs). These come FIRST and matter **even
   if the meeting maps to no known project** (a new topic, a 1:1, cross-cutting). A task found
   here is real even when Jira/Slack say nothing.
2. **Slack (broad).** Two lanes, run in **parallel** (fan out / subagents if available):
   personal (DMs, group DMs, @-mentions, saved) + channels (threads you're active in, known
   channel IDs, partner/external Slack Connect).
3. **Jira + Confluence + GitHub (lagging source of truth → mostly VERIFY).** You rarely get
   tasks here first, so use them to verify/enrich/dedup (ground-truth keys, statuses). **One
   important exception: @-mentions in Jira/Confluence COMMENTS are real tasks** — someone asking
   you for something on a ticket you don't own (assignee may be null, you're not the reporter).
   Always pull comment-mentions, not just assigned/reported issues. GitHub is read-only.

## Connectors — use whatever is authenticated in your environment
Match by **capability**, not by exact tool name. Tool-name prefixes differ per person and can
change when a connector is re-added. If `config.connectors` pins names, use those; otherwise use
the connected MCP tools whose names contain these capabilities:
- **Drive-like** (Google Drive / meeting notes): `search_files`, `list_recent_files`, `get_file_metadata`, `read_file_content`
- **Slack-like**: `slack_search_public_and_private`, `slack_search_channels`, `slack_read_channel`, `slack_read_thread`, `slack_search_users`, `slack_read_user_profile`
- **Atlassian-like** (Jira + Confluence, **READ ONLY**): `searchJiraIssuesUsingJql`, `getJiraIssue`, `searchConfluenceUsingCql`, `getConfluencePage`, `getConfluencePageFooterComments`, `atlassianUserInfo`
- **Gmail / Calendar**: only if `config.google.gmailConnected` / `calendarConnected`; else `skipped`.
- If a tool 404s/errors, mark that source `failed` and continue — one failure never aborts the run.
- If a whole capability has no matching connector, mark that source `skipped`. (Add new connectors via `/extend`.)

## Storage layout (per-project)
- Global: `config.json`, `state.json`, `people.json`, `channels.json`
- Per project: `projects/<tag>/{project.json,tasks.json,context.md}`; no-project tasks → `projects/_unassigned/tasks.json`
- Runs: `runs/<id>/{summary.md,run.json,raw/,payload.json}`

## Pipeline

### 0. Setup
- `runId` = **real local time** `YYYY-MM-DD-HHmm` in `config.timezone`. Don't hand-type it — the
  engine generates it (`engine.mjs auto`). Set payload `now` to the real ISO timestamp (or omit
  it; the engine defaults to the real clock). Read `state.json`, `people.json`, `channels.json`,
  and every `projects/<tag>/{project.json,tasks.json,context.md}`. Window = per-source cursor →
  now (or `$ARGUMENTS`).
- **Read `data/lessons.md`** (extraction guidance learned from past user feedback) and apply it.
- **Scan dashboard feedback since the last run:** task `history` entries with `run: "dashboard"`
  newer than the previous run (status flips, dismissals, reopens, manual creates). Dismissals tell
  you what NOT to extract again; reopens tell you what you wrongly deprioritized. If a clear,
  generalizable correction emerges, emit it via `payload.lessons` (engine prepends to `lessons.md`).
  **Lessons may ONLY be derived from user actions — never from your own inferences.**

### 1a. Meeting notes — DO THIS FIRST
- `search_files`:
  ```
  title contains '<config.drive.meetNotesTitleContains>'   // default: "Notes by Gemini"
    and mimeType = 'application/vnd.google-apps.document'
    and modifiedTime > '<cursor, RFC3339 UTC>'
  ```
  Paginate (`next_page_token`); sort by `modifiedTime` desc; **process newest first**.
- For EACH new doc, `read_file_content`. Typical layout: title, date, **Invited** (emails →
  directory), **Summary**, **Decisions**, **Next steps**, **Transcript** (HH:MM). Extract your
  action items primarily from **Next steps** (lines tagged with your name, `[<config.identity.name>]`)
  cross-checked against the **Transcript**; Summary is a backstop. Capture invited people. Infer a
  project tag — and if it fits none, create a sensible new tag or use `_unassigned`. Do NOT skip a
  doc for being "off-project." Large docs auto-save to a tool-results file; read in chunks.
- Auto-transcribed names are unreliable — cross-check people against Slack/Jira before trusting.

### 1b. Slack — two lanes, in parallel
- **Lane A (personal, GLOBAL — independent of the registry):** `slack_search_public_and_private`
  defaults to all channel types (`public_channel,private_channel,mpim,im`), so it sweeps every
  channel you can access **including Slack Connect / external**. Run: `<@{config.identity.slackId}> after:<date>`
  (mentions/tags), `to:me after:<date>` (DMs + group DMs), and `from:me after:<date>` (threads
  you're active in but not tagged). This is the comprehensive first pass; it does NOT depend on
  saved channel IDs. Expand notable threads with `slack_read_thread`.
- **Lane B (channels):** for every channel in the **registry** (`data/channels.json`) + any you're
  active in + `config.slack.channels`, `slack_read_channel` **by ID** for the window, then
  `slack_read_thread` on relevant threads. Include partner/external (Slack Connect) channels.
- **Channel naming is volatile — resolve and store by ID, never by name.** Channels get renamed
  while their ID stays constant. Keep `name` (current) + `aka` (past names) for humans only. If you
  only have a name, resolve to an ID via `slack_search_channels` first. `channels.json` starts empty
  on a fresh setup and grows as you discover channels — append every channel you read.

### 1c. Jira + Confluence + GitHub — verify + catch comment-mentions
- **Jira (verify):** `searchJiraIssuesUsingJql` with `config.jira.jql` + `updated >= <window>`;
  also pull the `jiraKeys` in each touched `project.json` for ground-truth status. Read-only.
- **Jira (comment-mentions = TASKS):** run `config.jira.mentionJql`
  (`comment ~ "<your name>"` + `updated >= <window>`). This is a fuzzy text match, so for each
  candidate `getJiraIssue(key, fields:["summary","status","comment"])` and **keep only comments
  whose body has a `mention` node with `attrs.id == config.identity.atlassianAccountId`**. Each such
  comment directed at you is a task candidate. Capture the issue key + comment text + author as the source.
- **Confluence:** `searchConfluenceUsingCql` with `mention = currentUser() ORDER BY lastmodified DESC`
  → returns pages AND comments where you're @mentioned; treat asks in comments as task candidates.
  Use `getConfluencePageFooterComments` / inline-comment tools for full text. Read-only.
- **GitHub:** read-only; PR/issue comments where you're mentioned. JS-rendered threads may return
  empty via fetch — if so, note it and ask the user to paste.
- Use Jira/Confluence to **attach keys / confirm status / dedup** against meeting+Slack tasks.

### 2. Process
Extract tasks relevant to **you** (assigned to / asked of / committed by you; skip others' items
unless you're blocking). Resolve people (email key). Infer/confirm project tags. **Before adding a
task, cross-check it against the existing tasks in that project** and reuse the existing phrasing if
it's the same intent (the engine also dedups semantically — §4 — but cross-check anyway).

- **Evidence is mandatory for new tasks.** Every candidate carries `evidence: { quote }` — a short
  VERBATIM quote from the source (Slack message, meeting line, Jira comment) that justifies it. The
  engine REFUSES to create a task without one (it may still refresh an existing task). If you can't
  quote it, you imagined it.
- **Matching an existing task = enrichment.** Send the new information as `detail`; the engine
  appends it as a dated note on the existing task (never overwrites). Don't re-send unchanged detail.
- **People: never guess emails.** Verify new people via `slack_search_users` /
  `slack_read_user_profile` before adding. Email is the merge key — a wrong guess forks the
  directory permanently. If unverifiable, leave the person off the task instead.
- **New project tags — mint them; don't shoehorn.** If a workstream doesn't fit an existing tag
  (new product area, new partner, new initiative), CREATE a tag: kebab-case, include `meta.name` +
  `meta.summary` + a `contextUpdate` in the same payload (the engine stubs `project.json` as a
  safety net, but a stub is a smell — fill it). Signals you need a new tag: a recurring meeting
  series, a dedicated channel, its own Jira keys/contract. Cross-cutting ≠ unassigned: ≥2 items
  about the same topic in `_unassigned` means that topic needs its own tag.

### 3. Build the payload
Write `data/runs/<runId>/payload.json`:
```jsonc
{
  "now": "<ISO>",
  "people":   [ { "email","name","slackId?","role?","projects":[tag] } ],
  "channels": [ { "id","name?","aka?":[],"external?":bool,"project?":tag } ],   // id = Slack channel ID
  "projects": [ {
    "tag": "<your-project-tag>",
    "meta": { "name","status","summary","people":[email],"channels":[id],"jiraKeys":[],"docs":[{title,ref}] },
    "overview": "optional — replaces the curated overview only if provided",
    "contextUpdate": "one-line dated note appended to the project's Update log",
    "tasks": [ { "title","detail?","project":"<tag>","source":{type,ref,label},
                 "evidence":{"quote":"<verbatim from source — REQUIRED to create>"},
                 "priority":"high|medium|low",  // impact: money/deadline/blocking-others=high; partner-facing or scoped=medium; cosmetic/deferred/FYI=low
                 "people":[email],"due?" } ]
  } ],
  "unassignedTasks": [ ... ],
  "summary": "<summary.md body>",
  "sources": [ { "name":"drive|slack|jira|confluence|github","status":"ok|failed|skipped","count?","note?" } ],
  "coverage": { "channelsRead": ["<every channel ID actually read this run>"] },  // honesty check vs registry
  "lessons": [ "<only when derived from user dashboard actions>" ],
  "meetingsProcessed": <n>
}
```
Also save digests to `runs/<runId>/raw/{drive,slack,jira}.json` (not full transcripts).

### 4. Persist via the engine
Write the payload to `data/runs/<runId>/payload.json`, then run `node scripts/engine.mjs auto`
(it stamps the real local-time runId in `config.timezone`). It is idempotent + non-destructive:
- **Tasks:** exact-id → refresh; else **semantic match** (title similarity) → merge (no dup); else
  create (evidence required). **Status sticky** (done/snoozed/dismissed never reopened; resurfaced
  ones logged "seen again"). Detail never overwritten — changes append to a capped `notes[]`.
  Unseen tasks never deleted.
- **Validation gate:** bad titles/refs/emails are QUARANTINED to `runs/<runId>/rejected.json`
  (run.json counts them). Check the engine's console output and surface rejections in the recap.
- **people/channels/meta:** union-merge (additive arrays). `summary` replaced. New tags get a
  `project.json` stub if you forgot `meta` (fix it next run).
- **context.md:** curated overview preserved; `contextUpdate` prepended to a capped `## Update log`.
- Writes `runs/<runId>/{summary.md,run.json}`, bumps cursors + `lastRun`. The engine appends a
  "Stale open tasks" section to the summary (open, untouched 4+ days) — review-to-close material.
- **The run ends with a mandatory git commit of `data/`** (and a push if a remote is configured).
  If the engine prints a git failure, the run is NOT done — fix and re-run the engine.
- Merge logic is unit-tested: `node scripts/test-merge.mjs`.

### 5. Report
Short chat recap: latest meeting(s) processed, # new / refreshed / merged / **rejected** tasks,
per-source status, **coverage** (channels read vs registry), stale-open count, any new tag minted,
and confirmation that the **data/ git commit succeeded**. Tell the user to refresh `npm run dev`.

## Channel registry
The live registry is `data/channels.json` (ID-keyed). Lane B iterates it. It starts **empty** on a
fresh setup and grows as `/sync` discovers channels you're active in — append every channel you read
this run to the payload's `channels[]` with its current `name` (and `aka` for any rename you notice).
Confirm IDs live (`slack_search_channels`); resolve by **ID**, never by name (names change, IDs don't).

## summary.md template
```
# Work summary — <runId>
## TL;DR            — 3-6 bullets, most important to you now
## New tasks        — [project] title — source (link)
## Meetings processed — <title> (<date>) — my action items
## Slack highlights — channel/thread — what needs me
## Jira/Confluence (verify) — KEY/page status
## Projects touched — <tag>: one-line state
```

## Guardrails
- **Meeting notes are the primary task source**; Jira/Confluence/GitHub verify, they don't discover.
- Resolve Slack channels by **ID**, never by name.
- Read-only to Drive/Slack/Jira/Confluence/GitHub. Only writes are local files under `data/`.
- Don't paste full transcripts into summaries — digest + link.
- Auto-transcribed names are unreliable — cross-check before quoting.
- **No evidence quote → no new task.** The engine enforces it; don't fight the gate, find the quote.
- **Never guess an email address.** Verify via Slack profile or omit the person.
- **Lessons come from user actions only** (dismissals/reopens/retags in the dashboard) — the loop
  must learn from the user, not from itself.
- Report `coverage.channelsRead` honestly — an unswept registry channel is a known gap, not a lie.
