"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { animate, motion, useMotionValue } from "motion/react";
import { useExperienceStore } from "@/stores/store";
import styles from "./style.module.scss";

// How long to hold (s) before the page opens, by target (form: the mailbox; default: the others);
// how fast the ring empties when let go too soon (s).
const HOLD = { duration: { form: 0.6, default: 0.6 }, release: 0.3 };
// A finger moving more than this (px) is a slide of the view: the hold is cancelled.
const MOVE = 10;

// point: where the hold started (px, in the viewport); active: the finger is still down;
// target: the key of useExperienceStore set to true when the ring is full (the page it opens).
const useHoldStore = create(() => ({ point: null, active: false, target: null }));

// Starts a hold at this point of the viewport, opening `target` when full (called on press by
// Scene/Mailbox: "form", Scene/Montmartre: "montmartre", Scene/MarieJean: "couple").
export function startHold(x, y, target) {
  useHoldStore.setState({ point: { x, y }, active: true, target });
}

function cancelHold() {
  useHoldStore.setState({ active: false });
}

// Prevents the long-press menu (Android) while holding.
function preventMenu(event) {
  event.preventDefault();
}

// Press-and-hold before a page opens (the form, the polaroids): a thin ring around the
// finger fills up, clockwise from the top; let go (or slide) too soon and it empties and fades.
// Full: the page opens.
export default function HoldGauge() {
  const point = useHoldStore((state) => state.point);
  const active = useHoldStore((state) => state.active);
  const progress = useMotionValue(0);

  useEffect(() => {
    if (!active) {
      const controls = animate(progress, 0, { duration: HOLD.release, ease: "easeOut" });
      return () => controls.stop();
    }

    const { target } = useHoldStore.getState();
    const controls = animate(progress, 1, {
      duration: HOLD.duration[target] ?? HOLD.duration.default,
      ease: "linear",
      onComplete: () => {
        useExperienceStore.setState({ [target]: true });
        cancelHold();
      },
    });
    const { x, y } = useHoldStore.getState().point;
    const move = (event) => {
      if (Math.hypot(event.clientX - x, event.clientY - y) > MOVE) cancelHold();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", cancelHold);
    window.addEventListener("pointercancel", cancelHold);
    window.addEventListener("contextmenu", preventMenu);
    return () => {
      controls.stop();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", cancelHold);
      window.removeEventListener("pointercancel", cancelHold);
      window.removeEventListener("contextmenu", preventMenu);
    };
  }, [active, progress]);

  if (!point) return null;

  return (
    <motion.div
      className={styles.gauge}
      style={{ left: point.x, top: point.y }}
      // Shown at once on press (no fade); fades out when let go.
      initial={false}
      animate={active ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.92 }}
      transition={active ? { duration: 0 } : { duration: HOLD.release, ease: "easeOut" }}
      aria-hidden="true"
    >
      <svg className={styles.svg} viewBox="0 0 96 96" width="96" height="96">
        <circle className={styles.track} cx="48" cy="48" r="46" />
        <motion.circle className={styles.fill} cx="48" cy="48" r="46" style={{ pathLength: progress }} />
      </svg>
    </motion.div>
  );
}
