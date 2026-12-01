"use client";

import memorial from "@public/images/memorial.webp";
import { Send, X } from "lucide-react";
import Image from "next/image";
import {
  type ComponentProps,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import type en from "@/content/messages/en.json";
import { DeferredRegistration } from "@/features/registration/DeferredRegistration";

type Completion = "success" | "duplicate";
const visitKey = "atomy-registration-popup";
const completionKey = "atomy-registration-completion";

const RegistrationContext = createContext<{
  completion: Completion | null;
  complete: (result: Completion) => void;
  busy: boolean;
  begin: () => boolean;
  finish: () => void;
} | null>(null);

export function useRegistrationExperience() {
  const shared = useContext(RegistrationContext);
  if (!shared) throw new Error("Registration requires its shared state");
  return shared;
}

function readSession(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // In-page confirmation still works if storage is unavailable.
  }
}

export function RegistrationExperience({
  popup,
  heroImage,
  ...form
}: Omit<ComponentProps<typeof DeferredRegistration>, "idPrefix" | "eager"> & {
  popup: typeof en.registrationPopup;
  heroImage?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const completed = useRef<Completion | null>(null);
  const [completion, setCompletion] = useState<Completion | null>(null);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const delay = document.documentElement.classList.contains("play-intro")
      ? 4800
      : 650;
    const restore = requestAnimationFrame(() => {
      const result = readSession(completionKey);
      if (result !== "success" && result !== "duplicate") return;
      completed.current = result;
      setCompletion(result);
    });
    const timer = window.setTimeout(() => {
      const panel = dialog.current;
      if (
        !panel ||
        pending.current ||
        completed.current ||
        readSession(visitKey) ||
        window.location.hash ||
        document.querySelector("dialog[open]") ||
        document.activeElement?.closest("#register")
      )
        return;
      panel.showModal();
      writeSession(visitKey, "seen");
      setOpened(true);
    }, delay);
    return () => {
      cancelAnimationFrame(restore);
      clearTimeout(timer);
    };
  }, []);

  function complete(result: Completion) {
    completed.current = result;
    setCompletion(result);
    writeSession(completionKey, result);
  }

  function begin() {
    if (pending.current || completed.current) return false;
    pending.current = true;
    setBusy(true);
    return true;
  }

  function finish() {
    pending.current = false;
    setBusy(false);
  }

  return (
    <RegistrationContext.Provider
      value={{ completion, complete, busy, begin, finish }}
    >
      <section
        id="register"
        className="registration"
        aria-labelledby="registration-heading"
      >
        <div className="registration-shell" data-reveal="panel">
          <div className="registration-head">
            <div className="form-head-icon">
              <Send size={21} aria-hidden="true" />
            </div>
            <div>
              <p className="form-eyebrow">{form.copy.eyebrow}</p>
              <h2 id="registration-heading">{form.copy.title}</h2>
              <p
                className="form-second"
                lang={form.locale === "en" ? "bn" : "en"}
              >
                {form.copy.subtitle}
              </p>
            </div>
          </div>
          <DeferredRegistration {...form} eager={Boolean(completion)} />
        </div>
      </section>
      <dialog
        ref={dialog}
        className="registration-popup"
        aria-labelledby="registration-popup-title"
        aria-describedby="registration-popup-description"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <button
          type="button"
          className="registration-popup-close"
          autoFocus
          aria-label={popup.close}
          onClick={() => dialog.current?.close()}
        >
          <X size={21} aria-hidden="true" />
        </button>
        <div className="registration-popup-scroll">
          <div className="registration-popup-grid">
            <header className="registration-popup-lead">
              <Image
                className="registration-popup-image"
                src={heroImage ?? memorial}
                fill
                sizes="(max-width: 680px) 100vw, 360px"
                alt=""
              />
              <div className="registration-popup-copy">
                <p className="registration-popup-eyebrow">{popup.eyebrow}</p>
                <h2 id="registration-popup-title">{popup.title}</h2>
                <p id="registration-popup-description">{popup.description}</p>
              </div>
            </header>
            {opened && (
              <DeferredRegistration {...form} idPrefix="popup-" eager />
            )}
          </div>
        </div>
      </dialog>
    </RegistrationContext.Provider>
  );
}
