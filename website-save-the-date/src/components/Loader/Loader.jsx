import { useEffect, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { useExperienceStore } from "@/stores/store";
import { playMusic } from "@/components/Music/Music";
import styles from "./style.module.scss";

const LINES = [
  { text: "Mariage", className: styles.kicker },
  { text: "Marie et Jean", className: styles.names },
  { text: "Save the date", className: `${styles.kicker} ${styles.saveTheDate}` },
  { text: "03 · 06 · 2028", className: styles.date },
];

// Split lines: each line rises from behind a mask. Start of the first line, delay between lines.
const IN = { start: 0.1, stagger: 0.12, duration: 1 };
const OUT = { stagger: 0.04, duration: 0.6 };
// Fake loading: the two lines beside "Entrer" grow from the word outward (s).
const LOADING = { start: 0.2, duration: 1.1 };
// Then "Entrer" rises and can be clicked.
const READY_AT = LOADING.start + LOADING.duration;
// Once ready, the lines slowly draw back toward the word and stretch again.
const BREATHE = { scale: 0.55, duration: 2.8, pause: 0.4 };
// After the click: the loader fades out, then the scene starts (s).
const FADE = { delay: 0.7, duration: 0.5 };
const EASE_OUT = [0.22, 1, 0.36, 1];
const EASE_IN = [0.64, 0, 0.78, 0];
const EASE_IN_OUT = [0.65, 0, 0.35, 1];

// The lines of the title rise one after the other while the two lines at the bottom grow (fake
// loading); then "Entrer" appears. On its click, everything leaves upward, the bottom lines draw
// back into the word, and the loader fades out onto the scene.
// The click starts the music (browsers block sound before a user gesture).
export default function Loader() {
  // "loading" → "ready" (Entrer clickable) → "leaving" (after the click).
  const [step, setStep] = useState("loading");
  const leaving = step === "leaving";

  useEffect(() => {
    const ready = setTimeout(() => setStep("ready"), READY_AT * 1000);
    return () => clearTimeout(ready);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const done = setTimeout(
      () => useExperienceStore.setState({ phase: "intro" }),
      (FADE.delay + FADE.duration) * 1000,
    );
    return () => clearTimeout(done);
  }, [leaving]);

  const enter = () => {
    // In the click itself: browsers only allow sound after a user gesture. Loops forever.
    playMusic();
    setStep("leaving");
    // The scene starts arriving behind the fading loader.
    useExperienceStore.setState({ phase: "entering" });
  };

  // The bottom lines: grow (loading), breathe (ready), draw back (leaving).
  const lineAnimation = {
    loading: { scaleX: 1 },
    ready: { scaleX: [1, BREATHE.scale, 1] },
    leaving: { scaleX: 0 },
  }[step];
  const lineTransition = {
    loading: { duration: LOADING.duration, ease: EASE_IN_OUT, delay: LOADING.start },
    ready: { duration: BREATHE.duration, ease: EASE_IN_OUT, repeat: Infinity, repeatDelay: BREATHE.pause },
    leaving: { duration: OUT.duration, ease: EASE_IN },
  }[step];

  return (
    // reducedMotion="user": with prefers-reduced-motion, nothing moves (the fade stays).
    <MotionConfig reducedMotion="user">
      <motion.div
        className={styles.loader}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: FADE.duration, delay: leaving ? FADE.delay : 0 }}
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

        <div className={styles.enter}>
          {/* Each line grows from the word outward, and draws back into it. */}
          <motion.span
            className={styles.line}
            style={{ originX: 1 }}
            initial={{ scaleX: 0 }}
            animate={lineAnimation}
            transition={lineTransition}
          />
          <button type="button" className={styles.button} onClick={enter} disabled={step !== "ready"}>
            <span className={styles.mask}>
              <motion.span
                className={styles.buttonText}
                initial={{ y: "110%" }}
                animate={{ y: step === "loading" ? "110%" : leaving ? "-110%" : "0%" }}
                transition={leaving ? { duration: OUT.duration, ease: EASE_IN } : { duration: IN.duration, ease: EASE_OUT }}
              >
                Entrer
              </motion.span>
            </span>
          </button>
          <motion.span
            className={styles.line}
            style={{ originX: 0 }}
            initial={{ scaleX: 0 }}
            animate={lineAnimation}
            transition={lineTransition}
          />
        </div>
      </motion.div>
    </MotionConfig>
  );
}
