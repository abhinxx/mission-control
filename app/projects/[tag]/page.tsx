import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { Markdown } from "@/components/markdown";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getChannels,
  getPeople,
  getProjectContext,
  getProjects,
  getTasks,
} from "@/lib/store";
import { SOURCE_LABELS } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag: rawTag } = await params;
  const tag = decodeURIComponent(rawTag);

  const [projects, people, channels, tasks, context] = await Promise.all([
    getProjects(),
    getPeople(),
    getChannels(),
    getTasks(),
    getProjectContext(tag),
  ]);

  const project = projects.find((p) => p.tag === tag);
  if (!project) notFound();

  const projectPeople = people.filter(
    (pe) => pe.projects?.includes(tag) || project.people?.includes(pe.email),
  );
  const projectChannels = channels.filter(
    (c) => c.project === tag || project.channels?.includes(c.id),
  );
  const projectTasks = tasks.filter((t) => t.project === tag);
  const openTasks = projectTasks.filter((t) => t.status === "open");

  return (
    <>
      <PageHeader title={project.name || tag} subtitle={project.summary}>
        <Link href="/projects" className="text-sm text-blue-600 underline">
          ← All projects
        </Link>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Context</CardTitle>
            </CardHeader>
            <CardContent>
              {context ? (
                <Markdown>{context}</Markdown>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No rolling context yet for this project.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                Open tasks <span className="text-muted-foreground">({openTasks.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {openTasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No open tasks.</p>
              ) : (
                <ul className="space-y-1.5">
                  {openTasks.map((t) => (
                    <li key={t.id} className="flex items-start gap-2 text-sm">
                      <span className="mt-1 size-1.5 shrink-0 rounded-full bg-blue-500" />
                      <span className="flex-1">{t.title}</span>
                      <Badge variant="outline" className="shrink-0 font-normal">
                        {SOURCE_LABELS[t.source.type] ?? t.source.type}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                People <span className="text-muted-foreground">({projectPeople.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {projectPeople.length === 0 ? (
                <p className="text-sm text-muted-foreground">No people linked yet.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {projectPeople.map((pe) => (
                    <li key={pe.email} className="flex items-center justify-between gap-2">
                      <span>{pe.name || pe.email}</span>
                      {pe.role && (
                        <span className="text-xs text-muted-foreground">{pe.role}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {projectChannels.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Channels</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {projectChannels.map((c) => (
                    <Badge key={c.id} variant="secondary" className="font-normal">
                      #{c.name || c.id}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {project.docs && project.docs.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Docs</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm">
                  {project.docs.map((d) => (
                    <li key={d.ref}>
                      <a
                        href={d.ref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 underline"
                      >
                        {d.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {project.jiraKeys && project.jiraKeys.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Jira</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {project.jiraKeys.map((k) => (
                    <Badge key={k} variant="outline" className="font-mono font-normal">
                      {k}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
