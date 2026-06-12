import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getPeople } from "@/lib/store";
import { initials, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const people = await getPeople();
  const sorted = [...people].sort((a, b) =>
    (a.name || a.email).localeCompare(b.name || b.email),
  );

  return (
    <>
      <PageHeader
        title="People"
        subtitle={
          people.length === 0
            ? "No people yet — run /sync to build your directory."
            : `${people.length} ${people.length === 1 ? "person" : "people"}`
        }
      />
      {people.length === 0 ? (
        <p className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          People appear here, seeded from meeting invitees, Slack, and Jira.
        </p>
      ) : (
        <Card>
          <CardContent className="divide-y p-0">
            {sorted.map((p) => (
              <div key={p.email} className="flex items-center gap-3 px-4 py-3">
                <Avatar className="size-9">
                  <AvatarFallback className="text-xs">
                    {initials(p.name, p.email)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="sensitive truncate text-sm font-medium">{p.name || p.email}</p>
                  <p className="sensitive truncate text-xs text-muted-foreground">{p.email}</p>
                </div>
                <div className="hidden flex-1 flex-wrap justify-center gap-1 sm:flex">
                  {(p.projects ?? []).map((tag) => (
                    <Link key={tag} href={`/projects/${encodeURIComponent(tag)}`}>
                      <Badge variant="secondary" className="font-normal">
                        {tag}
                      </Badge>
                    </Link>
                  ))}
                </div>
                <div className="hidden w-40 shrink-0 text-right sm:block">
                  {p.role && <p className="truncate text-xs text-muted-foreground">{p.role}</p>}
                  {p.lastSeen && (
                    <p className="text-[11px] text-muted-foreground/70">
                      seen {timeAgo(p.lastSeen)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}
