import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import gsap from "gsap";
import { EqualStencilFunc, SRGBColorSpace, VideoTexture } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { PORTAL_STENCIL } from "@/data/portal";
import { useExperienceStore } from "@/stores/store";

const URL = "/assets/VIDEO/Dream%2011.mp4";
// The video draws a painting on a white page: it starts on plain white (shown until it plays)
// and ends on this painted image (shown instead of the video if it cannot play: iPhone in-app
// browsers may block it, or with reduced motion).
const POSTER = "/assets/img-nico/background.jpg";
// Width / height of the video (and of the image), known before it loads.
const ASPECT = 2304 / 3840;
// Height in world units (same as the painted image it replaces); the width follows the video.
const HEIGHT = 10;
// Wait after "Entrer" before the video plays (s): the loader has faded and the scene is settling.
const DELAY = 1.2;
// Its frames still sent to the GPU this long after its end (s), see useFrame below.
const AFTER_END = 1;

// Easing of the video's progress: its whole length is played over `duration` (s), following
// `ease` (a GSAP ease). Done by steering the playback speed every frame, not by seeking (seeking
// a large video jumps from keyframe to keyframe and stutters). follow: how fast the speed
// corrects the drift from the eased position; rate: the speeds browsers accept.
const PROGRESS = { duration: 2.6, ease: "power2.inOut", follow: 3, rate: [0.07, 4] };
const ease = gsap.parseEase(PROGRESS.ease);

// From the start, once, after DELAY. Calls onStart when it starts playing, onFail if it cannot
// (blocked, or reduced motion). Returns a function cancelling the wait.
function playOnce(video, onStart, onFail) {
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

// Sends the video's current frame to the GPU (at the next render).
function upload(texture) {
  texture.needsUpdate = true;
}

// Speed for this frame: the eased speed, plus a correction toward the eased position.
function steer(video, elapsed) {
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

// The painted backdrop of the mirror's scene, as a video (sky, mountains, basilica, train).
// It plays once a moment after the scene appears ("Entrer" clicked), its progress eased (PROGRESS),
// then stays on its last frame. Until it plays, a white page (its first frame) stands in: nothing
// waits for the video (on iPhone a video not playing never loads, the scene would stay blank).
// If it cannot play, the painted image (its last frame). Masked by the glass (stencil).
export default function Backdrop() {
  const video = useMemo(() => {
    const element = document.createElement("video");
    element.src = URL;
    element.muted = true;
    element.playsInline = true;
    element.setAttribute("playsinline", "");
    element.preload = "auto";
    return element;
  }, []);
  const texture = useMemo(() => {
    const videoTexture = new VideoTexture(video);
    videoTexture.colorSpace = SRGBColorSpace;
    return videoTexture;
  }, [video]);
  useEffect(() => () => texture.dispose(), [texture]);

  const poster = useTexture(POSTER);

  // The video is playing (its frames are shown); failed: it cannot play (the poster is shown).
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const show = () => {
      upload(texture);
      setReady(true);
    };
    video.addEventListener("playing", show);
    return () => video.removeEventListener("playing", show);
  }, [video, texture]);

  const started = useExperienceStore((state) => state.phase !== "loading");
  // When the eased playing started (clock time, s); null before.
  const playing = useRef(null);

  useEffect(() => {
    if (!started) return undefined;
    return playOnce(
      video,
      () => (playing.current = performance.now() / 1000),
      () => setFailed(true),
    );
  }, [started, video]);

  // While it plays, and for a moment after its end (its last frame can reach the element a little
  // late): its frame to the GPU, every frame. Not left to the VideoTexture (it follows the video
  // with requestVideoFrameCallback, which its dispose() stops: React's StrictMode calls it in dev).
  // When it ended (clock time, s); null before.
  const ended = useRef(null);
  useFrame(() => {
    const now = performance.now() / 1000;
    if (playing.current === null || (ended.current !== null && now - ended.current > AFTER_END)) return;
    upload(texture);
    if (!video.ended) steer(video, now - playing.current);
    else ended.current ??= now;
  });

  const stencil = { stencilWrite: true, stencilRef: PORTAL_STENCIL, stencilFunc: EqualStencilFunc };

  // Standing on its origin, like the Sprites. The page (white, or the poster), the video in front.
  return (
    <DebugPivot id="portal-background">
      <mesh position-y={HEIGHT / 2} visible={!failed}>
        <planeGeometry args={[HEIGHT * ASPECT, HEIGHT]} />
        <meshBasicMaterial color="white" toneMapped={false} {...stencil} />
      </mesh>
      <mesh position-y={HEIGHT / 2} visible={failed}>
        <planeGeometry args={[HEIGHT * ASPECT, HEIGHT]} />
        <meshBasicMaterial map={poster} toneMapped={false} {...stencil} />
      </mesh>
      <mesh position={[0, HEIGHT / 2, 0.001]} visible={ready}>
        <planeGeometry args={[HEIGHT * ASPECT, HEIGHT]} />
        <meshBasicMaterial map={texture} toneMapped={false} {...stencil} />
      </mesh>
    </DebugPivot>
  );
}
