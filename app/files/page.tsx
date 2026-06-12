import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Markdown } from "@/components/markdown";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { listContextFiles, getRuns } from "@/lib/store";
import { formatRunId, projectColor } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FilesPage() {
  const [contexts, runs] = await Promise.all([listContextFiles(), getRuns()]);

  return (
    <>
      <PageHeader
        title="Files"
        subtitle="The Markdown the engine writes — run summaries and rolling project context."
      />

      <div className="space-y-8">
        <section className="space-y-3">
          <h2 className="eyebrow">Run summaries</h2>
          {runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No runs yet.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {runs.map((r) => (
                <Link key={r.id} href={`/runs/${r.id}`}>
                  <Card className="transition-colors hover:border-primary/40">
                    <CardContent className="flex items-center justify-between gap-2 py-3">
                      <span className="font-mono text-xs">runs/{r.id}/summary.md</span>
                      <span className="text-xs text-muted-foreground">{formatRunId(r.id)}</span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="eyebrow">Project context</h2>
          {contexts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No context files yet.</p>
          ) : (
            <div className="space-y-3">
              {contexts.map(({ tag, content }) => {
                const color = projectColor(tag);
                return (
                  <Card key={tag}>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center justify-between gap-2 text-sm">
                        <Link href={`/projects/${encodeURIComponent(tag)}`}>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                              color.badge,
                            )}
                          >
                            <span className={cn("size-1.5 rounded-full", color.dot)} />
                            {tag}
                          </span>
                        </Link>
                        <span className="font-mono text-[11px] font-normal text-muted-foreground">
                          context/{tag}.md
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <details>
                        <summary className="cursor-pointer text-xs text-primary">
                          Show / hide
                        </summary>
                        <div className="mt-3">
                          <Markdown>{content}</Markdown>
                        </div>
                      </details>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <p className="text-xs text-muted-foreground">
          <Badge variant="outline" className="mr-2 font-mono font-normal">
            ./data
          </Badge>
          All files live locally and are git-ignored. Raw fetch payloads are under{" "}
          <code className="font-mono">data/runs/&lt;id&gt;/raw/</code>.
        </p>
      </div>
    </>
  );
}
