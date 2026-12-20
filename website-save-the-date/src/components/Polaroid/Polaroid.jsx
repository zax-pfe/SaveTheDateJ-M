"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import styles from "./style.module.scss";

const EASE_OUT = [0.22, 1, 0.36, 1];
// The veil (blur) fades in; then the polaroid lands, turning to its tilt (deg); then "Fermer".
const VEIL = { duration: 0.5, ease: EASE_OUT };
const PHOTO = { delay: 0.15, duration: 0.9, ease: EASE_OUT, tilt: 3 };
const CLOSE = { delay: 0.55, duration: 0.6, ease: EASE_OUT };

// A photo shown as a polaroid over the scene, which is blurred behind it, with "Fermer" at the
// bottom. Opened by a hold (Scene/Montmartre, Scene/MarieJean). src: the photo (3:4).
// Escape, "Fermer" or a tap beside the photo closes it.
// Focus: on the dialog on open, kept on "Fermer" (Tab), back where it was on close.
export default function Polaroid({ open, onClose, label, src, alt }) {
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>{open && <Overlay onClose={onClose} label={label} src={src} alt={alt} />}</AnimatePresence>
    </MotionConfig>
  );
}

function Overlay({ onClose, label, src, alt }) {
  const dialog = useRef(null);
  const close = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    dialog.current.focus({ preventScroll: true });

    const onKey = (event) => {
      if (event.key === "Escape") onClose();
      // "Fermer" is the only control: Tab stays on it.
      if (event.key === "Tab") {
        event.preventDefault();
        close.current.focus();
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
      ref={dialog}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { ...VEIL, delay: 0.1 } }}
      transition={VEIL}
    >
      <motion.div
        className={styles.polaroid}
        initial={{ opacity: 0, y: 48, rotate: -PHOTO.tilt }}
        animate={{ opacity: 1, y: 0, rotate: PHOTO.tilt }}
        exit={{ opacity: 0, y: 24, transition: { duration: 0.35, ease: "easeIn" } }}
        transition={PHOTO}
      >
        <div className={styles.photo}>
          <Image src={src} alt={alt} fill sizes="(max-width: 28rem) 78vw, 22rem" draggable={false} />
        </div>
      </motion.div>

      <motion.div
        className={styles.lined}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: 0.25 } }}
        transition={CLOSE}
      >
        <span className={styles.line} aria-hidden="true" />
        <button ref={close} type="button" className={styles.button} onClick={onClose}>
          Fermer
        </button>
        <span className={styles.line} aria-hidden="true" />
      </motion.div>
    </motion.div>
  );
}
