import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, Color, EqualStencilFunc, NormalBlending } from "three";
import { useControls } from "leva";
import { CAMERA_VIEWS } from "@/data/camera";
import { PORTAL_STENCIL } from "@/data/portal";

// Magic golden motes: small glowing dots that float (each wanders slowly around its place and
// rises a little) and blink: mostly dim, they flash now and then, growing and showing a small
// four-pointed sparkle. They fill a box in front of the camera (centered on x = 0 and on the
// camera's height, from `far z` to `near z`), so their size varies with depth; one rising above
// the box comes back from below. With reduced motion: still, half-lit dots.
// No bloom in the scene: the glow (hot center, halo, sparkle) is drawn by the shader.
// Every setting is in the debug panel (folder given by `folder`, "particles" by default).
// portal: drawn only through the mirror's glass (stencil), for the scene inside it; `defaults`
// overrides some default settings (its box, its size...).

// Pale gold of the hot center and of the sparkle.
const HOT = "#fff3d0";

const vertexShader = /* glsl */ `
  attribute float aBright;
  uniform float uSize;
  uniform float uScale;
  varying float vBright;
  void main() {
    vBright = aBright;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    // Size in world units, smaller with the distance (as three's points), bigger when flashing.
    gl_PointSize = uSize * (0.6 + 0.7 * aBright) * uScale / -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uHot;
  uniform float uOpacity;
  uniform float uCore;
  uniform float uGlow;
  uniform float uEmissive;
  uniform float uRays;
  varying float vBright;
  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = length(uv);
    if (r > 1.0) discard;
    // Solid core, soft halo around it, and a thin cross that shows when the dot flashes.
    float core = 1.0 - smoothstep(uCore * 0.5, uCore, r);
    float halo = exp(-r * r * 9.0) * uGlow * (0.6 + 0.8 * vBright);
    float rays = (max(0.0, 1.0 - abs(uv.x) * 14.0) * (1.0 - abs(uv.y))
                + max(0.0, 1.0 - abs(uv.y) * 14.0) * (1.0 - abs(uv.x)));
    rays *= uRays * vBright * vBright;
    float alpha = clamp(core + halo + rays, 0.0, 1.0) * (1.0 - smoothstep(0.85, 1.0, r));
    alpha *= uOpacity * (0.6 + 0.4 * vBright);
    vec3 color = mix(uColor, uHot, clamp(core * uEmissive * (0.5 + 0.5 * vBright) + rays, 0.0, 1.0));
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

// Offset of a dot around its home on one axis (-1..1): two slow sines at its own rates.
function wander(dot, axis, t) {
  const { rates, phases } = dot;
  return (Math.sin(t * rates[axis] + phases[axis]) + 0.5 * Math.sin(t * rates[axis + 3] * 1.7 + phases[axis + 3])) / 1.5;
}

export default function Particles({ folder = "particles", portal = false, defaults = {} }) {
  const points = useRef(null);
  const material = useRef(null);
  // Per dot: home position, wander and blink rates and phases.
  const dots = useRef([]);
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const settings = useControls(folder, {
    visible: defaults.visible ?? true,
    count: { value: defaults.count ?? 54, min: 0, max: 600, step: 1 },
    color: defaults.color ?? "#c8932f",
    additive: { value: defaults.additive ?? false, label: "additive blend" },
    opacity: { value: defaults.opacity ?? 0.9, min: 0, max: 1, step: 0.01 },
    size: { value: defaults.size ?? 0.22, min: 0.01, max: 0.6, step: 0.005 },
    core: { value: defaults.core ?? 0.22, min: 0.02, max: 0.8, step: 0.01, label: "core radius" },
    emissive: { value: defaults.emissive ?? 0.8, min: 0, max: 1, step: 0.01, label: "emissive" },
    glow: { value: defaults.glow ?? 0.45, min: 0, max: 1, step: 0.01, label: "halo" },
    rays: { value: defaults.rays ?? 0.8, min: 0, max: 1, step: 0.01, label: "sparkle" },
    rise: { value: defaults.rise ?? 0.03, min: 0, max: 0.5, step: 0.005, label: "rise speed" },
    float: { value: defaults.float ?? 0.12, min: 0, max: 0.6, step: 0.005, label: "float amount" },
    floatSpeed: { value: defaults.floatSpeed ?? 0.35, min: 0, max: 2, step: 0.05, label: "float speed" },
    blink: { value: defaults.blink ?? 0.7, min: 0, max: 1, step: 0.01, label: "blink amount" },
    blinkSpeed: { value: defaults.blinkSpeed ?? 0.9, min: 0, max: 5, step: 0.05, label: "blink speed" },
    blinkSharpness: { value: defaults.blinkSharpness ?? 4, min: 1, max: 12, step: 0.5, label: "blink sharpness" },
    width: { value: defaults.width ?? 10, min: 1, max: 30, step: 0.1, label: "area width" },
    height: { value: defaults.height ?? 7, min: 1, max: 20, step: 0.1, label: "area height" },
    near: { value: defaults.near ?? 4, min: -5, max: 6, step: 0.1, label: "near z" },
    far: { value: defaults.far ?? -2, min: -15, max: 5, step: 0.1, label: "far z" },
  });
  const { count, width, height, near, far } = settings;
  const centerY = CAMERA_VIEWS.start.target[1];

  const uniforms = useMemo(
    () => ({
      uColor: { value: new Color() },
      uHot: { value: new Color(HOT) },
      uOpacity: { value: 1 },
      uSize: { value: 1 },
      uScale: { value: 1 },
      uCore: { value: 0.15 },
      uGlow: { value: 0.3 },
      uEmissive: { value: 0.8 },
      uRays: { value: 0.8 },
    }),
    [],
  );

  // New random dots when their number or their box changes.
  useEffect(() => {
    const geometry = points.current.geometry;
    const positions = new Float32Array(count * 3);
    const bright = new Float32Array(count).fill(0.5);
    dots.current = Array.from({ length: count }, (_, index) => {
      const home = [
        (Math.random() - 0.5) * width,
        centerY + (Math.random() - 0.5) * height,
        far + Math.random() * (near - far),
      ];
      positions.set(home, index * 3);
      return {
        home,
        rise: 0.5 + Math.random(),
        // Two slow sines per axis, at different rates, make a wandering path.
        rates: Array.from({ length: 6 }, () => 0.5 + Math.random()),
        phases: Array.from({ length: 6 }, () => Math.random() * Math.PI * 2),
        blinkRate: 0.6 + Math.random() * 0.8,
        blinkPhase: Math.random() * Math.PI * 2,
      };
    });
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("aBright", new BufferAttribute(bright, 1));
    geometry.computeBoundingSphere();
  }, [count, width, height, near, far, centerY]);

  useFrame(({ clock }, delta) => {
    if (!material.current || !settings.visible) return;
    // Uniforms through the material: R3F may hold its own copy of the object given to it.
    const u = material.current.uniforms;
    u.uColor.value.set(settings.color);
    u.uOpacity.value = settings.opacity;
    u.uSize.value = settings.size;
    // Same scale as three's points: half the drawing buffer's height.
    u.uScale.value = (size.height * dpr) / 2;
    u.uCore.value = settings.core;
    u.uGlow.value = settings.glow;
    u.uEmissive.value = settings.emissive;
    u.uRays.value = settings.rays;
    if (reducedMotion) return;

    const geometry = points.current.geometry;
    const position = geometry.getAttribute("position");
    const bright = geometry.getAttribute("aBright");
    if (!position || position.count !== dots.current.length) return;
    const time = clock.elapsedTime;
    const bottom = centerY - height / 2;
    // A long pause (hidden tab) would move them all at once: cap the step.
    const step = Math.min(delta, 0.1);

    dots.current.forEach((dot, index) => {
      // Rising home; above the box, it comes back from below at a new place.
      dot.home[1] += settings.rise * dot.rise * step;
      if (dot.home[1] > centerY + height / 2) {
        dot.home[1] = bottom;
        dot.home[0] = (Math.random() - 0.5) * width;
      }
      const t = time * settings.floatSpeed;
      position.setXYZ(
        index,
        dot.home[0] + wander(dot, 0, t) * settings.float,
        dot.home[1] + wander(dot, 1, t) * settings.float,
        dot.home[2] + wander(dot, 2, t) * settings.float,
      );
      // Blink: a sine raised to a power, so it stays low and peaks briefly (sharper = rarer flashes).
      const wave = 0.5 + 0.5 * Math.sin(time * settings.blinkSpeed * dot.blinkRate + dot.blinkPhase);
      bright.setX(index, 1 - settings.blink * (1 - Math.pow(wave, settings.blinkSharpness)));
    });
    position.needsUpdate = true;
    bright.needsUpdate = true;
  });

  return (
    <points ref={points} visible={settings.visible} frustumCulled={false} renderOrder={10}>
      <bufferGeometry />
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={settings.additive ? AdditiveBlending : NormalBlending}
        {...(portal && { stencilWrite: true, stencilRef: PORTAL_STENCIL, stencilFunc: EqualStencilFunc })}
      />
    </points>
  );
}
