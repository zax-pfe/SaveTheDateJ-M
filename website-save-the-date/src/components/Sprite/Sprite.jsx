import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { useTexture } from "@react-three/drei";
import { DoubleSide, EqualStencilFunc, Mesh, Plane, PlaneGeometry, Vector3 } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { OUTLINE_PADDING, addOutline, createOutlinedPlane } from "@/components/Outline/Outline";
import { PORTAL_STENCIL } from "@/data/portal";
import { useExperienceStore } from "@/stores/store";

// Arrival (see arriveDelay): start after the click on "Entrer" (s; already moving when the loader fades),
// default rise (world units, see arriveRise), duration (s) and ease (soft start and landing).
// A negative start: at the click, the arrival is already this far in (its slow start skipped).
const ARRIVAL = { start: -0.4, rise: 0.45, duration: 2, ease: "power4.inOut" };
// Hits (taps, holds) only count on the drawing, not on the transparent parts of its image nor its
// outline's room: the image's alpha, read once at this width (px) the first time it is hit.
const HIT = { sample: 256, alpha: 0.5 };
const alphas = new WeakMap();
const hits = [];

// Alpha (0..1) of the image at this uv (outside the image: 0).
function alphaAt(image, u, v) {
  if (u < 0 || u > 1 || v < 0 || v > 1) return 0;
  let alpha = alphas.get(image);
  if (!alpha) {
    const width = HIT.sample;
    const height = Math.max(1, Math.round((HIT.sample * image.height) / image.width));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0, width, height);
    alpha = { width, height, pixels: context.getImageData(0, 0, width, height).data };
    alphas.set(image, alpha);
  }
  const x = Math.min(alpha.width - 1, Math.floor(u * alpha.width));
  // The texture is flipped: v = 1 is the top of the image.
  const y = Math.min(alpha.height - 1, Math.floor((1 - v) * alpha.height));
  return alpha.pixels[(y * alpha.width + x) * 4 + 3] / 255;
}

// The mesh's raycast, keeping only the hits on opaque pixels (called by three with the mesh as this).
function raycastOpaque(raycaster, intersects) {
  hits.length = 0;
  Mesh.prototype.raycast.call(this, raycaster, hits);
  const image = this.material.map?.image;
  for (const hit of hits) {
    if (!image || (hit.uv && alphaAt(image, hit.uv.x, hit.uv.y) > HIT.alpha)) intersects.push(hit);
  }
}

const worldPosition = new Vector3();
const worldScale = new Vector3();

// An image on a plane, `height` tall with the image's ratio, standing on its origin, with a white outline.
// Placed with the transform saved under `id` in src/data/scene.json.
// outline: false for an image that already has its own outline (no shader outline).
// castShadow: casts a shadow on the background (Scene/ShadowWall), cut out by the image's alpha.
// portal: drawn only through the mirror's glass (see src/data/portal.js).
// children: rendered in the same pivot, so they move with the image.
// arriveDelay: if set, the image arrives when "Entrer" is clicked (phase "entering"), after this delay (s):
// it rises from behind its base, as through a mask (like the loader's lines): a clipping plane at its
// base hides what is below, its shadow and children included. Not with reduced motion.
// arriveRise: how far below its place it starts (world units).
// innerRef: a group inside the pivot holding the image and its children, to animate them
// (rotation around the image's bottom center) without touching the saved transform.
// onBeforeCompile: an edit of the image's shader, for an image without outline (e.g. the clouds'
// reveal, Scene/Clouds). A function of its own module: three tells programs apart by its code.
export default function Sprite({
  id,
  url,
  height,
  castShadow = false,
  outline = true,
  portal = false,
  children,
  innerRef,
  arriveDelay,
  arriveRise = ARRIVAL.rise,
  onBeforeCompile,
}) {
  const arrival = useRef(null);
  const started = useExperienceStore((state) => state.phase !== "loading");
  const texture = useTexture(url);
  const width = height * (texture.image.width / texture.image.height);

  const geometry = useMemo(
    () => (outline ? createOutlinedPlane(width, height) : new PlaneGeometry(width, height)),
    [outline, width, height],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  useEffect(() => {
    if (arriveDelay === undefined) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const group = arrival.current;

    // The mask: a horizontal plane at the base, in world space (just under the outline's padding).
    // Points below it are clipped.
    group.parent.getWorldPosition(worldPosition);
    group.parent.getWorldScale(worldScale);
    const base = worldPosition.y - OUTLINE_PADDING * worldScale.y;
    const mask = new Plane(new Vector3(0, 1, 0), -base);
    group.traverse((object) => {
      if (object.material) object.material.clippingPlanes = [mask];
    });
    const unmask = () => {
      group.traverse((object) => {
        if (object.material) object.material.clippingPlanes = null;
      });
    };

    // Waiting for the scene: a little below its base (its bottom hidden by the mask).
    group.position.y = -arriveRise / worldScale.y;
    if (!started) return unmask;

    const delay = ARRIVAL.start + arriveDelay;
    const tween = gsap.to(group.position, {
      y: 0,
      duration: ARRIVAL.duration,
      ease: ARRIVAL.ease,
      delay: Math.max(delay, 0),
      onComplete: unmask,
    });
    // Started before the click: jump ahead.
    if (delay < 0) tween.seek(-delay);
    return () => {
      tween.kill();
      unmask();
    };
  }, [arriveDelay, arriveRise, started]);

  const editShader = outline ? (shader) => addOutline(shader, width, height) : onBeforeCompile;
  const stencil = portal ? { stencilWrite: true, stencilRef: PORTAL_STENCIL, stencilFunc: EqualStencilFunc } : {};

  return (
    <DebugPivot id={id}>
      {/* Arrival: rises from below its base (see arriveDelay). */}
      <group ref={arrival}>
        <group ref={innerRef}>
          <mesh geometry={geometry} position-y={height / 2} castShadow={castShadow} raycast={raycastOpaque}>
            {/* alphaTest: transparent pixels write no depth. Keyed by size: the outline reads it at compile. */}
            <meshLambertMaterial
              key={`${width}-${height}-${outline}`}
              map={texture}
              transparent
              alphaTest={0.1}
              side={DoubleSide}
              onBeforeCompile={editShader}
              {...stencil}
            />
          </mesh>
          {children}
        </group>
      </group>
    </DebugPivot>
  );
}
