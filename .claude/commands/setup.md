---
description: One-time onboarding — discover your identity + connectors, write your config, and launch your dashboard
---

# /setup — personalize this Mission Control for you

This makes a freshly-cloned dashboard *yours*. You run it once. It discovers who you are
from your connected tools, confirms the details with you, writes `data/config.json`, makes
sure the local store is ready, and opens the dashboard. After this, `/sync` does the real work.

**Principles:** confirm before you write (never guess an identity), keep connectors read-only,
the only writes are local files under `data/`. Data shapes live in `lib/types.ts`.

## 0. See what's connected
List the MCP connectors authenticated in this environment and bucket them by capability:
- **Drive-like** (Google Drive — for Gemini meeting notes & shared docs): tools like `search_files`, `read_file_content`.
- **Slack-like**: `slack_search_public_and_private`, `slack_search_users`, `slack_read_user_profile`, …
- **Atlassian-like** (Jira + Confluence): `atlassianUserInfo`, `searchJiraIssuesUsingJql`, …
- **Gmail / Calendar** (optional).

Tell the user which of these you found. A missing connector isn't fatal — that source just stays off until they add it (point them at `/extend`).

## 1. Auto-discover identity (then CONFIRM — never assume)
Pull what you can from the connectors so the user mostly just says "yes":
- **Atlassian:** call `atlassianUserInfo` → `accountId`, display `name`, `email`. This is the most reliable anchor.
- **Slack:** find the user's own member ID. Use the email/name from Atlassian with `slack_search_users`, then `slack_read_user_profile` to confirm the `slackId` (starts with `U`). If ambiguous, show candidates and ask.
- **Timezone:** infer from the environment if possible (e.g. `date +%Z`), otherwise ask. Store as an IANA name (e.g. `Europe/Paris`, `America/New_York`).
- **Meeting-notes title:** default `"Notes by Gemini"`. Ask if their meeting notes are titled differently.

Present everything you found in one short block and ask the user to confirm or correct **before writing anything**. If you couldn't verify a value, ask — do not invent emails or IDs (a wrong email permanently forks the directory).

## 2. Write `data/config.json`
Once confirmed, write it (shape in `lib/types.ts` → `Config`):
```jsonc
{
  "identity": { "email": "...", "name": "...", "slackId": "U...", "atlassianAccountId": "..." },
  "slack":    { "channels": [], "includeMentions": true, "includeDMs": true },
  "jira":     {
    "jql": "assignee = currentUser() OR reporter = currentUser() ORDER BY updated DESC",
    "mentionJql": "comment ~ \"<their display name>\" ORDER BY updated DESC"
  },
  "drive":    { "meetNotesTitleContains": "Notes by Gemini", "includeRecentSharedDocs": true },
  "google":   { "gmailConnected": false, "calendarConnected": false },
  "lookbackDays": 7,
  "timezone": "<IANA tz>"
}
```
- Build `jira.mentionJql` from the confirmed display name.
- Set `google.*` to `true` only if those connectors are actually present.
- If some connector tool names look non-standard, you may add an optional `connectors` map (capability → tool-name prefix) so `/sync` resolves them fast. Otherwise omit it — `/sync` resolves by capability at runtime.

## 3. Ready the local store
The dashboard reads from `data/`, and the engine **requires `data/` to be its own git repo** (every `/sync` ends with a commit there).
- If `data/` still holds the **demo dataset** (project tag `mobile-app`, person `sam@example.com`), ask whether to clear it. To clear: remove `data/projects/*`, `data/people.json`, `data/channels.json`, `data/runs/*`, reset `data/state.json` to `{ "cursors": {} }` — but **keep** the freshly written `config.json`.
- Ensure `data/` is a git repo: if `git -C data rev-parse` fails, run `git -C data init` and make an initial commit. (Do **not** add a remote — this is local, sensitive data.)

## 4. First sync (offer)
Tell the user they're set up, and offer to run `/sync` now to populate the dashboard with their real meetings/Slack/Jira. If they decline, that's fine — they can run `/sync` anytime.

## 5. Launch the dashboard (the reveal)
Start the dev server (if it isn't already up) and open the browser — so a non-technical user never touches a terminal flag:
```bash
lsof -i :3000 >/dev/null 2>&1 || (npm run dev >/tmp/mc-dev.log 2>&1 &)
sleep 3 && open http://localhost:3000   # macOS; use xdg-open on Linux
```
Then confirm in chat: identity written, store ready, dashboard open at http://localhost:3000, and next step is `/sync`.

## Guardrails
- Confirm identity with the user before writing `config.json`. Never guess an email or ID.
- Connectors are read-only; the only writes are `data/config.json`, clearing the demo store, and `git init` of `data/`.
- If a connector is missing, set it up as "off" and tell the user how to add it later via `/extend` — don't block setup on it.
