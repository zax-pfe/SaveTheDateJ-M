import { useEffect, useRef } from "react";
import { useControls } from "leva";
import { NotEqualStencilFunc } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { PORTAL_STENCIL } from "@/data/portal";

// Shadows of the mirror, the couple and the mailbox on the paper background.
// The paper is drawn flat on the screen (Scene/Paper), so it can't receive shadows: an invisible
// wall just behind the mirror shows only the shadows falling on it, over the paper.
// The farther an element is from the wall, the more its shadow is offset and blurred.
// The light only casts the shadows: its intensity is 0, the images keep their own colors.
// The wall is not drawn inside the mirror's glass (stencil), so no shadow shows over the portal.
// Can be turned off in the "shadows" folder of the debug panel.

// Where the light comes from (from the top left, in front), relative to the point it aims at.
const LIGHT = { position: [-3, 2.5, 8], target: [0, 1.5, 0] };
// opacity: darkness of the shadows; softness: blur (in shadow map texels); color: their tint.
const SHADOW = { opacity: 0.35, softness: 3, color: "#5b4a33" };

export default function ShadowWall() {
  const { enabled } = useControls("shadows", {
    enabled: { value: true, label: "shadows" },
  });
  const light = useRef(null);
  const target = useRef(null);

  useEffect(() => {
    light.current.target = target.current;
  }, []);

  return (
    <>
      <object3D ref={target} position={LIGHT.target} />
      <directionalLight
        ref={light}
        position={LIGHT.target.map((value, axis) => value + LIGHT.position[axis])}
        intensity={0}
        castShadow={enabled}
        // 1024²: enough for these soft shadows (softness is in texels of this map).
        shadow-mapSize={[1024, 1024]}
        shadow-radius={SHADOW.softness}
        shadow-bias={-0.0005}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-camera-near={1}
        shadow-camera-far={20}
      />

      <DebugPivot id="shadow-wall">
        <mesh receiveShadow visible={enabled}>
          <planeGeometry args={[30, 30]} />
          <shadowMaterial
            color={SHADOW.color}
            opacity={SHADOW.opacity}
            depthWrite={false}
            stencilWrite
            stencilRef={PORTAL_STENCIL}
            stencilFunc={NotEqualStencilFunc}
          />
        </mesh>
      </DebugPivot>
    </>
  );
}
