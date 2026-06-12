"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateTaskStatus } from "@/app/tasks/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SOURCE_LABELS, STATUS_LABELS, priorityBadgeClass, projectColor, statusBadgeClass, taskAddedAt } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "@/lib/types";

const STATUS_FILTERS: (TaskStatus | "all" | "active")[] = [
  "active",
  "open",
  "done",
  "snoozed",
  "dismissed",
  "all",
];

const ADDED_FILTERS = [
  { key: "all", label: "Any time", days: Infinity },
  { key: "today", label: "Today", days: 1 },
  { key: "3d", label: "3 days", days: 3 },
  { key: "7d", label: "7 days", days: 7 },
] as const;

export function TasksBoard({ tasks }: { tasks: Task[] }) {
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("active");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [addedFilter, setAddedFilter] = useState<(typeof ADDED_FILTERS)[number]["key"]>("all");
  const [isPending, startTransition] = useTransition();

  const projects = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) if (t.project) set.add(t.project);
    return [...set].sort();
  }, [tasks]);

  const filtered = useMemo(() => {
    const days = ADDED_FILTERS.find((f) => f.key === addedFilter)?.days ?? Infinity;
    const cutoff = Date.now() - days * 864e5;
    return tasks.filter((t) => {
      const statusOk =
        statusFilter === "all"
          ? true
          : statusFilter === "active"
            ? t.status === "open" || t.status === "snoozed"
            : t.status === statusFilter;
      const projOk = projectFilter === "all" ? true : (t.project ?? "—") === projectFilter;
      const added = taskAddedAt(t);
      const addedOk = days === Infinity || (added !== null && added.getTime() >= cutoff);
      return statusOk && projOk && addedOk;
    });
  }, [tasks, statusFilter, projectFilter, addedFilter]);

  function change(task: Task, status: TaskStatus) {
    startTransition(async () => {
      await updateTaskStatus(task.id, status);
      toast.success(`"${truncate(task.title)}" → ${STATUS_LABELS[status]}`);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                statusFilter === s
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s}
            </button>
          ))}
        </div>
        {projects.length > 0 && (
          <Select value={projectFilter} onValueChange={(v) => setProjectFilter(v ?? "all")}>
            <SelectTrigger className="h-8 w-[180px]">
              <SelectValue placeholder="All projects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All projects</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select value={addedFilter} onValueChange={(v) => setAddedFilter((v as typeof addedFilter) ?? "all")}>
          <SelectTrigger className="h-8 w-[130px]">
            <SelectValue placeholder="Added" />
          </SelectTrigger>
          <SelectContent>
            {ADDED_FILTERS.map((f) => (
              <SelectItem key={f.key} value={f.key}>
                {f.key === "all" ? "Added: any time" : `Added: ${f.label}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto text-xs text-muted-foreground">
          {filtered.length} task{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          No tasks match this filter.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card shadow-sm">
          {filtered.map((task) => {
            const checked = task.status === "done";
            const color = projectColor(task.project);
            return (
              <li
                key={task.id}
                className={cn(
                  "group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40",
                  isPending && "opacity-70",
                )}
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(v) => change(task, v ? "done" : "open")}
                  className="mt-1"
                  aria-label="Toggle done"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/tasks/${task.id}`}
                    className={cn(
                      "sensitive text-sm font-medium decoration-muted-foreground/40 underline-offset-4 hover:underline",
                      checked && "text-muted-foreground line-through",
                    )}
                  >
                    {task.title}
                  </Link>
                  {task.detail && (
                    <p className="sensitive mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                      {task.detail}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {task.priority && (
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                          priorityBadgeClass(task.priority),
                        )}
                      >
                        {task.priority}
                      </span>
                    )}
                    {task.project && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                          color.badge,
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full", color.dot)} />
                        {task.project}
                      </span>
                    )}
                    <span className="text-[11px] text-muted-foreground">
                      {SOURCE_LABELS[task.source.type] ?? task.source.type}
                    </span>
                    {task.due && (
                      <span className="text-[11px] text-muted-foreground">· due {task.due}</span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge className={cn("hidden font-normal sm:inline-flex", statusBadgeClass(task.status))}>
                    {STATUS_LABELS[task.status]}
                  </Badge>
                  <Select
                    value={task.status}
                    onValueChange={(v) => v && change(task, v as TaskStatus)}
                  >
                    <SelectTrigger className="h-8 w-[118px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function truncate(s: string, n = 40) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}
