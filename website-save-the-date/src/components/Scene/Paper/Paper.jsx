import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { useControls } from "leva";
import { Color } from "three";

// The canvas's background: a sheet of paper, in a shader over the whole screen, behind everything.
// Static and tied to the screen (in CSS pixels, so the same on every screen density), very light:
// - a cloudy tone, as the uneven color of a real sheet;
// - the paper's tooth, a fine relief lit from the top left (as cold-pressed watercolor paper);
// - a few thin fibers;
// - a soft warm vignette.
// Can be turned off in the "paper" folder of the debug panel (plain color).

// color: the paper; shade: its cloudy patches and vignette. tone, tooth (relief), fibers, vignette:
// strength of each layer; toothSize: size of the relief (CSS px).
const PAPER = {
  color: "#f4ebd8",
  shade: "#d9c8a6",
  tone: 0.035,
  tooth: 0.05,
  toothSize: 2.2,
  fibers: 0.03,
  vignette: 0.12,
};

// Initial values; the material may hold its own copy, so they are updated through its ref.
const uniforms = {
  uColor: { value: new Color(PAPER.color) },
  uShade: { value: new Color(PAPER.shade) },
  uResolution: { value: [1, 1] },
  uTone: { value: PAPER.tone },
  uTooth: { value: PAPER.tooth },
  uToothSize: { value: PAPER.toothSize },
  uFibers: { value: PAPER.fibers },
  uVignette: { value: PAPER.vignette },
};

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // The plane (2 × 2) covers the screen whatever the camera.
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uShade;
  uniform vec2 uResolution;
  uniform float uTone;
  uniform float uTooth;
  uniform float uToothSize;
  uniform float uFibers;
  uniform float uVignette;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p;
      amplitude *= 0.5;
    }
    return value;
  }

  // The paper's relief (height), at the tooth's scale.
  float tooth(vec2 p) {
    return fbm(p / uToothSize);
  }

  // Thin fibers: ridges of a stretched noise, at a given angle.
  float fibers(vec2 p, float angle) {
    vec2 q = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p;
    float n = noise(q * vec2(0.012, 0.25));
    return pow(1.0 - abs(n * 2.0 - 1.0), 18.0) * smoothstep(0.45, 0.75, noise(q * 0.004 + 7.0));
  }

  void main() {
    vec2 pixel = vUv * uResolution;
    vec3 color = uColor;

    // Cloudy tone: large soft patches, a little darker and warmer.
    float tone = fbm(pixel * 0.0035);
    color = mix(color, uShade, (tone - 0.5) * 2.0 * uTone + uTone * 0.5);

    // Tooth: the relief's slope toward the light (top left) lightens, away from it darkens.
    float height = tooth(pixel);
    float slope = (tooth(pixel + vec2(-1.0, 1.0)) - height) * 4.0;
    color *= 1.0 + slope * uTooth;

    // Fibers: two directions, lighter and darker.
    color *= 1.0 - fibers(pixel, 0.5) * uFibers + fibers(pixel + 31.0, -1.1) * uFibers * 0.7;

    // Vignette: the edges toward the shade color.
    vec2 centered = vUv - 0.5;
    float vignette = smoothstep(0.35, 0.85, length(centered * vec2(uResolution.x / uResolution.y, 1.0)));
    color = mix(color, uShade, vignette * uVignette);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function Paper() {
  const size = useThree((state) => state.size);
  const { enabled } = useControls("paper", {
    enabled: { value: true, label: "paper effect" },
  });
  const material = useRef(null);

  useEffect(() => {
    const u = material.current.uniforms;
    u.uResolution.value = [size.width, size.height];
    // Off: the plain paper color only.
    const on = enabled ? 1 : 0;
    u.uTone.value = PAPER.tone * on;
    u.uTooth.value = PAPER.tooth * on;
    u.uFibers.value = PAPER.fibers * on;
    u.uVignette.value = PAPER.vignette * on;
  }, [size, enabled]);

  return (
    // Drawn first (renderOrder), without depth: everything else is drawn over it.
    <mesh renderOrder={-2} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
