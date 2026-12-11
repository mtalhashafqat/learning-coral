"use client";

import "./globals.css";
import messages from "@lc/core/messages/en.json";

// Replaces the root layout when it fails, so no translation provider is available here: the
// text comes straight from the default message file.
const t = messages.GlobalError;

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-svh flex-col items-center justify-center gap-4 p-8 text-center font-sans">
        <h1 className="text-2xl font-semibold">{t.title}</h1>
        <p className="max-w-md text-muted-foreground">{t.body}</p>
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
        >
          {t.retry}
        </button>
      </body>
    </html>
  );
}
