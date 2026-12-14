"use client";

import { useEffect } from "react";
import { prefersReducedMotion } from "@/lib/scene";

const STAGGER_SECONDS = 0.09;
const MAX_STAGGER = 4;

/**
 * Fades in every `[data-reveal]` block below the first screen, once, when it comes into
 * view. The page is complete without it: blocks are only hidden after this runs.
 */
export function ScrollReveal() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const cleanup = new AbortController();
    const waiting = new Set<HTMLElement>();

    const stopWaiting = (block: HTMLElement) => {
      waiting.delete(block);
      observer.unobserve(block);
    };
    const play = (block: HTMLElement, order: number) => {
      stopWaiting(block);
      block.style.setProperty("--d", `${Math.min(order, MAX_STAGGER) * STAGGER_SECONDS}s`);
      block.dataset.reveal = "playing";
      block.addEventListener(
        "animationend",
        (event) => {
          /* animations inside the block end here too */
          if (event.target === block) block.dataset.reveal = "";
        },
        { signal: cleanup.signal },
      );
    };
    const observer = new IntersectionObserver(
      (entries) => {
        const arrived = entries.filter((entry) => entry.isIntersecting);
        arrived.forEach((entry, order) => play(entry.target as HTMLElement, order));
        if (!arrived.length) return;
        /* blocks skipped by a jump just show, so nothing stays hidden above the reader */
        for (const block of waiting)
          if (block.getBoundingClientRect().bottom < 0) {
            stopWaiting(block);
            block.dataset.reveal = "";
          }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );

    for (const block of document.querySelectorAll<HTMLElement>("[data-reveal]")) {
      if (block.getBoundingClientRect().top <= innerHeight) continue;
      waiting.add(block);
      block.dataset.reveal = "waiting";
      observer.observe(block);
    }

    return () => {
      cleanup.abort();
      observer.disconnect();
      for (const block of waiting) block.dataset.reveal = "";
    };
  }, []);

  return null;
}
