import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";

// Golden halo inviting to hold the mailbox: two thin rings, centered on the box, slowly growing
// and fading, one after the other. With reduced motion: one still, faint ring.
// In the mailbox sprite's space (see Scene/Mailbox): its center is the red box of the image.

// Center of the box in the sprite (sprite units: its width is ~0.334, its height 0.68).
const CENTER = [-0.017, 0.492];
// Radius of a ring at scale 1, and the line's thickness.
const RADIUS = 0.18;
const LINE = 0.0025;
const COLOR = "#a08a6c";
// One ring's cycle (s); the second starts half a cycle later. Scale from → to, peak opacity.
const DURATION = 2.6;
const SCALE = [0.7, 1.7];
const OPACITY = 0.9;

export default function MailboxHalo() {
  const rings = useRef([]);
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (!reducedMotion) return;
    // Still: the first ring at mid-size, faint; the second hidden.
    rings.current[0].scale.setScalar(1);
    rings.current[0].material.opacity = OPACITY * 0.4;
    rings.current[1].visible = false;
  }, [reducedMotion]);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    rings.current.forEach((ring, index) => {
      const t = (clock.elapsedTime / DURATION + index / 2) % 1;
      // Ease out: fast at first, slowing down as it fades.
      const eased = 1 - (1 - t) ** 2;
      ring.scale.setScalar(SCALE[0] + (SCALE[1] - SCALE[0]) * eased);
      ring.material.opacity = OPACITY * (1 - t);
    });
  });

  return (
    // Just behind the mailbox image, so the box and its leaves stay over the rings.
    <group position={[CENTER[0], CENTER[1], -0.005]}>
      {[0, 1].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            rings.current[index] = mesh;
          }}
        >
          <ringGeometry args={[RADIUS - LINE / 2, RADIUS + LINE / 2, 96]} />
          <meshBasicMaterial color={COLOR} transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
