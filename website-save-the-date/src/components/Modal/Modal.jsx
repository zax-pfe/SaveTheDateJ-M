"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import styles from "./style.module.scss";

const EASE_OUT = [0.22, 1, 0.36, 1];
const FADE = { duration: 0.5, ease: EASE_OUT };

// Full-screen paper sheet over the scene. Fades in, its content rising a little; Escape closes it.
// Focus: goes onto the sheet on open (not a field: on phones it would pop the keyboard up),
// stays in it (Tab loops),
// and goes back where it was on close.
export default function Modal({ open, onClose, label, children }) {
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <Sheet onClose={onClose} label={label}>
            {children}
          </Sheet>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

function Sheet({ onClose, label, children }) {
  const sheet = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    sheet.current.focus({ preventScroll: true });

    const onKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const focusable = [...sheet.current.querySelectorAll("input, button, [href], [tabindex]:not([tabindex='-1'])")].filter(
        (element) => !element.disabled,
      );
      if (!focusable.length) return;
      const start = focusable[0];
      const end = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === start) {
        event.preventDefault();
        end.focus();
      } else if (!event.shiftKey && document.activeElement === end) {
        event.preventDefault();
        start.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <motion.div
      ref={sheet}
      className={styles.modal}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={FADE}
    >
      <motion.div
        className={styles.content}
        initial={{ y: 24 }}
        animate={{ y: 0 }}
        exit={{ y: 12 }}
        transition={{ ...FADE, duration: 0.7 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
