import { useRef } from "react";
import { DirectionalLightHelper } from "three";
import { useHelper } from "@react-three/drei";
import { useControls } from "leva";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { useDebugStore } from "@/stores/store";

// The light points at the scene origin: moving it changes the shadows' direction.
// Materials are lit (Lambert): a plane shows its own colors when ambient + direct light ≈ π.
export default function Light() {
  const debug = useDebugStore((state) => state.debug);
  const light = useRef(null);
  useHelper(debug && light, DirectionalLightHelper, 1);

  const { color, intensity, ambientColor, ambientIntensity, shadowSoftness } = useControls("light", {
    color: { value: "#ffffff" },
    intensity: { value: 1.9, min: 0, max: 10, step: 0.05 },
    ambientColor: { value: "#ffffff", label: "ambient color" },
    ambientIntensity: { value: 1.5, min: 0, max: 10, step: 0.05, label: "ambient intensity" },
    // Blur radius of the shadow edges, in shadow-map texels (grainy when very high).
    shadowSoftness: { value: 4, min: 0, max: 20, step: 0.5, label: "shadow softness" },
  });

  return (
    <>
      <ambientLight color={ambientColor} intensity={ambientIntensity} />
      <DebugPivot id="light">
        <directionalLight
          ref={light}
          color={color}
          intensity={intensity}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-radius={shadowSoftness}
          // Offsets so a plane that casts and receives (the castle) doesn't shadow itself in stripes.
          shadow-bias={-0.001}
          shadow-normalBias={0.02}
        >
          {/* Area covered by shadows: the default (±5) is too small for the scene. */}
          <orthographicCamera attach="shadow-camera" args={[-15, 15, 15, -15, 0.5, 50]} />
        </directionalLight>
      </DebugPivot>
    </>
  );
}
