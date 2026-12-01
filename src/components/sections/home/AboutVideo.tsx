"use client";

import { ArrowUpRight, Play, X } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { campaignVideoId, campaignVideoUrl } from "@/config/campaign-media";

export function AboutVideo({
  label,
  closeLabel,
  watchLabel,
}: {
  label: string;
  closeLabel: string;
  watchLabel: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const [playing, setPlaying] = useState(false);

  return (
    <>
      <Button
        className="about-trigger"
        type="button"
        variant="light"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          closeButton.current?.focus();
          setPlaying(true);
        }}
      >
        <Play size={17} aria-hidden="true" />
        {label}
      </Button>
      <dialog
        ref={dialog}
        className="about-dialog"
        aria-labelledby={headingId}
        onClose={async (event) => {
          const playerDialog = event.currentTarget;
          await Promise.allSettled(
            playerDialog.getAnimations().map((animation) => animation.finished),
          );
          if (!playerDialog.open) setPlaying(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="about-panel">
          <header className="about-dialog-top">
            <h2 id={headingId}>{label}</h2>
            <button
              ref={closeButton}
              className="about-close"
              type="button"
              aria-label={closeLabel}
              onClick={() => dialog.current?.close()}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <div className="about-player">
            {playing && (
              <iframe
                src={`https://www.youtube.com/embed/${campaignVideoId}?autoplay=1&playsinline=1`}
                title={label}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            )}
          </div>
          <a
            href={campaignVideoUrl}
            className="about-watch"
            target="_blank"
            rel="noopener noreferrer"
          >
            {watchLabel}
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </dialog>
    </>
  );
}
