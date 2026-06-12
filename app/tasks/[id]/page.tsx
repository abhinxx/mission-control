import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { TaskStatusControl } from "@/components/task-status-control";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPeople, getTask } from "@/lib/store";
import {
  SOURCE_LABELS,
  formatRunId,
  priorityBadgeClass,
  projectColor,
  statusBadgeClass,
  STATUS_LABELS,
  timeAgo,
} from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [task, people] = await Promise.all([getTask(id), getPeople()]);
  if (!task) notFound();

  const nameFor = (email: string) => people.find((p) => p.email === email)?.name ?? email;
  const color = projectColor(task.project);

  return (
    <>
      <PageHeader title={task.title} subtitle={task.detail}>
        <Link href="/tasks" className="text-sm text-primary underline-offset-4 hover:underline">
          ← All tasks
        </Link>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Badge className={cn("font-normal", statusBadgeClass(task.status))}>
                {STATUS_LABELS[task.status]}
              </Badge>
              <TaskStatusControl id={task.id} status={task.status} />
            </CardContent>
          </Card>

          {(task.notes ?? []).length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Updates</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="relative space-y-3 border-l pl-4">
                  {(task.notes ?? []).map((n, i) => (
                    <li key={i} className="relative">
                      <span className="absolute -left-[1.36rem] top-1 size-2 rounded-full bg-primary" />
                      <p className="text-sm whitespace-pre-wrap">{n.text}</p>
                      <p className="text-xs text-muted-foreground">
                        run {formatRunId(n.run)} · {timeAgo(n.at)}
                      </p>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">History</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="relative space-y-3 border-l pl-4">
                {(task.history ?? []).map((h, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[1.36rem] top-1 size-2 rounded-full bg-primary" />
                    <p className="text-sm">{h.change}</p>
                    <p className="text-xs text-muted-foreground">
                      {h.run === "dashboard" ? "in dashboard" : `run ${formatRunId(h.run)}`} ·{" "}
                      {timeAgo(h.at)}
                    </p>
                  </li>
                ))}
                {(task.history ?? []).length === 0 && (
                  <li className="text-sm text-muted-foreground">No history.</li>
                )}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Provenance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Row label="Source">
                <span>{SOURCE_LABELS[task.source.type] ?? task.source.type}</span>
              </Row>
              {task.source.label && (
                <Row label="From">
                  {task.source.ref ? (
                    <a
                      href={task.source.ref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {task.source.label}
                    </a>
                  ) : (
                    <span>{task.source.label}</span>
                  )}
                </Row>
              )}
              <Row label="Project">
                {task.project ? (
                  <Link href={`/projects/${encodeURIComponent(task.project)}`}>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                        color.badge,
                      )}
                    >
                      <span className={cn("size-1.5 rounded-full", color.dot)} />
                      {task.project}
                    </span>
                  </Link>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </Row>
              <Row label="Priority">
                {task.priority ? (
                  <Badge className={cn("font-normal", priorityBadgeClass(task.priority))}>
                    {task.priority}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </Row>
              <Row label="Due">
                <span className={task.due ? "" : "text-muted-foreground"}>{task.due ?? "—"}</span>
              </Row>
              <Row label="First seen">
                <span className="text-muted-foreground">
                  {task.createdRun === "dashboard"
                    ? "added manually"
                    : `run ${formatRunId(task.createdRun ?? "")}`}
                </span>
              </Row>
              {task.evidence?.quote && (
                <blockquote className="border-l-2 pl-3 text-xs italic text-muted-foreground">
                  “{task.evidence.quote}”
                </blockquote>
              )}
            </CardContent>
          </Card>

          {task.people && task.people.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">People</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm">
                  {task.people.map((email) => (
                    <li key={email}>{nameFor(email)}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="eyebrow">{label}</span>
      <div className="text-right">{children}</div>
    </div>
  );
}
