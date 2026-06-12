import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getProjects, getTasks } from "@/lib/store";
import { projectColor } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const [projects, tasks] = await Promise.all([getProjects(), getTasks()]);

  const openByProject = new Map<string, number>();
  for (const t of tasks) {
    if (t.status === "open" && t.project) {
      openByProject.set(t.project, (openByProject.get(t.project) ?? 0) + 1);
    }
  }

  const sorted = [...projects].sort((a, b) => (a.name || a.tag).localeCompare(b.name || b.tag));

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle={
          projects.length === 0
            ? "No projects yet — run /sync to build your directory."
            : `${projects.length} project${projects.length === 1 ? "" : "s"}`
        }
      />
      {projects.length === 0 ? (
        <p className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          Projects appear here as the engine clusters your meetings, channels, and issues.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {sorted.map((p) => {
            const color = projectColor(p.tag);
            return (
            <Link key={p.tag} href={`/projects/${encodeURIComponent(p.tag)}`}>
              <Card className="h-full transition-colors hover:border-primary/40">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between gap-2 text-base">
                    <span className="flex items-center gap-2">
                      <span className={cn("size-2.5 rounded-full", color.dot)} />
                      {p.name || p.tag}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                        color.badge,
                      )}
                    >
                      {p.tag}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {p.summary && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">{p.summary}</p>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{openByProject.get(p.tag) ?? 0} open tasks</span>
                    <span>{p.people?.length ?? 0} people</span>
                    <span>{p.channels?.length ?? 0} channels</span>
                    <span>{p.jiraKeys?.length ?? 0} Jira</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
