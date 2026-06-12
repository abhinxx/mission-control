"use client";

import { useState } from "react";
import { Copy, Check, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// The dashboard is yours to extend by *talking to Claude Code* — these are
// ready-made prompts. A browser tab can't inject text into a Claude Code
// session (that's a security boundary), so: copy a prompt, paste it into
// Claude Code, and let it make the change.
const PROMPTS: { title: string; blurb: string; prompt: string }[] = [
  {
    title: "Add a new connector / source",
    blurb:
      "Pull tasks from a tool the template doesn't cover yet — Notion, Linear, Outlook, GitHub Issues, anything you have an MCP connector for.",
    prompt:
      "I want /sync to also pull from <NOTION / LINEAR / OUTLOOK / …>. Read .claude/commands/sync.md and lib/types.ts first. Then: reference the connector by capability (not a hard-coded tool name), add a step to the pipeline that extracts my tasks from it, include it in the payload's `sources` array, and add a toggle in data/config.json if it needs one. Keep it read-only and respect the evidence-gate rules.",
  },
  {
    title: "Add a new view to the dashboard",
    blurb:
      "A new page — a weekly digest, a per-person view, a calendar, whatever helps you think.",
    prompt:
      "Add a new page to the dashboard at /<NAME> that shows <WHAT IT SHOWS>. Follow the existing Next.js App Router patterns in app/, read data through lib/store.ts (don't read files directly in the page), match the current theme, and add it to the nav in components/nav.tsx.",
  },
  {
    title: "Tune what counts as a task",
    blurb:
      "Teach the engine your judgment — what to surface, what to ignore, how to prioritize.",
    prompt:
      "I want task extraction to behave differently: <DESCRIBE THE CHANGE>. Update the extraction guidance in .claude/commands/sync.md to reflect this. Leave the engine's evidence gate and merge logic in scripts/engine.mjs untouched.",
  },
  {
    title: "Track a new field on tasks",
    blurb:
      "Add something every task should carry — an effort estimate, a tag, a customer name.",
    prompt:
      "I want each task to also track <FIELD>. Update the Task type in lib/types.ts, surface it in the dashboard (components/tasks-board.tsx and app/tasks/[id]/page.tsx), and have /sync populate it from the payload it builds.",
  },
  {
    title: "Run it on a schedule",
    blurb:
      "Keep the dashboard fresh without remembering to sync.",
    prompt:
      "Set up a scheduled task that runs /sync for me every weekday morning at 9am, and tell me how to change or stop it later.",
  },
];

export default function ExtendPage() {
  const [copied, setCopied] = useState<number | null>(null);

  async function copy(i: number) {
    await navigator.clipboard.writeText(PROMPTS[i].prompt);
    setCopied(i);
    toast.success("Prompt copied — paste it into Claude Code");
    setTimeout(() => setCopied((c) => (c === i ? null : c)), 1500);
  }

  return (
    <>
      <PageHeader
        title="Extend"
        subtitle="This is your command center. Make it yours by talking to Claude."
      />

      <Card className="mb-6 border-primary/30 bg-accent/40">
        <CardContent className="flex gap-3 py-4 text-sm">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-muted-foreground">
            Everything here — the connectors, the pages, what counts as a task — is just
            files Claude Code can edit. Pick a starting point below, hit{" "}
            <strong className="font-medium text-foreground">Copy</strong>, fill in the{" "}
            <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">
              &lt;…&gt;
            </code>{" "}
            blanks, and paste it into Claude Code. It reads the codebase and makes the change.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {PROMPTS.map((p, i) => (
          <Card key={p.title} className="flex h-full flex-col">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{p.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3">
              <p className="text-xs leading-relaxed text-muted-foreground">{p.blurb}</p>
              <div className="mt-auto rounded-lg border bg-muted/40 p-3">
                <p className="line-clamp-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
                  {p.prompt}
                </p>
                <button
                  onClick={() => copy(i)}
                  className={cn(
                    "mt-2 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    copied === i
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-primary text-primary-foreground hover:opacity-90",
                  )}
                >
                  {copied === i ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied === i ? "Copied" : "Copy prompt"}
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
