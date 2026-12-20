import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import Sprite from "@/components/Sprite/Sprite";
import MailboxHalo from "@/components/Scene/MailboxHalo/MailboxHalo";
import { FOREGROUND_DRIFT } from "@/data/portal";
import { portalView, useExperienceStore } from "@/stores/store";

const scale = new Vector3();
// A tap moving more than this (px) is a slide of the view, not a tap on the mailbox.
const TAP_MOVE = 10;

// The mailbox, in the foreground on the right, with a golden halo inviting to tap it: the tap opens
// the address form.
// Slides a little with the portal's view, the other way (parallax), still facing the camera.
export default function Mailbox() {
  const drift = useRef(null);

  useFrame(() => {
    // The drift is in world units: divided by the pivot's scale, as it moves inside it.
    const s = drift.current.parent.getWorldScale(scale).x;
    drift.current.position.set((-portalView.x * FOREGROUND_DRIFT[0]) / s, (portalView.y * FOREGROUND_DRIFT[1]) / s, 0);
  });

  const open = (event) => {
    if (event.delta > TAP_MOVE) return;
    event.stopPropagation();
    useExperienceStore.setState({ form: true });
  };
  const pointer = (cursor) => () => (document.body.style.cursor = cursor);

  return (
    <group onClick={open} onPointerOver={pointer("pointer")} onPointerOut={pointer("")}>
      <Sprite id="mailbox" url="/assets/IMG/mailbox.webp" height={0.68} castShadow innerRef={drift} arriveDelay={0.2} arriveRise={0.9}>
        <MailboxHalo />
      </Sprite>
    </group>
  );
}
