"use client";

import { useEffect } from "react";

type DeviceHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

export function MotionLayer() {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 920px)");
    const device = navigator as DeviceHints;
    const constrained =
      Boolean(device.connection?.saveData) ||
      (device.deviceMemory ?? 8) <= 4 ||
      (device.hardwareConcurrency || 8) <= 4;
    const root = document.documentElement;
    const header = document.querySelector("[data-header]");
    const scroll = () =>
      header?.toggleAttribute("data-scrolled", window.scrollY > 30);
    window.addEventListener("scroll", scroll, { passive: true });
    scroll();

    const form = document.querySelector("#register");
    const formObserver = new IntersectionObserver(
      ([entry]) => {
        root.toggleAttribute(
          "data-form-in-view",
          Boolean(entry?.isIntersecting),
        );
      },
      { threshold: 0.12 },
    );
    const measureForm = new ResizeObserver(([entry]) => {
      if (entry && form instanceof HTMLElement) {
        form.style.setProperty(
          "--registration-height",
          `${entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height}px`,
        );
      }
    });
    if (form) {
      formObserver.observe(form);
      measureForm.observe(form);
    }

    let clearEffects = () => {};
    let generation = 0;
    const updateMotion = async () => {
      const version = ++generation;
      clearEffects();
      const fullMotion = !preference.matches && !constrained;
      root.dataset.motion = preference.matches
        ? "reduced"
        : fullMotion
          ? "full"
          : "quiet";
      if (preference.matches) return;
      const sections = new IntersectionObserver(
        (entries, observer) => {
          for (const entry of entries) {
            if (!Boolean(entry?.isIntersecting)) continue;
            entry.target.setAttribute("data-revealed", "");
            observer.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -12% 0px" },
      );
      for (const group of document.querySelectorAll("[data-reveal]"))
        sections.observe(group);
      const clearReveals = () => sections.disconnect();
      clearEffects = clearReveals;
      if (!fullMotion || !wide.matches) return;

      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (version !== generation) return;
        gsap.registerPlugin(ScrollTrigger);

        const context = gsap.context(() => {
          gsap.to("[data-parallax]", {
            yPercent: 5,
            scale: 1.055,
            ease: "none",
            scrollTrigger: {
              trigger: ".hero",
              start: "top top",
              end: "bottom top",
              scrub: 0.5,
            },
          });
        });

        let stopSmooth = () => {};
        clearEffects = () => {
          stopSmooth();
          context.revert();
          clearReveals();
        };

        if (!window.matchMedia("(pointer: fine)").matches) return;
        const { default: Lenis } = await import("lenis");
        if (version !== generation) return;
        const lenis = new Lenis({
          duration: 0.85,
          smoothWheel: true,
          anchors: false,
        });
        lenis.on("scroll", ScrollTrigger.update);
        const tick = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        stopSmooth = () => {
          gsap.ticker.remove(tick);
          lenis.destroy();
        };
      } catch {
        // Native scrolling and the static composition remain available.
      }
    };
    void updateMotion();
    preference.addEventListener("change", updateMotion);
    wide.addEventListener("change", updateMotion);

    return () => {
      generation++;
      clearEffects();
      preference.removeEventListener("change", updateMotion);
      wide.removeEventListener("change", updateMotion);
      window.removeEventListener("scroll", scroll);
      formObserver.disconnect();
      measureForm.disconnect();
      root.removeAttribute("data-form-in-view");
      delete root.dataset.motion;
    };
  }, []);

  return null;
}
