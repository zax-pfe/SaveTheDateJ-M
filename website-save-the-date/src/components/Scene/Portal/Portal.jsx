import { EqualStencilFunc } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import Sprite from "@/components/Sprite/Sprite";
import { PORTAL_STENCIL } from "@/data/portal";

// Stencil test of the portal's plain materials: drawn only inside the mirror's glass.
const STENCIL = { stencilWrite: true, stencilRef: PORTAL_STENCIL, stencilFunc: EqualStencilFunc };

const GROUND = { width: 40, depth: 12.9, color: "#a9b98f" };

// The scene seen through the mirror, far behind it: the painted backdrop (sky, mountains,
// basilica, train), a ground, the castle. Everything here is masked by the glass (stencil),
// so none of it shows beside the mirror.
export default function Portal() {
  return (
    <>
      {/* Painted backdrop, the farthest. Its white bottom is hidden by the ground. */}
      <Sprite id="portal-background" url="/assets/img-nico/background.jpg" height={10} outline={false} portal />

      {/* Ground: a flat plane going back from just behind the mirror (its origin is its near edge):
          starting in front of the mirror, it would hide the couple's legs inside the glass. */}
      <DebugPivot id="portal-ground">
        <mesh rotation-x={-Math.PI / 2} position-z={-GROUND.depth / 2}>
          <planeGeometry args={[GROUND.width, GROUND.depth]} />
          <meshBasicMaterial color={GROUND.color} {...STENCIL} />
        </mesh>
      </DebugPivot>

      <Sprite id="castle" url="/assets/Img-gsap/castle_2.webp" height={1.45} portal />
    </>
  );
}
