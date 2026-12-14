import { useEffect, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import { DoubleSide } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { addOutline, createOutlinedPlane } from "@/components/Outline/Outline";

// An image on a plane, `height` tall with the image's ratio, standing on its origin, with a white outline.
// Placed with the transform saved under `id` in src/data/scene.json.
export default function Sprite({ id, url, height, castShadow = false, receiveShadow = false }) {
  const texture = useTexture(url);
  const width = height * (texture.image.width / texture.image.height);

  const geometry = useMemo(() => createOutlinedPlane(width, height), [width, height]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const outline = (shader) => addOutline(shader, width, height);

  return (
    <DebugPivot id={id}>
      <mesh geometry={geometry} position-y={height / 2} castShadow={castShadow} receiveShadow={receiveShadow}>
        {/* alphaTest: transparent pixels write no depth and cast no shadow. Keyed by size: the outline reads it at compile. */}
        <meshLambertMaterial
          key={`${width}-${height}`}
          map={texture}
          transparent
          alphaTest={0.1}
          side={DoubleSide}
          onBeforeCompile={outline}
        />
        {/* Shadow with the same outlined shape. */}
        <meshDepthMaterial key={`depth-${width}-${height}`} attach="customDepthMaterial" onBeforeCompile={outline} />
      </mesh>
    </DebugPivot>
  );
}
