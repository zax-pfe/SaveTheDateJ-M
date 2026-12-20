import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { SRGBColorSpace, VideoTexture } from "three";
import { useExperienceStore } from "@/stores/store";

// A video that draws an image once ("reveal"), used as a texture: the castle (Scene/Castle) and the
// painted backdrop (Scene/Backdrop). Encoded small (about their size on a phone), without sound.

// Speeds browsers accept; how fast the speed corrects the drift from the eased position.
const RATE = [0.07, 4];
const FOLLOW = 3;

// Created when the component's module loads (with the canvas, during the loader), not when the
// scene mounts (after all its images): the video downloads meanwhile. One for the page's life,
// never disposed: the VideoTexture sends each new frame of the video to the GPU, and only then.
export function createRevealVideo(src) {
  const video = document.createElement("video");
  video.src = src;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.preload = "auto";
  const texture = new VideoTexture(video);
  texture.colorSpace = SRGBColorSpace;
  return { video, texture };
}

// From the start, once, after `delay` (s). Calls onStart when it starts playing, onFail if it
// cannot (blocked, e.g. by iPhone in-app browsers, or reduced motion). Returns a cancel function.
function playOnce(video, delay, onStart, onFail) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    onFail();
    return undefined;
  }
  video.currentTime = 0;
  const timer = setTimeout(() => {
    video.playbackRate = RATE[0];
    video.play().then(onStart, onFail);
  }, delay * 1000);
  return () => clearTimeout(timer);
}

// Speed for this frame: the eased speed, plus a correction toward the eased position.
// The progress is eased by steering the playback speed, not by seeking (seeking jumps from
// keyframe to keyframe and stutters).
function steer(video, elapsed, duration, ease) {
  const t = Math.min(elapsed / duration, 1);
  const length = video.duration;
  // Not loaded yet: its length is unknown.
  if (!Number.isFinite(length)) return;
  const target = length * ease(t);
  const step = 0.01;
  const slope = (ease(Math.min(t + step, 1)) - ease(Math.max(t - step, 0))) / (Math.min(t + step, 1) - Math.max(t - step, 0));
  const speed = (length * slope) / duration + (target - video.currentTime) * FOLLOW;
  video.playbackRate = Math.min(Math.max(speed, RATE[0]), RATE[1]);
}

// Plays the video once when the scene appears ("Entrer" clicked) plus `delay` (s), its whole
// length over `duration` (s) following `ease` (a GSAP ease); then it stays on its last frame.
// Nothing waits for it (on iPhone a video not playing never loads: the scene would stay blank).
// ready: it is playing (show its frames); failed: it cannot play (show a still image instead).
export function useRevealVideo(video, { delay, duration, ease }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const show = () => setReady(true);
    video.addEventListener("playing", show);
    return () => video.removeEventListener("playing", show);
  }, [video]);

  const started = useExperienceStore((state) => state.phase !== "loading");
  // When the eased playing started (clock time, s); null before.
  const playing = useRef(null);
  useEffect(() => {
    if (!started) return undefined;
    return playOnce(
      video,
      delay,
      () => (playing.current = performance.now() / 1000),
      () => setFailed(true),
    );
  }, [started, video, delay]);

  const easing = gsap.parseEase(ease);
  useFrame(() => {
    if (playing.current === null || video.ended) return;
    steer(video, performance.now() / 1000 - playing.current, duration, easing);
  });

  return { ready, failed };
}
