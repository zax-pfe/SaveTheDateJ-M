import { useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useControls } from "leva";
import { Color } from "three";
import { portalView } from "@/stores/store";

// Subtle reflection on the mirror's glass, in a shader: two diagonal bands of light (a wide one
// and a thin one beside it) and a faint sheen, only on the glass (its mask's alpha). The bands
// slide a little the other way when the portal's view slides, like a real reflection.
// Tuned in the "mirror reflection" folder of the debug panel.

// Shared by the one mirror, driven by the debug panel.
const uniforms = {
  uMask: { value: null },
  uAspect: { value: 1 },
  uColor: { value: new Color("#ffffff") },
  uIntensity: { value: 0.18 },
  uAngle: { value: 0 },
  uWidth: { value: 0.12 },
  uSpread: { value: 0.2 },
  uSoftness: { value: 0.8 },
  uOffset: { value: 0 },
  uSheen: { value: 0.05 },
};

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMask;
  uniform float uAspect;
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uAngle;
  uniform float uWidth;
  uniform float uSpread;
  uniform float uSoftness;
  uniform float uOffset;
  uniform float uSheen;
  varying vec2 vUv;

  // 1 at the band's center, fading to 0 at its edge (softness = share of the width that fades).
  float band(float distance, float width) {
    return 1.0 - smoothstep(width * (1.0 - uSoftness), width, abs(distance));
  }

  void main() {
    float glass = texture2D(uMask, vUv).a;
    if (glass < 0.5) discard;

    // Distance across the bands, in the glass's real proportions (not stretched by its ratio).
    vec2 point = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
    float across = dot(point, vec2(cos(uAngle), sin(uAngle))) - uOffset;

    float light = band(across, uWidth) + 0.6 * band(across - uSpread, uWidth * 0.4) + uSheen;
    gl_FragColor = vec4(uColor, uIntensity * light);
  }
`;

export default function MirrorReflection({ mask, width, height }) {
  const controls = useControls("mirror reflection", {
    intensity: { value: 0.18, min: 0, max: 1, step: 0.01 },
    color: "#ffffff",
    angle: { value: 35, min: -90, max: 90, step: 1, label: "angle (°)" },
    width: { value: 0.12, min: 0.01, max: 0.5, step: 0.005, label: "band width" },
    spread: { value: 0.2, min: 0, max: 0.6, step: 0.005, label: "second band gap" },
    softness: { value: 0.8, min: 0, max: 1, step: 0.01 },
    position: { value: -0.1, min: -0.8, max: 0.8, step: 0.01 },
    sheen: { value: 0.05, min: 0, max: 0.5, step: 0.01 },
    parallax: { value: 0.12, min: 0, max: 0.5, step: 0.01, label: "follows the view" },
  });

  useEffect(() => {
    uniforms.uMask.value = mask;
    uniforms.uAspect.value = width / height;
    uniforms.uColor.value.set(controls.color);
    uniforms.uIntensity.value = controls.intensity;
    uniforms.uAngle.value = (controls.angle * Math.PI) / 180;
    uniforms.uWidth.value = controls.width;
    uniforms.uSpread.value = controls.spread;
    uniforms.uSoftness.value = controls.softness;
    uniforms.uSheen.value = controls.sheen;
  }, [mask, width, height, controls]);

  // The bands slide against the portal's view.
  useFrame(() => {
    uniforms.uOffset.value = controls.position - portalView.x * controls.parallax;
  });

  return (
    // Just in front of the frame's plane; no depth write, so nothing behind is hidden.
    <mesh position={[0, height / 2, 0.001]}>
      <planeGeometry args={[width, height]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
