<div align="center">

# 🛰️ Mission Control

**Your personal command center — run entirely by Claude.**

Pulls your meetings, Slack, and Jira; extracts the tasks that are *yours*; keeps a living
directory of your people, projects, and channels — and renders it all in a local dashboard.

No server. No SaaS. No accounts. Your data never leaves your machine.

**▶ [View the pitch deck](https://abhinxx.github.io/mission-control/)**

</div>

---

## ✨ Set it up by pasting one prompt to Claude

If you have [Claude Code](https://claude.com/claude-code), you don't need to read any further —
just **paste this into Claude** and it does the whole thing for you:

```text
Set up "Mission Control" for me, step by step, and ask me whenever you need input:

1. Clone https://github.com/abhinxx/mission-control and cd into it.
2. Run `npm install`.
3. Read .claude/commands/setup.md and follow it: auto-discover my identity and
   connected tools (Google Drive, Slack, Jira), confirm the details with me, and
   write my config.
4. Read .claude/commands/sync.md and follow it to pull my real meetings, Slack,
   and Jira into the dashboard.
5. Start the dev server and open http://localhost:3000 so I can see it.
```

That's the whole pitch: clone it, talk to Claude for two minutes, and you have *your* mission
control — wired to *your* Slack, *your* Jira, *your* meetings.

---

## 👀 Just want to see it first? (60-second demo)

```bash
npm install
npm run seed:demo      # crafted fictional data — wiped the moment you sync for real
npm run dev            # → http://localhost:3000
```

You'll land on a fully populated dashboard for a fictional PM. When you're ready to make it
yours, run `/setup` then `/sync` in Claude Code (or paste the prompt above).

---

## 🧠 How it works — the model proposes, the engine disposes

```
/setup  (once)  ─┐
                 ├─►  data/  (JSON + Markdown)  ◄──  Next.js dashboard
/sync   (engine) ┘   state / history / tasks        view + check off tasks
```

Claude does the fuzzy work — fetch, extract, judge what's relevant. But every **write** goes
through `scripts/engine.mjs`, which enforces hard guarantees so you can trust it unattended:

- **🔒 `data/` is its own git repo.** Every run ends with a mandatory commit — `git -C data log`
  is a full audit trail, `git -C data revert` undoes any run. Stays local unless *you* add a remote.
- **🧾 Evidence gate.** Creating a task requires a verbatim quote from the source. No quote, no
  task — hallucinated work items are refused.
- **🧹 Validation + quarantine.** Bad titles/refs/emails are quarantined, never silently written.
- **📌 Sticky status + enrichment.** Done/snoozed tasks are never reopened; re-seen tasks get dated
  notes appended (your `detail` is never clobbered); reworded duplicates merge instead of piling up.
- **📚 Lessons loop.** Extraction guidance only ever learns from *your* actions in the dashboard
  (dismissals, reopens) — never from the model's own guesses.

Merge logic is unit-tested: `npm test`.

## 🧩 Make it your own — by chatting with Claude

The **Extend** page in the dashboard has copy-ready prompts to add a connector (Notion, Linear,
Outlook…), a new view, a new task field, or a sync schedule. Copy one, paste it into Claude Code,
and it edits the codebase for you. The whole thing is just files Claude can change.

## 🙈 Privacy

- All your work data lives locally under `data/` and is **git-ignored** — it never leaves your machine.
- Screensharing a real instance? Toggle **Privacy mode** in the sidebar to blur task titles, people,
  and summaries (hover any field to peek).

## 📂 Layout

| Path | What |
|---|---|
| `.claude/commands/setup.md` | One-time onboarding skill |
| `.claude/commands/sync.md` | The engine pipeline Claude follows each run |
| `scripts/engine.mjs` | Hardened, idempotent persistence (the "disposes" half) |
| `scripts/seed-demo.mjs` | The demo dataset |
| `lib/types.ts` · `lib/store.ts` | Data model · read/write helpers |
| `app/` · `components/` | Dashboard pages · UI |
| `data/` *(git-ignored)* | Your local store: config, people, channels, `projects/<tag>/`, `runs/<id>/` |

## ✅ Requirements

- [Claude Code](https://claude.com/claude-code) with MCP connectors for **Google Drive**, **Slack**,
  and **Atlassian** (Jira/Confluence). Gmail + Calendar are optional. Missing one? It just stays off
  until you add it.
- **Node.js 20+**

---

<div align="center">
<sub>Built to be cloned, shared, and made your own. Local-first, forever.</sub>
</div>
