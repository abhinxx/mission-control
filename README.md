<div align="center">

# 🛰️ Mission Control

**One to-do dashboard for everything on your plate — kept up to date by Claude.**

**▶ [View the pitch deck](https://abhinxx.github.io/mission-control/)**

</div>

---

## What it actually does

You spend all day in meetings, Slack, and Jira — and the things you're supposed to do get
buried across all of them.

**Mission Control fixes that.** Claude reads your meetings, Slack, and Jira, figures out which
tasks are actually *yours*, and shows them in one simple dashboard on your own machine. You just
check things off. Run it again tomorrow and it picks up what's new — and remembers what you've
already done.

- 🖥️ **Runs on your laptop.** No server, no accounts, no SaaS. Your data never leaves your machine.
- 🤖 **Claude is the engine.** It does the reading and sorting; you review.
- 📈 **Gets smarter each run.** It learns your projects, your people, and your judgment over time.

---

## Get started (5 minutes)

### 1. Get the code running

```bash
git clone https://github.com/abhinxx/mission-control.git
cd mission-control
npm install
npm run seed:demo     # loads example data so you can see what it looks like
npm run dev           # open http://localhost:3000
```

You'll land on a **fully populated demo dashboard.** That's the example data — next you'll replace
it with *your* real work.

### 2. Make it yours — in Claude Code

Open this folder in [Claude Code](https://claude.com/claude-code) and type:

```
/setup
```

It's a 2-minute chat: Claude finds your identity and your connected tools, confirms a few details
with you, and clears the demo data. **One time only.**

### 3. Do your first real sync

```
/sync
```

This pulls your actual meetings, Slack, and Jira and fills the dashboard with *your* tasks.

> 💡 **Run your first 1–3 syncs on Claude Opus.** The first run builds your whole people/project
> directory from scratch, so the smartest model is worth it. After that the context is established
> and **Claude Sonnet handles daily runs great** (faster + cheaper).

### 4. (Optional) Put it on autopilot

Want it fresh every morning without thinking about it? Just ask Claude:

```
Set up a routine that runs /sync every weekday at 9am.
```

Done — your dashboard updates itself before you start the day.

---

### ⚡ Shortcut: let Claude do steps 1–3 for you

Don't want to run the commands yourself? Paste this into Claude Code and it does the whole thing:

```text
Set up "Mission Control" for me, and ask whenever you need input:
1. Clone https://github.com/abhinxx/mission-control and cd into it.
2. Run `npm install`.
3. Read .claude/commands/setup.md and follow it (discover my identity + connectors, confirm with me).
4. Read .claude/commands/sync.md and follow it to pull my real tasks in.
5. Start the dev server and open http://localhost:3000.
```

---

## What you'll need

**[Claude Code](https://claude.com/claude-code)** + **Node.js 20+**, plus a few MCP connectors so
Claude has something to read. Recommended:

| Connector | Why |
|---|---|
| **Slack** (or Microsoft Teams) | Where most asks reach you |
| **Google Drive** | Meeting notes (e.g. Gemini "Notes by Gemini") — the #1 source of your tasks |
| **Atlassian** (Jira + Confluence) | Tickets and @-mentions in comments |

More connectors = better coverage. Got Notion, Linear, Gmail, or Teams instead? You can add them
just by asking Claude — see **Make it yours** below. Missing one entirely? It just stays off.

---

## Why you can trust it

Claude proposes; a hardened local engine decides what actually gets saved:

- **No made-up tasks.** A task is only created if there's a real verbatim quote from a meeting,
  message, or ticket behind it.
- **It never undoes your decisions.** Mark something done or snoozed and the next sync won't reopen it.
- **Full undo.** Your `data/` folder is its own git repo — every sync is a commit you can revert.
- **Stays private.** All your data is local and git-ignored. Toggle **Privacy mode** to blur names
  and titles when screensharing.

## Make it yours

Open the **Extend** page in the dashboard for copy-ready prompts to add a connector, a new view, a
new field, or a schedule. The whole app is just files Claude can edit — so you reshape it by asking.

---

<div align="center">
<sub>Local. Self-learning. Yours to reshape. Built on Claude, for everyone.</sub>
</div>
