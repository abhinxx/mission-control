"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

const KEY = "mc-privacy";

// Blurs sensitive content (task titles, people, quotes, summaries) for
// screensharing a real instance. Pure client-side; persisted in localStorage.
// Hover any blurred field to peek. Demo it on the seeded data — never rely on it
// as a hard guarantee for showing genuinely confidential data externally.
export function PrivacyToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(KEY) === "1";
    setOn(saved);
    document.documentElement.classList.toggle("privacy", saved);
  }, []);

  function toggle() {
    const next = !on;
    setOn(next);
    localStorage.setItem(KEY, next ? "1" : "0");
    document.documentElement.classList.toggle("privacy", next);
  }

  return (
    <button
      onClick={toggle}
      aria-pressed={on}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
        on
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {on ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      {on ? "Privacy mode: on" : "Privacy mode"}
    </button>
  );
}
