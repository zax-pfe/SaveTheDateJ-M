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

// The video's black background is see-through too (brightest channel, sRGB 8 to 40 of 255):
// the silhouette of its first frames is a little smaller than the finished castle the mask was
// cut from, and would show a black edge. The castle's own dark lines are brighter than that.
// Next to that black, a pixel is a mix of black and the castle's color beside it (antialiasing,
// texture filtering): grey on the white silhouette, it drew a line around it while it fills.
// There, the color beside it is shown, the mix becomes transparency.
// The video is filtered as sRGB, then decoded (three, DECODE_VIDEO_TEXTURE): computed in sRGB.
const KEY = [8 / 255, 40 / 255];
// How far (in texels of the 1200 × 532 video) to look around a pixel for that black.
const AROUND = [2 / 1200, 2 / 532];
function keyBlack(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <map_pars_fragment>",
      `#include <map_pars_fragment>
      float brightest(vec2 uv) {
        vec3 color = texture2D(map, uv).rgb;
        return max(color.r, max(color.g, color.b));
      }`,
    )
    .replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      {
        vec3 raw = texture2D(map, vMapUv).rgb;
        float here = max(raw.r, max(raw.g, raw.b));
        vec2 around = vec2(${AROUND[0]}, ${AROUND[1]});
        float a = brightest(vMapUv + around);
        float b = brightest(vMapUv - around);
        float c = brightest(vMapUv + vec2(around.x, -around.y));
        float d = brightest(vMapUv + vec2(-around.x, around.y));
        float darkest = min(min(a, b), min(c, d));
        float brightestAround = max(here, max(max(a, b), max(c, d)));
        // 1 next to the black background, 0 elsewhere.
        float edge = 1.0 - smoothstep(${KEY[0]}, ${KEY[1]}, darkest);
        float coverage = mix(1.0, here / max(brightestAround, 0.001), edge);
        diffuseColor.rgb = diffuse * sRGBTransferEOTF(vec4(raw / max(coverage, 0.001), 1.0)).rgb;
        diffuseColor.a *= coverage * smoothstep(${KEY[0]}, ${KEY[1]}, here);
      }`,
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
