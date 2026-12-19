import { useEffect, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import { DoubleSide, EqualStencilFunc, PlaneGeometry } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { addOutline, createOutlinedPlane } from "@/components/Outline/Outline";
import { PORTAL_STENCIL } from "@/data/portal";

// An image on a plane, `height` tall with the image's ratio, standing on its origin, with a white outline.
// Placed with the transform saved under `id` in src/data/scene.json.
// outline: false for an image that already has its own outline (no shader outline).
// portal: drawn only through the mirror's glass (see src/data/portal.js).
// children: rendered in the same pivot, so they move with the image.
// innerRef: a group inside the pivot holding the image and its children, to animate them
// (rotation around the image's bottom center) without touching the saved transform.
export default function Sprite({
  id,
  url,
  height,
  castShadow = false,
  receiveShadow = false,
  outline = true,
  portal = false,
  children,
  innerRef,
}) {
  const texture = useTexture(url);
  const width = height * (texture.image.width / texture.image.height);

  const geometry = useMemo(
    () => (outline ? createOutlinedPlane(width, height) : new PlaneGeometry(width, height)),
    [outline, width, height],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  const addShaderOutline = outline ? (shader) => addOutline(shader, width, height) : undefined;
  const stencil = portal ? { stencilWrite: true, stencilRef: PORTAL_STENCIL, stencilFunc: EqualStencilFunc } : {};

  return (
    <DebugPivot id={id}>
      <group ref={innerRef}>
        <mesh geometry={geometry} position-y={height / 2} castShadow={castShadow} receiveShadow={receiveShadow}>
          {/* alphaTest: transparent pixels write no depth and cast no shadow. Keyed by size: the outline reads it at compile. */}
          <meshLambertMaterial
            key={`${width}-${height}-${outline}`}
            map={texture}
            transparent
            alphaTest={0.1}
            side={DoubleSide}
            onBeforeCompile={addShaderOutline}
            {...stencil}
          />
          {/* Shadow with the same outlined shape. */}
          <meshDepthMaterial
            key={`depth-${width}-${height}-${outline}`}
            attach="customDepthMaterial"
            onBeforeCompile={addShaderOutline}
          />
        </mesh>
        {children}
      </group>
    </DebugPivot>
  );
}
