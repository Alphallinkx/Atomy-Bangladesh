"use client";

import {
  type ComponentProps,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/Button";
import type { RegistrationForm } from "@/features/registration/RegistrationForm";

export function DeferredRegistration({
  eager = false,
  ...props
}: ComponentProps<typeof RegistrationForm> & { eager?: boolean }) {
  const marker = useRef<HTMLDivElement>(null);
  const loading = useRef(false);
  const [Form, setForm] = useState<typeof RegistrationForm | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    if (loading.current) return;
    loading.current = true;
    setFailed(false);
    void import("@/features/registration/RegistrationForm")
      .then((module) => setForm(() => module.RegistrationForm))
      .catch(() => {
        loading.current = false;
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    if (eager) {
      const frame = requestAnimationFrame(load);
      return () => cancelAnimationFrame(frame);
    }
    const section = marker.current?.closest("#register");
    if (!section) return;

    const onAnchor = () => {
      if (window.location.hash === "#register") load();
    };
    const onRegisterLink = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest('a[href="#register"]')
      )
        load();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || entry.intersectionRatio < 0.2) return;
        load();
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(section);
    const frame = requestAnimationFrame(onAnchor);
    window.addEventListener("hashchange", onAnchor);
    document.addEventListener("click", onRegisterLink, {
      capture: true,
      passive: true,
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", onAnchor);
      document.removeEventListener("click", onRegisterLink, true);
    };
  }, [eager, load]);

  return (
    <div ref={marker}>
      {Form ? (
        <Form {...props} />
      ) : (
        <div className="form-body form-loading">
          {failed ? (
            <div role="alert" className="error-banner">
              {props.copy.messages.error}{" "}
              <Button variant="light" type="button" onClick={load}>
                {props.copy.messages.retry}
              </Button>
            </div>
          ) : (
            <>
              <p className="form-intro" role="status">
                {props.copy.loading}
              </p>
              <div className="form-placeholder" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            </>
          )}
          <noscript>
            <p>{props.copy.javascript}</p>
          </noscript>
        </div>
      )}
    </div>
  );
}
