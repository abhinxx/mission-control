import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getConfig, getRuns, getState } from "@/lib/store";
import { formatStamp } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [config, state, runs] = await Promise.all([getConfig(), getState(), getRuns()]);
  const lastRun = runs[0] ?? null;

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="How /sync behaves. Edit data/config.json to change these, then re-run /sync."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Scan window</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Field label="First-run lookback">
              <span className="font-medium">{config.lookbackDays} days</span>
            </Field>
            <p className="text-xs leading-relaxed text-muted-foreground">
              The first run (or any source with no cursor) scans the last{" "}
              <strong>{config.lookbackDays} days</strong>. After that each <code>/sync</code> is{" "}
              <strong>incremental</strong> — it only fetches activity newer than the per-source
              cursor below. It does <em>not</em> re-scan everything and is not unbounded.
            </p>
            <Field label="Last run">
              <span className="text-xs">
                {lastRun ? formatStamp(lastRun.startedAt) : "never"}
              </span>
            </Field>
            <div className="space-y-1">
              <span className="eyebrow">Cursors (fetched up to)</span>
              {Object.keys(state.cursors).length === 0 ? (
                <p className="text-xs text-muted-foreground">none yet</p>
              ) : (
                Object.entries(state.cursors).map(([k, v]) => (
                  <div key={k} className="flex justify-between text-xs">
                    <span className="capitalize text-muted-foreground">{k}</span>
                    <span>{formatStamp(v)}</span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Connectors</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Connector name="Google Drive" on note="Meet notes + shared docs" />
            <Connector name="Slack" on note="mentions, DMs, channels" />
            <Connector name="Jira" on note="read-only context" />
            <Connector name="Gmail" on={config.google.gmailConnected} note="not connected yet" />
            <Connector
              name="Calendar"
              on={config.google.calendarConnected}
              note="not connected yet"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Slack scope</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Field label="Mentions">
              <Bool v={config.slack.includeMentions} />
            </Field>
            <Field label="DMs">
              <Bool v={config.slack.includeDMs} />
            </Field>
            <div className="space-y-1">
              <span className="eyebrow">Channels</span>
              {config.slack.channels.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  none configured — mentions + DMs only. Add channels in config to widen coverage.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {config.slack.channels.map((c) => (
                    <Badge key={c} variant="secondary" className="font-normal">
                      #{c}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Sources</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Field label="Identity">
              <span className="text-xs">{config.identity.email}</span>
            </Field>
            <div>
              <span className="eyebrow">Jira JQL (assigned/reported)</span>
              <pre className="mt-1 overflow-x-auto rounded-md bg-muted p-2 font-mono text-[11px]">
                {config.jira.jql}
              </pre>
            </div>
            {config.jira.mentionJql && (
              <div>
                <span className="eyebrow">Jira comment-mentions</span>
                <pre className="mt-1 overflow-x-auto rounded-md bg-muted p-2 font-mono text-[11px]">
                  {config.jira.mentionJql}
                </pre>
              </div>
            )}
            <Field label="Drive Meet-notes match">
              <code className="font-mono text-xs">
                title ~ &quot;{config.drive.meetNotesTitleContains}&quot;
              </code>
            </Field>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="eyebrow">{label}</span>
      <div className="text-right">{children}</div>
    </div>
  );
}

function Bool({ v }: { v: boolean }) {
  return (
    <span className={cn("text-xs font-medium", v ? "text-emerald-600" : "text-muted-foreground")}>
      {v ? "on" : "off"}
    </span>
  );
}

function Connector({ name, on, note }: { name: string; on?: boolean; note?: string }) {
  const active = on ?? true;
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className={cn("size-2 rounded-full", active ? "bg-emerald-500" : "bg-zinc-300")} />
        <span className="font-medium">{name}</span>
      </div>
      <span className="text-xs text-muted-foreground">{active ? note : note}</span>
    </div>
  );
}
