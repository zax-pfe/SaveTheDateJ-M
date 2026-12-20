import { Suspense } from "react";
import { useTexture } from "@react-three/drei";
import { EqualStencilFunc } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { createRevealVideo, useRevealVideo } from "@/lib/revealVideo";
import { PORTAL_STENCIL } from "@/data/portal";

// The castle draws itself first (a white silhouette filling with color, from the bottom up),
// with the painted backdrop just behind (Scene/Backdrop). delay: after "Entrer", when the loader's
// veil starts to clear (it fades from 0.7 to 1.2 s, see Loader): the drawing is seen from its start.
export const CASTLE_REVEAL = { delay: 0.6, duration: 1.6, ease: "power2.inOut" };

// 1200 × 532, cut to the castle, from the 3rd frame (the white silhouette) to the end of the drawing.
const SRC = "/assets/VIDEO/castle.mp4";
// The castle's shape (white) on black: its alpha, for every frame (the shape never changes).
// MP4 has no transparency, and iPhones play no video with one.
const MASK = "/assets/IMG/castle-mask.png";
// Its last frame, cut out: shown if the video cannot play.
const POSTER = "/assets/IMG/castle-final.webp";
// Size and place in the "castle" pivot (scene.json), in world units: as wide as the castle image it
// replaced (without its white outline), its base at the same height, a touch right.
const WIDTH = 2.976;
const HEIGHT = WIDTH * (532 / 1200);
const PLACE = [0.027, 0.12 + HEIGHT / 2, 0];

// The video's black background is see-through too (brightest channel, linear: about sRGB 8 to 40):
// the silhouette of its first frames is a little smaller than the finished castle the mask was
// cut from, and would show a black edge. The castle's own dark lines are brighter than that.
const KEY = [0.0024, 0.021];
function keyBlack(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <map_fragment>",
    `#include <map_fragment>
    diffuseColor.a *= smoothstep(${KEY[0]}, ${KEY[1]}, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));`,
  );
}

const { video, texture } = createRevealVideo(SRC);
const MATERIAL = {
  transparent: true,
  alphaTest: 0.1,
  toneMapped: false,
  stencilWrite: true,
  stencilRef: PORTAL_STENCIL,
  stencilFunc: EqualStencilFunc,
};

// In the mirror's scene, on its ground (it turns and slides with it, see Scene/Portal).
// Until the video plays, its first frame stands in: the white silhouette.
export default function Castle() {
  const mask = useTexture(MASK);
  const { ready, failed } = useRevealVideo(video, CASTLE_REVEAL);

  return (
    <DebugPivot id="castle">
      <group position={PLACE}>
        <mesh visible={!ready}>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          <meshBasicMaterial color="white" alphaMap={mask} {...MATERIAL} />
        </mesh>
        <mesh visible={ready && !failed}>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          <meshBasicMaterial map={texture} alphaMap={mask} onBeforeCompile={keyBlack} {...MATERIAL} />
        </mesh>
        {failed && (
          <Suspense fallback={null}>
            <Poster />
          </Suspense>
        )}
      </group>
    </DebugPivot>
  );
}

// Over the white silhouette (which stays until it is loaded).
function Poster() {
  const poster = useTexture(POSTER);
  return (
    <mesh position-z={0.001}>
      <planeGeometry args={[WIDTH, HEIGHT]} />
      <meshBasicMaterial map={poster} {...MATERIAL} />
    </mesh>
  );
}
