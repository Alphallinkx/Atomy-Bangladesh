"use client";

import { useParams } from "next/navigation";

import { statusPages } from "@/content/status-pages";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const copy = statusPages[useParams().locale === "bn" ? "bn" : "en"];
  return (
    <main className="wrap privacy-page" role="alert">
      <h1>{copy.unavailable}</h1>
      <button className="button button-primary" type="button" onClick={reset}>
        {copy.retry}
      </button>
    </main>
  );
}
