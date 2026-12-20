import { EqualStencilFunc } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { startHold } from "@/components/HoldGauge/HoldGauge";
import { PORTAL_STENCIL } from "@/data/portal";
import { useDebugStore } from "@/stores/store";

// Size of the area (in the backdrop's space, where the video is 6 × 10).
const SIZE = [1.3, 1.5];

// The basilica of Montmartre on the hill of the backdrop's painting: holding it opens the
// Montmartre polaroid (HoldGauge, then Polaroid). An invisible area over it, placed in the backdrop
// (child of Scene/Backdrop, so it follows its parallax), saved under "montmartre" in scene.json.
// In #debug mode: tinted gold, to place it over the basilica with its gizmo.
export default function Montmartre() {
  const debug = useDebugStore((state) => state.debug);

  const hold = (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    startHold(event.nativeEvent.clientX, event.nativeEvent.clientY, "montmartre");
  };
  const pointer = (cursor) => () => (document.body.style.cursor = cursor);

  return (
    <DebugPivot id="montmartre">
      <mesh onPointerDown={hold} onPointerOver={pointer("pointer")} onPointerOut={pointer("")}>
        <planeGeometry args={SIZE} />
        <meshBasicMaterial
          color="#c8932f"
          transparent
          opacity={debug ? 0.35 : 0}
          depthWrite={false}
          stencilWrite
          stencilRef={PORTAL_STENCIL}
          stencilFunc={EqualStencilFunc}
        />
      </mesh>
    </DebugPivot>
  );
}
