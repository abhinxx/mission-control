import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getRuns } from "@/lib/store";
import { formatRunId, formatStamp } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function RunsPage() {
  const runs = await getRuns();

  return (
    <>
      <PageHeader
        title="Runs"
        subtitle={
          runs.length === 0 ? "No runs yet." : `${runs.length} run${runs.length === 1 ? "" : "s"}`
        }
      />
      {runs.length === 0 ? (
        <p className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          Each <code className="font-mono">/sync</code> writes a run summary here.
        </p>
      ) : (
        <div className="space-y-2">
          {runs.map((r) => (
            <Link key={r.id} href={`/runs/${r.id}`}>
              <Card className="transition-colors hover:border-foreground/30">
                <CardContent className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <span className="text-sm font-medium">
                    {formatStamp(r.startedAt) || formatRunId(r.id)}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {r.sources.map((s) => (
                      <Badge
                        key={s.name}
                        variant={s.status === "ok" ? "secondary" : "outline"}
                        className="font-normal"
                      >
                        {s.name}
                        {typeof s.count === "number" ? ` ${s.count}` : ""}
                        {s.status !== "ok" ? ` (${s.status})` : ""}
                      </Badge>
                    ))}
                  </div>
                  {typeof r.newTasks === "number" && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      {r.newTasks} new task{r.newTasks === 1 ? "" : "s"}
                    </span>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
