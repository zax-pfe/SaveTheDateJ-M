import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { EqualStencilFunc, SRGBColorSpace, VideoTexture } from "three";
import Sprite from "@/components/Sprite/Sprite";
import { PORTAL_STENCIL } from "@/data/portal";
import { useExperienceStore } from "@/stores/store";

const URL = "/assets/VIDEO/Dream%2011.mp4";
// The painted image the video starts from: shown until the video has a frame, and for good if
// it never plays (iPhone in-app browsers may block it).
const POSTER = "/assets/img-nico/background.jpg";
// Width / height of the video (and of the image), known before it loads.
const ASPECT = 2304 / 3840;
// Height in world units (same as the painted image it replaces); the width follows the video.
const HEIGHT = 10;
// Wait after "Entrer" before the video plays (s): the loader has faded and the scene is settling.
const DELAY = 1.2;

// Easing of the video's progress: its whole length is played over `duration` (s), following
// `ease` (a GSAP ease). Done by steering the playback speed every frame, not by seeking (seeking
// a large video jumps from keyframe to keyframe and stutters). follow: how fast the speed
// corrects the drift from the eased position; rate: the speeds browsers accept.
const PROGRESS = { duration: 2.6, ease: "power2.inOut", follow: 3, rate: [0.07, 4] };
const ease = gsap.parseEase(PROGRESS.ease);

// From the start, once, after DELAY; with reduced motion, straight to the last frame.
// Calls onStart when it starts playing. Returns a function cancelling the wait.
function playOnce(video, onStart) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // Its length is known once loaded.
    const toEnd = () => (video.currentTime = video.duration);
    if (Number.isFinite(video.duration)) toEnd();
    else video.addEventListener("loadedmetadata", toEnd, { once: true });
    return undefined;
  }
  video.currentTime = 0;
  const timer = setTimeout(() => {
    video.playbackRate = PROGRESS.rate[0];
    video.play().then(onStart, () => {});
  }, DELAY * 1000);
  return () => clearTimeout(timer);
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
// then stays on its last frame. Until it has a frame, the painted image stands in: nothing waits
// for the video (on iPhone a video not playing never loads, the scene would stay blank).
// Masked by the glass (stencil). With reduced motion: its last frame, still.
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

  // The video has a frame to show (loaded, or playing).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const show = () => setReady(true);
    video.addEventListener("loadeddata", show);
    video.addEventListener("playing", show);
    return () => {
      video.removeEventListener("loadeddata", show);
      video.removeEventListener("playing", show);
    };
  }, [video]);

  const started = useExperienceStore((state) => state.phase !== "loading");
  // When the eased playing started (clock time, s); null before.
  const playing = useRef(null);

  useEffect(() => {
    if (!started) return undefined;
    return playOnce(video, () => (playing.current = performance.now() / 1000));
  }, [started, video]);

  useFrame(() => {
    if (playing.current === null || video.ended) return;
    steer(video, performance.now() / 1000 - playing.current);
  });

  return (
    <Sprite id="portal-background" url={POSTER} height={HEIGHT} outline={false} portal>
      {/* The video, just in front of the image, once it has a frame. */}
      <mesh position={[0, HEIGHT / 2, 0.001]} visible={ready}>
        <planeGeometry args={[HEIGHT * ASPECT, HEIGHT]} />
        <meshBasicMaterial
          map={texture}
          toneMapped={false}
          stencilWrite
          stencilRef={PORTAL_STENCIL}
          stencilFunc={EqualStencilFunc}
        />
      </mesh>
    </Sprite>
  );
}
