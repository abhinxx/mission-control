import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { Markdown } from "@/components/markdown";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getRun } from "@/lib/store";
import { formatRunId, formatStamp } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRun(id);
  if (!run) notFound();

  return (
    <>
      <PageHeader title={formatStamp(run.startedAt) || formatRunId(run.id)} subtitle="Run summary">
        <Link href="/runs" className="text-sm text-blue-600 underline">
          ← All runs
        </Link>
      </PageHeader>

      {run.sources.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {run.sources.map((s) => (
            <Badge
              key={s.name}
              variant={s.status === "ok" ? "secondary" : "outline"}
              className="font-normal"
            >
              {s.name}
              {typeof s.count === "number" ? ` · ${s.count}` : ""}
              {s.status !== "ok" ? ` (${s.status})` : ""}
            </Badge>
          ))}
        </div>
      )}

      <Card>
        <CardContent className="py-6">
          {run.summary ? (
            <Markdown>{run.summary}</Markdown>
          ) : (
            <p className="text-sm text-muted-foreground">No summary written for this run.</p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
