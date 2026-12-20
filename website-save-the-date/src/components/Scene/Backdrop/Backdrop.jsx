import { Suspense, useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import gsap from "gsap";
import { EqualStencilFunc, SRGBColorSpace, VideoTexture } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import Montmartre from "@/components/Scene/Montmartre/Montmartre";
import { PORTAL_STENCIL } from "@/data/portal";
import { useExperienceStore } from "@/stores/store";

// 720 × 1200, no sound: about what the glass shows on a phone (a larger video lags on mobile).
const SRC = "/assets/VIDEO/dream.mp4";
// The video draws a painting on a white page: it starts on plain white (shown until it plays)
// and ends on this painted image (shown instead of the video if it cannot play: iPhone in-app
// browsers may block it, or with reduced motion).
const POSTER = "/assets/img-nico/background.jpg";
// Width / height of the video (and of the image), known before it loads.
const ASPECT = 720 / 1200;
// Height in world units; the width follows the video.
const HEIGHT = 10;
// Wait after "Entrer" before the video plays (s).
const DELAY = 0;

// Easing of the video's progress: its whole length is played over `duration` (s), following
// `ease` (a GSAP ease). Done by steering the playback speed every frame, not by seeking (seeking
// jumps from keyframe to keyframe and stutters). follow: how fast the speed corrects the drift
// from the eased position; rate: the speeds browsers accept.
const PROGRESS = { duration: 2.6, ease: "power2.inOut", follow: 3, rate: [0.07, 4] };
const ease = gsap.parseEase(PROGRESS.ease);

// Created as soon as this module loads (with the canvas, during the loader), not when the scene
// mounts (after all its images): the video downloads meanwhile. One for the page's life, never
// disposed: the VideoTexture sends each new frame of the video to the GPU, and only then.
const video = createVideo();
const texture = new VideoTexture(video);
texture.colorSpace = SRGBColorSpace;

function createVideo() {
  const element = document.createElement("video");
  element.src = SRC;
  element.muted = true;
  element.playsInline = true;
  element.setAttribute("playsinline", "");
  element.preload = "auto";
  return element;
}

// From the start, once, after DELAY. Calls onStart when it starts playing, onFail if it cannot
// (blocked, or reduced motion). Returns a function cancelling the wait.
function playOnce(onStart, onFail) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    onFail();
    return undefined;
  }
  video.currentTime = 0;
  const timer = setTimeout(() => {
    video.playbackRate = PROGRESS.rate[0];
    video.play().then(onStart, onFail);
  }, DELAY * 1000);
  return () => clearTimeout(timer);
}

// Speed for this frame: the eased speed, plus a correction toward the eased position.
function steer(elapsed) {
  const t = Math.min(elapsed / PROGRESS.duration, 1);
  const length = video.duration;
  // Not loaded yet: its length is unknown.
  if (!Number.isFinite(length)) return;
  const target = length * ease(t);
  const step = 0.01;
  const slope = (ease(Math.min(t + step, 1)) - ease(Math.max(t - step, 0))) / (Math.min(t + step, 1) - Math.max(t - step, 0));
  const speed = (length * slope) / PROGRESS.duration + (target - video.currentTime) * PROGRESS.follow;
  video.playbackRate = Math.min(Math.max(speed, PROGRESS.rate[0]), PROGRESS.rate[1]);
}

const STENCIL = { stencilWrite: true, stencilRef: PORTAL_STENCIL, stencilFunc: EqualStencilFunc };

// The painted backdrop of the mirror's scene, as a video (sky, mountains, basilica, train).
// It plays once when the scene appears ("Entrer" clicked), its progress eased (PROGRESS), then
// stays on its last frame. Until it plays, a white page (its first frame) stands in: nothing
// waits for the video (on iPhone a video not playing never loads, the scene would stay blank).
// If it cannot play, the painted image (its last frame). Masked by the glass (stencil).
export default function Backdrop() {
  // ready: the video is playing (its frames are shown); failed: it cannot play (poster shown).
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const show = () => setReady(true);
    video.addEventListener("playing", show);
    return () => video.removeEventListener("playing", show);
  }, []);

  const started = useExperienceStore((state) => state.phase !== "loading");
  // When the eased playing started (clock time, s); null before.
  const playing = useRef(null);

  useEffect(() => {
    if (!started) return undefined;
    return playOnce(
      () => (playing.current = performance.now() / 1000),
      () => setFailed(true),
    );
  }, [started]);

  useFrame(() => {
    if (playing.current === null || video.ended) return;
    steer(performance.now() / 1000 - playing.current);
  });

  // Standing on its origin, like the Sprites. The white page, then the video (or the poster, over it).
  return (
    <DebugPivot id="portal-background">
      <mesh position-y={HEIGHT / 2} visible={!ready}>
        <planeGeometry args={[HEIGHT * ASPECT, HEIGHT]} />
        <meshBasicMaterial color="white" toneMapped={false} {...STENCIL} />
      </mesh>
      <mesh position-y={HEIGHT / 2} visible={ready && !failed}>
        <planeGeometry args={[HEIGHT * ASPECT, HEIGHT]} />
        <meshBasicMaterial map={texture} toneMapped={false} {...STENCIL} />
      </mesh>
      {/* Loaded only if needed; the white page stays until it is. */}
      {failed && (
        <Suspense fallback={null}>
          <Poster />
        </Suspense>
      )}
      {/* The basilica on the painting's hill: hold it to open the Montmartre polaroid. */}
      <Montmartre />
    </DebugPivot>
  );
}

function Poster() {
  const poster = useTexture(POSTER);
  return (
    <mesh position={[0, HEIGHT / 2, 0.001]}>
      <planeGeometry args={[HEIGHT * ASPECT, HEIGHT]} />
      <meshBasicMaterial map={poster} toneMapped={false} {...STENCIL} />
    </mesh>
  );
}
