import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useControls } from "leva";
import { DoubleSide, MathUtils } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import { addOutline, createOutlinedPlane } from "@/components/Outline/Outline";
import { portalOpening } from "@/stores/store";

const HEIGHT = 2;

// Each slice shows the [u0, u1] horizontal part of its texture (see createOutlinedPlane).
function Slice({ texture, width, u0, u1, ...props }) {
  const geometry = useMemo(() => createOutlinedPlane(width, HEIGHT, u0, u1), [width, u0, u1]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  // The outline needs the world size of the whole image, not of the slice.
  const textureWidth = width / (u1 - u0);
  const outline = (shader) => addOutline(shader, textureWidth, HEIGHT);

  return (
    <mesh geometry={geometry} position-y={HEIGHT / 2} castShadow {...props}>
      <meshLambertMaterial
        key={textureWidth}
        map={texture}
        transparent
        alphaTest={0.1}
        side={DoubleSide}
        onBeforeCompile={outline}
      />
      <meshDepthMaterial key={`depth-${textureWidth}`} attach="customDepthMaterial" onBeforeCompile={outline} />
    </mesh>
  );
}

// Garden gate: portal_left.webp and portal_right.webp (portal.jpeg cut on its axis) each hold a fixed pillar and a leaf.
// `hinge` is where the pillar ends in the left image (mirrored for the right one).
// Each leaf group sits on its hinge, so a rotation-y opens the leaf: `opening` is the angle when fully open,
// reached as portalOpening.progress goes from 0 to 1 (animated by GSAP, see Opening.jsx).
export default function Portal() {
  const [left, right] = useTexture(["/assets/Img-gsap/portal_left.webp", "/assets/Img-gsap/portal_right.webp"]);
  const { opening, hinge } = useControls("portal", {
    opening: { value: 69, min: 0, max: 100, step: 1, label: "open angle (°)" },
    hinge: { value: 0.31, min: 0.3, max: 0.6, step: 0.005 },
  });

  const leftLeaf = useRef(null);
  const rightLeaf = useRef(null);
  useFrame(() => {
    const angle = MathUtils.degToRad(opening) * portalOpening.progress;
    leftLeaf.current.rotation.y = angle;
    rightLeaf.current.rotation.y = -angle;
  });

  const halfWidth = HEIGHT * (left.image.width / left.image.height);
  const pillarWidth = halfWidth * hinge;
  const leafWidth = halfWidth - pillarWidth;

  return (
    <DebugPivot id="portal">
      {/* Left half: pillar | leaf */}
      <Slice texture={left} width={pillarWidth} u0={0} u1={hinge} position-x={-halfWidth + pillarWidth / 2} />
      <group ref={leftLeaf} position-x={-leafWidth}>
        <Slice texture={left} width={leafWidth} u0={hinge} u1={1} position-x={leafWidth / 2} />
      </group>

      {/* Right half: leaf | pillar */}
      <group ref={rightLeaf} position-x={leafWidth}>
        <Slice texture={right} width={leafWidth} u0={0} u1={1 - hinge} position-x={-leafWidth / 2} />
      </group>
      <Slice texture={right} width={pillarWidth} u0={1 - hinge} u1={1} position-x={halfWidth - pillarWidth / 2} />
    </DebugPivot>
  );
}
