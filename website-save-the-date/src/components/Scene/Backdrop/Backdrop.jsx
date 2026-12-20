import { Suspense } from "react";
import { useTexture } from "@react-three/drei";
import { EqualStencilFunc } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import Montmartre from "@/components/Scene/Montmartre/Montmartre";
import { CASTLE_REVEAL } from "@/components/Scene/Castle/Castle";
import { createRevealVideo, useRevealVideo } from "@/lib/revealVideo";
import { PORTAL_STENCIL } from "@/data/portal";

// 720 × 1200, no sound: about what the glass shows on a phone.
const SRC = "/assets/VIDEO/dream.mp4";
// The video draws a painting on a white page: it starts on plain white (shown until it plays)
// and ends on this painted image (shown instead of the video if it cannot play).
const POSTER = "/assets/img-nico/background.jpg";
// Width / height of the video (and of the image), known before it loads.
const ASPECT = 720 / 1200;
// Height in world units; the width follows the video.
const HEIGHT = 10;
// Starts with the castle's drawing (Scene/Castle). Its ease starts fast and lands softly (an
// in-out ease would show almost nothing in its first second: the video starts on a white page).
const REVEAL = {
  delay: CASTLE_REVEAL.delay,
  duration: 2.6,
  ease: "power2.out",
};

const { video, texture } = createRevealVideo(SRC);
const STENCIL = { stencilWrite: true, stencilRef: PORTAL_STENCIL, stencilFunc: EqualStencilFunc };

// The painted backdrop of the mirror's scene, as a video (sky, mountains, basilica, train),
// played once (src/lib/revealVideo.js). Masked by the glass (stencil).
export default function Backdrop() {
  const { ready, failed } = useRevealVideo(video, REVEAL);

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
