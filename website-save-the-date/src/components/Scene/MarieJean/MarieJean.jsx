import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import Sprite from "@/components/Sprite/Sprite";
import { startHold } from "@/components/HoldGauge/HoldGauge";
import { FOREGROUND_DRIFT } from "@/data/portal";
import { portalView } from "@/stores/store";

const scale = new Vector3();

// The couple, in front of the mirror, on the left. Holding them opens their polaroid
// (HoldGauge, then Polaroid).
// Slides a little with the portal's view, the other way (parallax), still facing the camera.
export default function MarieJean() {
  const drift = useRef(null);

  useFrame(() => {
    // The drift is in world units: divided by the pivot's scale, as it moves inside it.
    const s = drift.current.parent.getWorldScale(scale).x;
    drift.current.position.set((-portalView.x * FOREGROUND_DRIFT[0]) / s, (portalView.y * FOREGROUND_DRIFT[1]) / s, 0);
  });

  const hold = (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    startHold(event.nativeEvent.clientX, event.nativeEvent.clientY, "couple");
  };
  const pointer = (cursor) => () => (document.body.style.cursor = cursor);

  return (
    <group onPointerDown={hold} onPointerOver={pointer("pointer")} onPointerOut={pointer("")}>
      <Sprite
        id="marieJean"
        url="/assets/IMG/wed.webp"
        height={1.24}
        castShadow
        innerRef={drift}
        arriveDelay={0.1}
        arriveRise={0.55}
      />
    </group>
  );
}
