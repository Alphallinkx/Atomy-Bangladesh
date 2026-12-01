"use client";

import "@/styles/globals.css";

import { statusPages } from "@/content/status-pages";

export default function GlobalError({ reset }: { reset: () => void }) {
  const copy = statusPages.en;
  return (
    <html lang="en">
      <body>
        <main className="wrap privacy-page" role="alert">
          <h1>{copy.unavailable}</h1>
          <button
            className="button button-primary"
            type="button"
            onClick={reset}
          >
            {copy.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
