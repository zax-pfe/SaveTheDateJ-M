import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { AlwaysStencilFunc, ReplaceStencilOp } from "three";
import Sprite from "@/components/Sprite/Sprite";
import MirrorReflection from "@/components/Scene/MirrorReflection/MirrorReflection";
import { PORTAL_STENCIL } from "@/data/portal";
import { portalView } from "@/stores/store";

const HEIGHT = 3.72;
// Tilt of the mirror at full slide (radians): around its vertical axis, and backward/forward.
const TILT = [0.06, 0.025];

// The big mirror frame, behind the couple. Its glass is a portal onto the castle's scene:
// mirror_frame.webp is the frame with the glass made transparent, mirror_glass.png the glass alone
// (both cut from IMG/mirror.png). The glass, invisible, marks its shape in the stencil buffer;
// the portal scene (Scene/Portal) is drawn only there.
// When the view is slid (finger or scroll), the mirror tilts a little, with its glass and
// reflection, while the portal's view turns behind it.
export default function Mirror() {
  const glass = useTexture("/assets/IMG/mirror_glass.png");
  const width = HEIGHT * (glass.image.width / glass.image.height);
  const tilt = useRef(null);

  // Dragging right pushes the right side back; dragging down pushes the bottom back.
  useFrame(() => {
    tilt.current.rotation.set(portalView.y * TILT[1], portalView.x * TILT[0], 0);
  });

  return (
    // The frame image has its own outline: no shader outline (it would add a ring inside the glass).
    <Sprite id="mirror" url="/assets/IMG/mirror_frame.webp" height={HEIGHT} castShadow outline={false} innerRef={tilt} arriveDelay={0} arriveRise={0.35}>
      {/* renderOrder -1: the stencil is written before anything of the portal is drawn.
          No color, no depth: only the stencil, so the portal scene behind is not hidden. */}
      {/* It also casts the glass's shadow: the mirror's whole shape on the background. */}
      <mesh position-y={HEIGHT / 2} renderOrder={-1} castShadow>
        <planeGeometry args={[width, HEIGHT]} />
        <meshBasicMaterial
          map={glass}
          alphaTest={0.5}
          colorWrite={false}
          depthWrite={false}
          stencilWrite
          stencilRef={PORTAL_STENCIL}
          stencilFunc={AlwaysStencilFunc}
          stencilZPass={ReplaceStencilOp}
        />
      </mesh>
      <MirrorReflection mask={glass} width={width} height={HEIGHT} />
    </Sprite>
  );
}
