// Shared data model for the local store under data/.
// Both the dashboard (read + task mutations) and the /sync engine (writes)
// rely on these shapes.

export type TaskStatus = "open" | "done" | "snoozed" | "dismissed";

// AI-estimated impact, set at extraction time (money/deadline/blocking = high;
// partner-facing or scoped work = medium; cosmetic/deferred = low).
export type TaskPriority = "high" | "medium" | "low";

export type SourceType =
  | "meet"
  | "slack"
  | "jira"
  | "doc"
  | "gmail"
  | "calendar"
  | "manual";

export interface TaskSource {
  type: SourceType;
  ref?: string; // url or stable reference
  label?: string; // human label, e.g. "Coin Troopers 2026-06-01"
}

export interface TaskHistoryEntry {
  run: string;
  change: string; // "created" | "status: open->done" | ...
  at: string; // ISO timestamp
}

// Dated knowledge appended by later runs that matched this task (enrichment).
// `detail` stays the stable core; notes accumulate (engine caps the list).
export interface TaskNote {
  run: string;
  at: string; // ISO timestamp
  text: string;
}

// Verbatim quote from the source that justifies the task's existence.
// Required by the engine to CREATE a task (anti-hallucination gate).
export interface TaskEvidence {
  quote: string;
  ref?: string;
}

export interface Task {
  id: string; // stable dedup key (hash of source.ref + normalized title)
  title: string;
  detail?: string;
  project?: string | null; // project tag
  status: TaskStatus;
  priority?: TaskPriority;
  source: TaskSource;
  evidence?: TaskEvidence;
  people?: string[]; // emails involved
  due?: string | null; // ISO date
  createdRun?: string;
  updatedRun?: string;
  history?: TaskHistoryEntry[];
  notes?: TaskNote[];
}

export interface Person {
  email: string;
  name?: string;
  slackId?: string;
  role?: string;
  projects?: string[]; // project tags
  lastSeen?: string; // ISO timestamp
}

export interface ProjectDoc {
  title: string;
  ref: string;
}

export interface Project {
  tag: string; // short kebab/word tag, e.g. "mobile-app"
  name: string;
  status?: string;
  people?: string[]; // emails
  channels?: string[]; // slack channel ids or names
  docs?: ProjectDoc[];
  jiraKeys?: string[];
  summary?: string; // one-line current state
  lastSeen?: string;
}

export interface Channel {
  id: string; // Slack channel ID — the STABLE key. Never match on name.
  name?: string; // current display name (volatile; channels get renamed)
  aka?: string[]; // previous names seen, for human recognition only
  external?: boolean; // Slack Connect / partner channel
  project?: string | null; // project tag
  lastSeen?: string;
}

export interface RunSourceResult {
  name: string; // "drive" | "slack" | "jira" | ...
  status: "ok" | "failed" | "skipped";
  count?: number;
  note?: string;
}

// Lane B honesty check: channels actually read vs. the channel registry.
export interface RunCoverage {
  channelsRead: number;
  registry: number;
  missing: string[]; // "<id> <name>" of registry channels not read this run
}

export interface RunMeta {
  id: string; // e.g. "2026-06-01-1700"
  startedAt: string;
  finishedAt?: string;
  sources: RunSourceResult[];
  newTasks?: number;
  mergedTasks?: number; // semantic-matched (reworded duplicates)
  refreshedTasks?: number; // exact-id matched (enriched in place)
  rejectedTasks?: number; // quarantined to runs/<id>/rejected.json
  staleOpen?: number; // open tasks untouched 4+ days at run end
  coverage?: RunCoverage | null;
  meetingsProcessed?: number;
}

export interface Config {
  identity: {
    email: string;
    name?: string;
    slackId?: string;
    atlassianAccountId?: string;
  };
  slack: {
    channels: string[]; // channel names/ids to scan; empty = mentions + DMs only
    includeMentions: boolean;
    includeDMs: boolean;
  };
  jira: {
    jql: string; // primary: issues assigned to / reported by me
    // discovery for issues where I'm @mentioned in a COMMENT (assignee may be null).
    // Fuzzy text match → engine verifies a real mention node with my accountId.
    mentionJql?: string;
  };
  drive: {
    // Gemini meeting-note docs are titled "<meeting> - <date> CEST - Notes by Gemini",
    // so we match the title substring rather than a prefix.
    meetNotesTitleContains: string; // e.g. "Notes by Gemini"
    includeRecentSharedDocs: boolean;
  };
  google: {
    gmailConnected: boolean;
    calendarConnected: boolean;
  };
  lookbackDays: number; // default window for the first run / when no cursor
  timezone: string; // IANA tz for display + runId stamping, e.g. "Europe/Paris"
}

export interface State {
  lastRun?: string; // run id
  cursors: Record<string, string>; // source -> ISO timestamp last fetched
}
