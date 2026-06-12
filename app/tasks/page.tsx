import { PageHeader } from "@/components/page-header";
import { TasksBoard } from "@/components/tasks-board";
import { NewTask } from "@/components/new-task";
import { getProjectTags, getTasks } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const [tasks, projectTags] = await Promise.all([getTasks(), getProjectTags()]);
  const open = tasks.filter((t) => t.status === "open").length;

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle={
          tasks.length === 0
            ? "No tasks yet — run /sync in Claude Code, or add one."
            : `${open} open · ${tasks.length} total`
        }
      >
        <NewTask projectTags={projectTags} />
      </PageHeader>
      <TasksBoard tasks={tasks} />
    </>
  );
}
