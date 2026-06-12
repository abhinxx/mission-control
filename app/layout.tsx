import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/nav";
import { PrivacyToggle } from "@/components/privacy-toggle";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mission Control",
  description: "Your personal command center, run by Claude.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-muted/30">
        <div className="flex min-h-screen">
          <aside className="hidden w-56 shrink-0 flex-col gap-6 border-r bg-sidebar px-4 py-6 sm:flex">
            <div className="px-3">
              <p className="font-heading text-lg font-semibold tracking-tight">
                Mission Control
              </p>
              <p className="text-xs text-muted-foreground">Run by Claude</p>
            </div>
            <Nav />
            <div className="mt-auto space-y-2">
              <PrivacyToggle />
              <div className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                Refresh by running{" "}
                <code className="font-mono text-foreground">/sync</code> in Claude Code.
              </div>
            </div>
          </aside>
          <main className="flex-1 overflow-x-hidden px-5 py-6 sm:px-8 lg:px-10">
            <div className="mx-auto w-full max-w-5xl">{children}</div>
          </main>
        </div>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
