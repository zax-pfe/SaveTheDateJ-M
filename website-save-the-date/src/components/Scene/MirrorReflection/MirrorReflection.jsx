import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useControls } from "leva";
import { Color, MathUtils } from "three";
import { portalView } from "@/stores/store";

// Shading of the mirror's glass, in a shader, only on the glass (its mask):
// - a tinted darkening toward the glass's edges, so it reads as glass, always there;
// - two diagonal bands of light (a wide one and a thin one beside it), visible at rest and
//   brighter while the view is slid, sweeping across the glass as the mirror tilts.
// Tuned in the "mirror reflection" folder of the debug panel.

// Initial values; the material may hold its own copy, so they are updated through its ref.
const uniforms = {
  uMask: { value: null },
  uAspect: { value: 1 },
  uTint: { value: new Color("#5d6b70") },
  uEdge: { value: 0.3 },
  uEdgeStart: { value: 0.25 },
  uLight: { value: 0.2 },
  uAngle: { value: 0 },
  uWidth: { value: 0.1 },
  uGap: { value: 0.16 },
  uSoftness: { value: 0.7 },
  uOffset: { value: 0 },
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
  uniform vec3 uTint;
  uniform float uEdge;
  uniform float uEdgeStart;
  uniform float uLight;
  uniform float uAngle;
  uniform float uWidth;
  uniform float uGap;
  uniform float uSoftness;
  uniform float uOffset;
  varying vec2 vUv;

  // 1 at the band's center, fading to 0 at its edge (softness = share of the width that fades).
  float band(float distance, float width) {
    return 1.0 - smoothstep(width * (1.0 - uSoftness), width, abs(distance));
  }

  void main() {
    if (texture2D(uMask, vUv).a < 0.5) discard;

    // Position in the glass's real proportions (not stretched by its ratio), centered.
    vec2 point = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);

    // Darkening toward the edges (an ellipse over the glass).
    float edge = smoothstep(uEdgeStart, 0.5, length(point * vec2(1.0 / uAspect, 1.0))) * uEdge;

    // Diagonal light bands.
    float across = dot(point, vec2(cos(uAngle), sin(uAngle))) - uOffset;
    float light = clamp(band(across, uWidth) + 0.6 * band(across - uGap, uWidth * 0.4), 0.0, 1.0) * uLight;

    // White light over the tinted darkening.
    float alpha = light + edge * (1.0 - light);
    vec3 color = (vec3(1.0) * light + uTint * edge * (1.0 - light)) / max(alpha, 0.0001);
    gl_FragColor = vec4(color, alpha);
  }
`;

export default function MirrorReflection({ mask, width, height }) {
  const controls = useControls("mirror reflection", {
    edge: { value: 0.3, min: 0, max: 1, step: 0.01, label: "edge shading" },
    edgeStart: { value: 0.25, min: 0, max: 0.5, step: 0.01, label: "edge shading from" },
    tint: { value: "#5d6b70", label: "edge tint" },
    rest: { value: 0.2, min: 0, max: 1, step: 0.01, label: "light (at rest)" },
    moving: { value: 0.45, min: 0, max: 1, step: 0.01, label: "light (moving)" },
    angle: { value: 35, min: -90, max: 90, step: 1, label: "light angle (°)" },
    width: { value: 0.1, min: 0.01, max: 0.5, step: 0.005, label: "light width" },
    gap: { value: 0.16, min: 0, max: 0.6, step: 0.005, label: "second band gap" },
    softness: { value: 0.7, min: 0, max: 1, step: 0.01 },
    position: { value: -0.05, min: -0.8, max: 0.8, step: 0.01, label: "light position" },
    sweep: { value: 0.1, min: 0, max: 1, step: 0.01, label: "light sweep (moving)" },
  });

  const material = useRef(null);

  useEffect(() => {
    const uniforms = material.current.uniforms;
    uniforms.uMask.value = mask;
    uniforms.uAspect.value = width / height;
    uniforms.uTint.value.set(controls.tint);
    uniforms.uEdge.value = controls.edge;
    uniforms.uEdgeStart.value = controls.edgeStart;
    uniforms.uAngle.value = (controls.angle * Math.PI) / 180;
    uniforms.uWidth.value = controls.width;
    uniforms.uGap.value = controls.gap;
    uniforms.uSoftness.value = controls.softness;
  }, [mask, width, height, controls]);

  useFrame(() => {
    const uniforms = material.current.uniforms;
    // How far the view is slid (0 at rest, 1 at full slide): brighter light, swept across.
    const moved = Math.min(Math.hypot(portalView.x, portalView.y), 1);
    uniforms.uLight.value = MathUtils.lerp(controls.rest, controls.moving, moved);
    uniforms.uOffset.value = controls.position - portalView.x * controls.sweep;
  });

  return (
    // Just in front of the frame's plane; no depth write, so nothing behind is hidden.
    <mesh position={[0, height / 2, 0.001]}>
      <planeGeometry args={[width, height]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
