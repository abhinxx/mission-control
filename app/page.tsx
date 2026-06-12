import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Markdown } from "@/components/markdown";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPeople, getProjects, getRuns, getTasks } from "@/lib/store";
import { PRIORITY_RANK, SOURCE_LABELS, formatRunId, formatStamp, priorityBadgeClass, projectColor, taskAddedAt, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Task } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [tasks, projects, people, runs] = await Promise.all([
    getTasks(),
    getProjects(),
    getPeople(),
    getRuns(),
  ]);

  const openTasks = tasks.filter((t) => t.status === "open");
  const lastRun = runs[0] ?? null;

  const byProject = new Map<string, typeof openTasks>();
  for (const t of openTasks) {
    const key = t.project ?? "Unassigned";
    if (!byProject.has(key)) byProject.set(key, []);
    byProject.get(key)!.push(t);
  }
  const groups = [...byProject.entries()].sort((a, b) => b[1].length - a[1].length);

  // Recommended: overdue first, then due-soonest, then priority, then newest.
  const today = new Date().toISOString().slice(0, 10);
  const recommended = [...openTasks]
    .sort((a, b) => {
      const ovA = a.due && a.due < today ? 0 : 1;
      const ovB = b.due && b.due < today ? 0 : 1;
      if (ovA !== ovB) return ovA - ovB;
      const pA = PRIORITY_RANK[a.priority ?? "low"] ?? 3;
      const pB = PRIORITY_RANK[b.priority ?? "low"] ?? 3;
      if (pA !== pB) return pA - pB;
      if (a.due !== b.due) return (a.due ?? "9999") < (b.due ?? "9999") ? -1 : 1;
      return (taskAddedAt(b)?.getTime() ?? 0) - (taskAddedAt(a)?.getTime() ?? 0);
    })
    .slice(0, 5);

  const neverSynced = runs.length === 0;

  return (
    <>
      <PageHeader
        title="Home"
        subtitle={neverSynced ? "Not synced yet" : `Last sync ${timeAgo(lastRun?.startedAt)}`}
      />

      {neverSynced ? (
        <EmptyState />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Open tasks" value={openTasks.length} />
            <Stat label="Projects" value={projects.length} />
            <Stat label="People" value={people.length} />
            <Stat label="Runs" value={runs.length} />
          </div>

          {recommended.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Recommended now</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-1.5">
                  {recommended.map((t) => (
                    <RecommendedRow key={t.id} task={t} today={today} />
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-5">
            <div className="space-y-4 lg:col-span-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-muted-foreground">
                  Open tasks by project
                </h2>
                <Link href="/tasks" className="text-xs text-primary underline">
                  Manage tasks →
                </Link>
              </div>
              {groups.length === 0 ? (
                <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                  No open tasks. 🎉
                </p>
              ) : (
                groups.map(([project, items]) => {
                  const color = projectColor(project === "Unassigned" ? null : project);
                  return (
                    <Card key={project}>
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2 text-sm">
                          {project === "Unassigned" ? (
                            <span className="text-muted-foreground">Unassigned</span>
                          ) : (
                            <Link href={`/projects/${encodeURIComponent(project)}`}>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
                                  color.badge,
                                )}
                              >
                                <span className={cn("size-1.5 rounded-full", color.dot)} />
                                {project}
                              </span>
                            </Link>
                          )}
                          <span className="text-xs font-normal text-muted-foreground">
                            {items.length}
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <ul className="space-y-1.5">
                          {items.slice(0, 6).map((t) => (
                            <li key={t.id} className="flex items-start gap-2 text-sm">
                              <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", color.dot)} />
                              <Link
                                href={`/tasks/${t.id}`}
                                className="sensitive flex-1 underline-offset-4 hover:underline"
                              >
                                {t.title}
                              </Link>
                              <span className="shrink-0 text-[11px] text-muted-foreground">
                                {SOURCE_LABELS[t.source.type] ?? t.source.type}
                              </span>
                            </li>
                          ))}
                          {items.length > 6 && (
                            <li className="text-xs text-muted-foreground">
                              +{items.length - 6} more
                            </li>
                          )}
                        </ul>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>

            <div className="lg:col-span-2">
              <div className="lg:sticky lg:top-6">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-muted-foreground">
                    Latest run
                  </h2>
                  {lastRun && (
                    <Link href={`/runs/${lastRun.id}`} className="text-xs text-primary underline">
                      Full summary →
                    </Link>
                  )}
                </div>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">
                      {lastRun ? formatStamp(lastRun.startedAt) || formatRunId(lastRun.id) : "—"}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="sensitive max-h-[calc(100vh-11rem)] overflow-y-auto">
                    {lastRun?.summary ? (
                      <Markdown>{lastRun.summary}</Markdown>
                    ) : (
                      <p className="text-sm text-muted-foreground">No summary written.</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function RecommendedRow({ task, today }: { task: Task; today: string }) {
  const color = projectColor(task.project);
  const overdue = task.due ? task.due < today : false;
  return (
    <li className="flex items-start gap-2 text-sm">
      {task.priority && (
        <span
          className={cn(
            "mt-0.5 inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
            priorityBadgeClass(task.priority),
          )}
        >
          {task.priority}
        </span>
      )}
      <Link href={`/tasks/${task.id}`} className="sensitive flex-1 underline-offset-4 hover:underline">
        {task.title}
      </Link>
      <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
        {task.due && (
          <span className={cn(overdue && "font-medium text-red-600")}>
            {overdue ? "overdue" : `due ${task.due.slice(5)}`}
          </span>
        )}
        {task.project && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ring-1 ring-inset",
              color.badge,
            )}
          >
            <span className={cn("size-1.5 rounded-full", color.dot)} />
            {task.project}
          </span>
        )}
      </span>
    </li>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="py-4">
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <Card>
      <CardContent className="space-y-3 py-10 text-center">
        <p className="text-lg font-medium">Nothing here yet</p>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">
          Run{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
            /sync
          </code>{" "}
          in Claude Code. It will pull your meetings, Slack, and Jira, extract your tasks,
          build your people/project directory, and write a summary here.
        </p>
      </CardContent>
    </Card>
  );
}
