"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { updateTaskStatus } from "@/app/tasks/actions";
import { Button } from "@/components/ui/button";
import { STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/lib/types";

const ORDER: TaskStatus[] = ["open", "done", "snoozed", "dismissed"];

export function TaskStatusControl({ id, status }: { id: string; status: TaskStatus }) {
  const [isPending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap gap-1.5">
      {ORDER.map((s) => (
        <Button
          key={s}
          size="sm"
          variant={status === s ? "default" : "outline"}
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              await updateTaskStatus(id, s);
              toast.success(`Status → ${STATUS_LABELS[s]}`);
            })
          }
          className={cn("h-8")}
        >
          {STATUS_LABELS[s]}
        </Button>
      ))}
    </div>
  );
}
