"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { addTask } from "@/app/tasks/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function NewTask({ projectTags }: { projectTags: string[] }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [project, setProject] = useState<string>("none");
  const [due, setDue] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function reset() {
    setTitle("");
    setDetail("");
    setProject("none");
    setDue("");
  }

  function submit() {
    if (!title.trim()) {
      toast.error("Give the task a title");
      return;
    }
    startTransition(async () => {
      const res = await addTask({
        title,
        detail,
        project: project === "none" ? null : project,
        due: due || null,
      });
      if (res.ok) {
        toast.success("Task added");
        reset();
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Could not add task");
      }
    });
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} className="h-8">
        + New task
      </Button>
    );
  }

  return (
    <div className="w-full rounded-xl border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold">New task</p>
        <button
          onClick={() => setOpen(false)}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          Cancel
        </button>
      </div>
      <div className="grid gap-2.5">
        <Input
          autoFocus
          placeholder="What needs doing?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          }}
        />
        <Input
          placeholder="Detail (optional)"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Select value={project} onValueChange={(v) => setProject(v ?? "none")}>
            <SelectTrigger className="h-9 w-[200px]">
              <SelectValue placeholder="Project" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No project</SelectItem>
              {projectTags.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className="h-9 w-[170px]"
            aria-label="Due date"
          />
          <div className="ml-auto flex gap-2">
            <Button variant="outline" className="h-9" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button className="h-9" onClick={submit} disabled={isPending}>
              {isPending ? "Adding…" : "Add task"}
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Tip: ⌘/Ctrl + Enter to add.</p>
      </div>
    </div>
  );
}
