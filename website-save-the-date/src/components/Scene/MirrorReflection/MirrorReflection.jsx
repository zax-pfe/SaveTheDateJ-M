import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useControls } from "leva";
import { Color, MathUtils } from "three";
import { portalView } from "@/stores/store";

// Shading of the mirror's glass, in a shader, only on the glass (its mask):
// - a tinted darkening toward the glass's edges, so it reads as glass, always there;
// - two diagonal bands of light (a wide one and a thin one beside it), visible at rest and
//   brighter while the view is slid, sweeping across the glass as the mirror tilts.
// Can be turned off in the "mirror reflection" folder of the debug panel.

// edge: strength of the edge darkening, from edgeStart (0 center, 0.5 edge), in tint.
// rest/moving: light of the bands at rest and at full slide. angle (radians), width, gap (to the
// thin band), softness: their shape. position: where they are at rest; sweep: how far they travel.
const REFLECTION = {
  tint: "#5d6b70",
  edge: 0.3,
  edgeStart: 0.25,
  rest: 0.2,
  moving: 0.45,
  angle: (35 * Math.PI) / 180,
  width: 0.1,
  gap: 0.16,
  softness: 0.7,
  position: -0.05,
  sweep: 0.1,
};

// Initial values; the material may hold its own copy, so they are updated through its ref.
const uniforms = {
  uMask: { value: null },
  uAspect: { value: 1 },
  uTint: { value: new Color(REFLECTION.tint) },
  uEdge: { value: REFLECTION.edge },
  uEdgeStart: { value: REFLECTION.edgeStart },
  uLight: { value: REFLECTION.rest },
  uAngle: { value: REFLECTION.angle },
  uWidth: { value: REFLECTION.width },
  uGap: { value: REFLECTION.gap },
  uSoftness: { value: REFLECTION.softness },
  uOffset: { value: REFLECTION.position },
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
  const { enabled } = useControls("mirror reflection", {
    enabled: { value: true, label: "mirror reflection" },
  });
  const material = useRef(null);

  useEffect(() => {
    const uniforms = material.current.uniforms;
    uniforms.uMask.value = mask;
    uniforms.uAspect.value = width / height;
  }, [mask, width, height]);

  useFrame(() => {
    const uniforms = material.current.uniforms;
    // How far the view is slid (0 at rest, 1 at full slide): brighter light, swept across.
    const moved = Math.min(Math.hypot(portalView.x, portalView.y), 1);
    uniforms.uLight.value = MathUtils.lerp(REFLECTION.rest, REFLECTION.moving, moved);
    uniforms.uOffset.value = REFLECTION.position - portalView.x * REFLECTION.sweep;
  });

  return (
    // Just in front of the frame's plane; no depth write, so nothing behind is hidden.
    <mesh position={[0, height / 2, 0.001]} visible={enabled}>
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
