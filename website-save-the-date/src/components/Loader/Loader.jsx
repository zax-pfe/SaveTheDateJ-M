import { useEffect, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { useExperienceStore } from "@/stores/store";
import styles from "./style.module.scss";

const LINES = [
  { text: "Save the date", className: styles.kicker },
  { text: "Château de", className: `${styles.kicker} ${styles.venueKicker}` },
  { text: "Villersexel", className: styles.venue },
  { text: "03 · 06 · 2028", className: styles.date },
];

// Fake loader timing (s): total duration, and when the lines start leaving.
const DURATION = 3.6;
const LEAVE_AT = 2.8;
// Split lines: each line rises from behind a mask. Start of the first line, delay between lines.
const IN = { start: 0.1, stagger: 0.12, duration: 1 };
const OUT = { stagger: 0.04, duration: 0.6 };
// The progress line at the bottom fills up until the lines leave.
const PROGRESS_DURATION = LEAVE_AT - 0.2;
const EASE_OUT = [0.22, 1, 0.36, 1];
const EASE_IN = [0.64, 0, 0.78, 0];
const EASE_IN_OUT = [0.65, 0, 0.35, 1];

// The lines rise one after the other while the progress line fills, then the lines leave
// upward, the progress line empties to the right, and the loader fades out onto the scene.
export default function Loader() {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const leave = setTimeout(() => setLeaving(true), LEAVE_AT * 1000);
    const done = setTimeout(() => useExperienceStore.setState({ phase: "intro" }), DURATION * 1000);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, []);

  return (
    // reducedMotion="user": with prefers-reduced-motion, nothing moves (the fade stays).
    <MotionConfig reducedMotion="user">
      <motion.div
        className={styles.loader}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: 0.3, delay: leaving ? 0.5 : 0 }}
      >
        <div className={styles.title}>
          {LINES.map(({ text, className }, index) => (
            <span key={text} className={styles.mask}>
              <motion.span
                className={className}
                initial={{ y: "110%" }}
                animate={{ y: leaving ? "-110%" : "0%" }}
                transition={
                  leaving
                    ? { duration: OUT.duration, ease: EASE_IN, delay: index * OUT.stagger }
                    : { duration: IN.duration, ease: EASE_OUT, delay: IN.start + index * IN.stagger }
                }
              >
                {text}
              </motion.span>
            </span>
          ))}
        </div>

        <motion.span
          className={styles.progress}
          initial={{ scaleX: 0 }}
          animate={leaving ? { scaleX: 0, originX: 1 } : { scaleX: 1, originX: 0 }}
          transition={
            leaving
              ? { duration: OUT.duration, ease: EASE_IN }
              : { duration: PROGRESS_DURATION, ease: EASE_IN_OUT }
          }
        />
      </motion.div>
    </MotionConfig>
  );
}
