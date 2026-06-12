import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type {
  Channel,
  Config,
  Person,
  Project,
  RunMeta,
  State,
  Task,
  TaskStatus,
} from "./types";

// ---------------------------------------------------------------------------
// Per-project storage layout (under data/):
//   config.json, state.json, people.json, channels.json   ← global
//   projects/<tag>/project.json   ← project meta
//   projects/<tag>/tasks.json     ← THIS project's tasks
//   projects/<tag>/context.md     ← rolling context
//   projects/_unassigned/tasks.json
//   runs/<id>/{summary.md,run.json,raw/}
// ---------------------------------------------------------------------------

export const DATA_DIR = path.join(process.cwd(), "data");
export const PROJECTS_DIR = path.join(DATA_DIR, "projects");
export const UNASSIGNED = "_unassigned";

function abs(...parts: string[]) {
  return path.join(DATA_DIR, ...parts);
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

async function listProjectDirs(): Promise<string[]> {
  try {
    const entries = await fs.readdir(PROJECTS_DIR, { withFileTypes: true });
    return entries.filter((e) => e.isDirectory()).map((e) => e.name);
  } catch {
    return [];
  }
}

// --- global config / state / directory ---

const DEFAULT_CONFIG: Config = {
  identity: { email: "" },
  slack: { channels: [], includeMentions: true, includeDMs: true },
  jira: {
    jql: "assignee = currentUser() OR reporter = currentUser() ORDER BY updated DESC",
    mentionJql: "", // /setup fills this with: comment ~ "<your name>" ORDER BY updated DESC
  },
  drive: { meetNotesTitleContains: "Notes by Gemini", includeRecentSharedDocs: true },
  google: { gmailConnected: false, calendarConnected: false },
  lookbackDays: 7,
  timezone: "UTC", // /setup sets your real IANA timezone (e.g. "Europe/Paris")
};

export async function getConfig(): Promise<Config> {
  return readJson<Config>(abs("config.json"), DEFAULT_CONFIG);
}

export async function getState(): Promise<State> {
  return readJson<State>(abs("state.json"), { cursors: {} });
}

export async function getPeople(): Promise<Person[]> {
  return readJson<Person[]>(abs("people.json"), []);
}

export async function getChannels(): Promise<Channel[]> {
  return readJson<Channel[]>(abs("channels.json"), []);
}

// --- projects ---

export async function getProjectTags(): Promise<string[]> {
  const dirs = await listProjectDirs();
  return dirs.filter((d) => d !== UNASSIGNED).sort();
}

export async function getProject(tag: string): Promise<Project | null> {
  return readJson<Project | null>(abs("projects", tag, "project.json"), null);
}

export async function getProjects(): Promise<Project[]> {
  const tags = await getProjectTags();
  const out: Project[] = [];
  for (const tag of tags) {
    const meta = await getProject(tag);
    if (meta) out.push(meta);
  }
  return out;
}

export async function getProjectContext(tag: string): Promise<string | null> {
  try {
    return await fs.readFile(abs("projects", tag, "context.md"), "utf8");
  } catch {
    return null;
  }
}

export async function listContextFiles(): Promise<{ tag: string; content: string }[]> {
  const tags = await getProjectTags();
  const out: { tag: string; content: string }[] = [];
  for (const tag of tags) {
    const content = await getProjectContext(tag);
    if (content) out.push({ tag, content });
  }
  return out;
}

// --- tasks (aggregated across per-project files) ---

function tasksFile(tag: string | null | undefined) {
  return abs("projects", tag || UNASSIGNED, "tasks.json");
}

export async function getProjectTasks(tag: string): Promise<Task[]> {
  const tasks = await readJson<Task[]>(tasksFile(tag), []);
  return tasks.map((t) => ({ ...t, project: tag === UNASSIGNED ? null : tag }));
}

export async function getTasks(): Promise<Task[]> {
  const dirs = await listProjectDirs();
  const all: Task[] = [];
  for (const tag of dirs) {
    const tasks = await readJson<Task[]>(tasksFile(tag), []);
    for (const t of tasks) all.push({ ...t, project: tag === UNASSIGNED ? null : tag });
  }
  return all;
}

export async function getTask(id: string): Promise<Task | null> {
  const all = await getTasks();
  return all.find((t) => t.id === id) ?? null;
}

export async function setTaskStatus(id: string, status: TaskStatus): Promise<void> {
  const dirs = await listProjectDirs();
  for (const tag of dirs) {
    const file = tasksFile(tag);
    const tasks = await readJson<Task[]>(file, []);
    const idx = tasks.findIndex((t) => t.id === id);
    if (idx === -1) continue;
    const prev = tasks[idx].status;
    if (prev === status) return;
    tasks[idx] = {
      ...tasks[idx],
      status,
      history: [
        ...(tasks[idx].history ?? []),
        { run: "dashboard", change: `status: ${prev}->${status}`, at: new Date().toISOString() },
      ],
    };
    await writeJson(file, tasks);
    return;
  }
}

export interface NewTaskInput {
  title: string;
  detail?: string;
  project?: string | null;
  due?: string | null;
}

export async function createTask(input: NewTaskInput): Promise<Task> {
  const tag = input.project || null;
  const file = tasksFile(tag);
  const tasks = await readJson<Task[]>(file, []);
  const now = new Date().toISOString();
  const id = createHash("sha1")
    .update(`manual:${randomUUID()}:${input.title}`)
    .digest("hex")
    .slice(0, 10);
  const task: Task = {
    id,
    title: input.title.trim(),
    detail: input.detail?.trim() || undefined,
    project: tag,
    status: "open",
    source: { type: "manual", label: "Added manually" },
    people: [],
    due: input.due || null,
    createdRun: "dashboard",
    updatedRun: "dashboard",
    history: [{ run: "dashboard", change: "created (manual)", at: now }],
  };
  await writeJson(file, [task, ...tasks]);
  return task;
}

// --- runs (global) ---

export interface RunWithSummary extends RunMeta {
  summary: string | null;
}

export async function getRuns(): Promise<RunWithSummary[]> {
  let dirs: string[];
  try {
    dirs = await fs.readdir(abs("runs"));
  } catch {
    return [];
  }
  const runs: RunWithSummary[] = [];
  for (const id of dirs.sort().reverse()) {
    const meta = await readJson<RunMeta | null>(abs("runs", id, "run.json"), null);
    let summary: string | null = null;
    try {
      summary = await fs.readFile(abs("runs", id, "summary.md"), "utf8");
    } catch {
      // none
    }
    if (meta) runs.push({ ...meta, summary });
    else if (summary) runs.push({ id, startedAt: id, sources: [], summary });
  }
  return runs;
}

export async function getRun(id: string): Promise<RunWithSummary | null> {
  const all = await getRuns();
  return all.find((r) => r.id === id) ?? null;
}
