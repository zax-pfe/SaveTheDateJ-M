import { useMemo } from "react";
import { Color, Vector2 } from "three";

// Greens picked from the painted backdrop (background.jpg): its hills, darker and lighter than
// the ground's base color.
const PALETTE = { dark: "#90a080", base: "#a9b98f", light: "#c0d0b0" };
// Noise in world units, so the perspective shrinks it with the distance.
// blades: thin and long along the depth, they read as grass blades seen from the front (width,
// length, strength). patches: broad soft variations of the lawn (size, strength). Strengths: share
// of the way from the base to the dark or light green; kept low, the effect must stay subtle.
// fade: beyond this size of a pixel on the ground, the blades fade out (no shimmering far away).
const NOISE = { bladeWidth: 0.015, bladeLength: 0.18, blades: 0.22, patchSize: 0.9, patches: 0.18, fade: [0.004, 0.012] };

const vertexShader = /* glsl */ `
  varying vec2 vGround;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vGround = world.xz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uDark;
  uniform vec3 uBase;
  uniform vec3 uLight;
  uniform vec2 uBlade;
  uniform float uBlades;
  uniform float uPatchSize;
  uniform float uPatches;
  uniform vec2 uFade;
  varying vec2 vGround;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  // Smooth value noise, 0..1.
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }

  void main() {
    // -1..1 values: broad patches, and blades (two layers, offset, so they do not line up).
    float patches = noise(vGround / uPatchSize) * 2.0 - 1.0;
    float blades = noise(vGround / uBlade) + noise((vGround + vec2(0.37, 0.11)) / (uBlade * 0.7));
    blades = blades - 1.0;
    // Size of a pixel on the ground: the blades fade out where they would be smaller than it.
    float pixel = length(fwidth(vGround));
    blades *= 1.0 - smoothstep(uFade.x, uFade.y, pixel);

    float shade = patches * uPatches + blades * uBlades;
    vec3 color = shade < 0.0 ? mix(uBase, uDark, -shade) : mix(uBase, uLight, shade);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

// The portal's lawn: its base green varied by a soft grass-like noise in the backdrop's colors.
// The noise is laid on the ground in world units, so far away it looks smaller (perspective).
// Takes the material props of the caller (stencil).
export default function GroundMaterial(props) {
  const uniforms = useMemo(
    () => ({
      uDark: { value: new Color(PALETTE.dark) },
      uBase: { value: new Color(PALETTE.base) },
      uLight: { value: new Color(PALETTE.light) },
      uBlade: { value: new Vector2(NOISE.bladeWidth, NOISE.bladeLength) },
      uBlades: { value: NOISE.blades },
      uPatchSize: { value: NOISE.patchSize },
      uPatches: { value: NOISE.patches },
      uFade: { value: new Vector2(...NOISE.fade) },
    }),
    [],
  );

  return <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} {...props} />;
}
