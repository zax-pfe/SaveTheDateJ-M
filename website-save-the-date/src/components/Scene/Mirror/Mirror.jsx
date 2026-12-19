import { useTexture } from "@react-three/drei";
import { AlwaysStencilFunc, ReplaceStencilOp } from "three";
import Sprite from "@/components/Sprite/Sprite";
import MirrorReflection from "@/components/Scene/MirrorReflection/MirrorReflection";
import { PORTAL_STENCIL } from "@/data/portal";

const HEIGHT = 3.72;

// The big mirror frame, behind the couple. Its glass is a portal onto the castle's scene:
// mirror_frame.webp is the frame with the glass made transparent, mirror_glass.png the glass alone
// (both cut from mirror.webp). The glass, invisible, marks its shape in the stencil buffer;
// the portal scene (Scene/Portal) is drawn only there.
export default function Mirror() {
  const glass = useTexture("/assets/Img-gsap/mirror_glass.png");
  const width = HEIGHT * (glass.image.width / glass.image.height);

  return (
    // The frame image has its own outline: no shader outline (it would add a ring inside the glass).
    <Sprite id="mirror" url="/assets/Img-gsap/mirror_frame.webp" height={HEIGHT} outline={false}>
      {/* renderOrder -1: the stencil is written before anything of the portal is drawn.
          No color, no depth: only the stencil, so the portal scene behind is not hidden. */}
      <mesh position-y={HEIGHT / 2} renderOrder={-1}>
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
