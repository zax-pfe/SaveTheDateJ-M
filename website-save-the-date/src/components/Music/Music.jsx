"use client";

import { useEffect, useRef } from "react";
import { create } from "zustand";
import { useControls } from "leva";
import { motion } from "motion/react";
import { useExperienceStore } from "@/stores/store";
import styles from "./style.module.scss";

const SRC = "/assets/MUSIC/FreeMusicWedding.mp3";
// Volume fades (s): first start after "Entrer", fade in and fade out on the toggle.
const FADE = { start: 3, in: 1.2, out: 0.9 };
// The sound toggle appears once the loader has started leaving (s).
const APPEAR = { delay: 1.2, duration: 0.8 };
// Visualizers: how fast they rise when the music plays and lie down when muted (s, time constant).
const SETTLE = 0.3;
const EASE_OUT = [0.22, 1, 0.36, 1];

const useMusicStore = create(() => ({ playing: false }));

// One audio element for the whole page, created at the first play. Its volume goes through a Web
// Audio gain node: iOS ignores audio.volume, so it is the only way to fade there.
let audio = null;
let context = null;
let gain = null;
let pauseTimer = null;

// Ramps the volume from where it is now to `to` over `duration` seconds.
function fadeTo(to, duration) {
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(to, now + duration);
}

// Must be called inside a click: browsers only allow sound after a user gesture.
export function playMusic() {
  let duration = FADE.in;
  if (!audio) {
    audio = new Audio(SRC);
    audio.loop = true;
    context = new AudioContext();
    gain = context.createGain();
    gain.gain.value = 0;
    context.createMediaElementSource(audio).connect(gain).connect(context.destination);
    duration = FADE.start;
  }
  clearTimeout(pauseTimer);
  context.resume();
  audio.play().then(
    () => fadeTo(1, duration),
    () => useMusicStore.setState({ playing: false }),
  );
  useMusicStore.setState({ playing: true });
}

// Fades out, then pauses (so the phone does not keep decoding silence).
function pauseMusic() {
  useMusicStore.setState({ playing: false });
  if (!audio) return;
  fadeTo(0, FADE.out);
  clearTimeout(pauseTimer);
  pauseTimer = setTimeout(() => audio.pause(), FADE.out * 1000);
}

// Sound toggle at the bottom of the scene, with a choice of visualizers (debug panel, "music" folder).
// The visualizers are drawn, not driven by the audio: they move while the music plays, and ease
// down into a still thread when muted (and back up when it plays again).
export default function Music() {
  const playing = useMusicStore((state) => state.playing);
  const visible = useExperienceStore((state) => state.phase !== "loading");
  const { visualizer } = useControls("music", {
    visualizer: {
      value: "wave",
      label: "visualizer",
      options: {
        "1 · barres fines": "bars",
        "2 · barres et mot": "barsWord",
        "3 · onde": "wave",
        "4 · médaillon": "medallion",
      },
    },
  });

  // Pause when the page is hidden (phone locked, other tab), resume when back if it was playing.
  useEffect(() => {
    const onVisibility = () => {
      if (!audio) return;
      if (document.hidden) audio.pause();
      else if (useMusicStore.getState().playing) audio.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  if (!visible) return null;

  return (
    <motion.button
      type="button"
      className={styles.toggle}
      onClick={playing ? pauseMusic : playMusic}
      aria-label={playing ? "Couper la musique" : "Lancer la musique"}
      aria-pressed={playing}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={APPEAR}
    >
      {visualizer === "bars" && <Bars count={5} />}
      {visualizer === "barsWord" && (
        <span className={styles.row}>
          <Bars count={4} small />
          <Swap playing={playing} on="musique" off="silence" className={styles.word} />
        </span>
      )}
      {visualizer === "wave" && <Wave />}
      {visualizer === "medallion" && (
        <span className={styles.column}>
          <span className={styles.medallion}>
            <Bars count={3} small />
          </span>
          <Swap playing={playing} on="Son" off="Muet" className={styles.label} />
        </span>
      )}
    </motion.button>
  );
}

// Eases a 0..1 amplitude toward 1 while playing, 0 when muted, and calls
// draw(target.current, amplitude, time) every frame (draw is a module function, target a ref).
// It starts flat, so the visualizer rises as it appears. With prefers-reduced-motion, the time
// stands still (no oscillation, only the rise and fall).
// Muted and settled flat, the loop stops; it starts again when the music plays.
function useAmplitude(target, draw) {
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let amplitude = 0;
    let last = 0;
    let frame = null;
    const tick = (now) => {
      const dt = Math.max(now - last, 0) / 1000;
      last = now;
      const goal = useMusicStore.getState().playing ? 1 : 0;
      amplitude += (goal - amplitude) * (1 - Math.exp(-dt / SETTLE));
      if (goal === 0 && amplitude < 0.001) amplitude = 0;
      draw(target.current, amplitude, still ? 0 : now / 1000);
      frame = goal === 0 && amplitude === 0 ? null : requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame !== null) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    start();
    const unsubscribe = useMusicStore.subscribe((state) => state.playing && start());
    return () => {
      unsubscribe();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [target, draw]);
}

// Thin bars rising and falling, each at its own pace; muted, they lie down into a thread.
const BARS = {
  rest: 0.06,
  low: 0.15,
  periods: [1.1, 0.8, 1.3, 0.9, 1.2],
  offsets: [0, 0.3, 0.6, 0.2, 0.5],
};

function drawBars(bars, amplitude, time) {
  bars.forEach((bar, index) => {
    if (!bar) return;
    // Eased back-and-forth between low and 1, like the CSS ease-in-out alternate of the mockup.
    const wave =
      0.5 - 0.5 * Math.cos((Math.PI * (time + BARS.offsets[index])) / BARS.periods[index]);
    const height = BARS.low + (1 - BARS.low) * wave;
    bar.style.transform = `scaleY(${BARS.rest + (height - BARS.rest) * amplitude})`;
  });
}

function Bars({ count, small = false }) {
  const bars = useRef([]);
  useAmplitude(bars, drawBars);

  return (
    <span className={`${styles.bars} ${small ? styles.small : ""}`} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <i key={index} ref={(bar) => (bars.current[index] = bar)} />
      ))}
    </span>
  );
}

// A pen-stroke wave: a sine under a bell envelope; it flattens when muted.
const WAVE = { width: 72, height: 24, amplitude: 8, frequency: 0.28, speed: 4.8 };

function drawWave(path, amplitude, time) {
  if (!path) return;
  const { width, height } = WAVE;
  let d = `M0 ${height / 2}`;
  for (let x = 2; x <= width; x += 2) {
    const envelope = Math.sin((Math.PI * x) / width);
    const y =
      height / 2 +
      Math.sin(x * WAVE.frequency + time * WAVE.speed) * WAVE.amplitude * amplitude * envelope;
    d += ` L${x} ${y.toFixed(2)}`;
  }
  path.setAttribute("d", d);
}

function Wave() {
  const path = useRef(null);
  useAmplitude(path, drawWave);

  return (
    <svg
      width={WAVE.width}
      height={WAVE.height}
      viewBox={`0 0 ${WAVE.width} ${WAVE.height}`}
      aria-hidden="true"
    >
      <path ref={path} fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

// Two words in the same place behind a mask: the one leaving slides up, the other rises from below.
function Swap({ playing, on, off, className }) {
  const transition = { duration: 0.6, ease: EASE_OUT };
  return (
    <span className={`${styles.swap} ${className}`} aria-hidden="true">
      <motion.span
        initial={false}
        animate={{ y: playing ? "0%" : "-110%" }}
        transition={transition}
      >
        {on}
      </motion.span>
      <motion.span initial={false} animate={{ y: playing ? "110%" : "0%" }} transition={transition}>
        {off}
      </motion.span>
    </span>
  );
}
