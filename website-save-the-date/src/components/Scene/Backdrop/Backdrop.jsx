import { useEffect } from "react";
import { useVideoTexture } from "@react-three/drei";
import { EqualStencilFunc } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { PORTAL_STENCIL } from "@/data/portal";
import { useExperienceStore } from "@/stores/store";

const URL = "/assets/VIDEO/Dream%2011.mp4";
// Height in world units (same as the painted image it replaces); the width follows the video.
const HEIGHT = 10;
// Wait after "Entrer" before the video plays (s): the loader has faded and the scene is settling.
const DELAY = 1.2;

// From the start, once, after DELAY; with reduced motion, straight to the last frame.
// Returns a function cancelling the wait.
function playOnce(video) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    video.currentTime = video.duration;
    return undefined;
  }
  video.currentTime = 0;
  const timer = setTimeout(() => video.play().catch(() => {}), DELAY * 1000);
  return () => clearTimeout(timer);
}

// The painted backdrop of the mirror's scene, as a video (sky, mountains, basilica, train).
// It plays once a moment after the scene appears ("Entrer" clicked), then stays on its last frame.
// Masked by the glass (stencil). With reduced motion: its last frame, still.
export default function Backdrop() {
  const texture = useVideoTexture(URL, {
    start: false,
    loop: false,
    muted: true,
    playsInline: true,
    // Waits until a first frame can be drawn (the loader covers the scene meanwhile).
    unsuspend: "loadeddata",
  });
  const started = useExperienceStore((state) => state.phase !== "loading");
  const video = texture.image;
  const width = HEIGHT * (video.videoWidth / video.videoHeight);

  useEffect(() => {
    if (started) return playOnce(video);
  }, [started, video]);

  return (
    <DebugPivot id="portal-background">
      <mesh position-y={HEIGHT / 2}>
        <planeGeometry args={[width, HEIGHT]} />
        <meshBasicMaterial
          map={texture}
          toneMapped={false}
          stencilWrite
          stencilRef={PORTAL_STENCIL}
          stencilFunc={EqualStencilFunc}
        />
      </mesh>
    </DebugPivot>
  );
}
