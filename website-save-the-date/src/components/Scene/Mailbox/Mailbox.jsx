import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import Sprite from "@/components/Sprite/Sprite";
import { useControls } from "leva";
import MailboxHalo from "@/components/Scene/MailboxHalo/MailboxHalo";
import MailboxArrow from "@/components/Scene/MailboxArrow/MailboxArrow";
import { FOREGROUND_DRIFT } from "@/data/portal";
import { startHold } from "@/components/HoldGauge/HoldGauge";
import { portalView } from "@/stores/store";

const scale = new Vector3();

// The mailbox, in the foreground on the right, with a hint inviting to open it: a press-and-hold
// opens the address form (its ring: HoldGauge). Hint chosen in the debug panel ("mailbox" folder):
// the golden waves or the « Ouvrez-moi » arrow.
// Slides a little with the portal's view, the other way (parallax), still facing the camera.
export default function Mailbox() {
  const drift = useRef(null);
  const { hint } = useControls("mailbox", {
    hint: {
      value: "waves",
      label: "hint",
      options: { ondes: "waves", "flèche « Ouvrez-moi »": "arrow" },
    },
  });

  useFrame(() => {
    // The drift is in world units: divided by the pivot's scale, as it moves inside it.
    const s = drift.current.parent.getWorldScale(scale).x;
    drift.current.position.set(
      (-portalView.x * FOREGROUND_DRIFT[0]) / s,
      (portalView.y * FOREGROUND_DRIFT[1]) / s,
      0,
    );
  });

  // Press: the hold starts (HoldGauge follows the finger and opens the form when full).
  const hold = (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    startHold(event.nativeEvent.clientX, event.nativeEvent.clientY, "form");
  };
  const pointer = (cursor) => () => (document.body.style.cursor = cursor);

  return (
    <group onPointerDown={hold} onPointerOver={pointer("pointer")} onPointerOut={pointer("")}>
      <Sprite
        id="mailbox"
        url="/assets/IMG/mailbox.webp"
        height={0.68}
        castShadow
        innerRef={drift}
        arriveDelay={0.2}
        arriveRise={0.9}
      >
        {hint === "waves" ? <MailboxHalo /> : <MailboxArrow />}
      </Sprite>
    </group>
  );
}
