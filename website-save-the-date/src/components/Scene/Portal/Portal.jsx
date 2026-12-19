import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { EqualStencilFunc, MathUtils } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import Sprite from "@/components/Sprite/Sprite";
import { CAMERA_VIEWS } from "@/data/camera";
import { PORTAL_STENCIL } from "@/data/portal";
import { portalView, useDebugStore } from "@/stores/store";

// Stencil test of the portal's plain materials: drawn only inside the mirror's glass.
const STENCIL = { stencilWrite: true, stencilRef: PORTAL_STENCIL, stencilFunc: EqualStencilFunc };

// The ground's skirt: a wall going down from its near edge, same color, so turning the view
// never shows a gap under the ground at the bottom of the glass.
const GROUND = { width: 40, depth: 12.9, skirt: 5, color: "#a9b98f" };

// Turn of the portal's view at full drag (radians): sideways (yaw), up and down (pitch).
// As turning one's head behind a window. The backdrop is bigger than the glass by more than this,
// so its edges never show.
const TURN = [0.0125, 0.009];
// The view turns around the camera's position.
const EYE = CAMERA_VIEWS.start.position;
// Parallax, on top of the turn: how far each layer slides (world units) at full drag. The backdrop,
// the farthest, moves the most, as through a window. The castle and its ground only slide
// sideways (moving them up would lift the ground off the bottom of the glass).
const PARALLAX = { backdrop: [0.25, 0.18], castle: [0.1, 0] };
// Drag distance (share of the screen) for a full slide; wheel distance (px) for a full slide.
const DRAG_RANGE = 0.5;
const WHEEL_RANGE = 600;
// How fast the view follows the finger, and comes back to the center once released.
const FOLLOW = 8;
const RETURN = 3;

// The scene seen through the mirror, far behind it: the painted backdrop (sky, mountains,
// basilica, train), a ground, the castle. Everything here is masked by the glass (stencil),
// so none of it shows beside the mirror.
// Sliding a finger (or scrolling) turns this view a little and slides its layers (parallax);
// the couple and the mailbox stay still, the mirror tilts (Scene/Mirror). Off with reduced motion. The drag starts on the canvas only (not on the
// debug panel).
export default function Portal() {
  const canvas = useThree((state) => state.gl.domElement);
  const pivot = useRef(null);
  const backdrop = useRef(null);
  const castle = useRef(null);
  // target: where the input asks the view to be (-1..1 on each axis); current: eased toward it.
  const view = useRef({ target: [0, 0], current: [0, 0], held: false });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const state = view.current;
    let start = null;
    const clamp = (value) => MathUtils.clamp(value, -1, 1);

    const onDown = (event) => {
      // Orbit controls on (debug): dragging turns the camera only.
      if (useDebugStore.getState().orbit) return;
      start = { x: event.clientX, y: event.clientY, target: [...state.target] };
      state.held = true;
    };
    const onMove = (event) => {
      if (!start) return;
      const size = Math.min(window.innerWidth, window.innerHeight) * DRAG_RANGE;
      state.target[0] = clamp(start.target[0] + (event.clientX - start.x) / size);
      state.target[1] = clamp(start.target[1] + (event.clientY - start.y) / size);
    };
    const onUp = () => {
      start = null;
      state.held = false;
    };
    // Scrolling pushes the view the way the content scrolls; it drifts back once the wheel stops.
    const onWheel = (event) => {
      if (useDebugStore.getState().orbit) return;
      state.target[0] = clamp(state.target[0] - event.deltaX / WHEEL_RANGE);
      state.target[1] = clamp(state.target[1] - event.deltaY / WHEEL_RANGE);
    };

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("wheel", onWheel);
    };
  }, [canvas]);

  useFrame((_, delta) => {
    const state = view.current;
    for (let axis = 0; axis < 2; axis++) {
      // Not held: the target eases back to the center.
      if (!state.held) state.target[axis] = MathUtils.damp(state.target[axis], 0, RETURN, delta);
      state.current[axis] = MathUtils.damp(state.current[axis], state.target[axis], FOLLOW, delta);
    }
    // Follows the finger: dragging right turns the scene to the right, down turns it down.
    const [x, y] = state.current;
    portalView.x = x;
    portalView.y = y;
    pivot.current.rotation.set(-y * TURN[1], -x * TURN[0], 0, "YXZ");
    backdrop.current.position.set(x * PARALLAX.backdrop[0], -y * PARALLAX.backdrop[1], 0);
    castle.current.position.set(x * PARALLAX.castle[0], -y * PARALLAX.castle[1], 0);
  });

  return (
    // Pivot at the camera's position; the content, shifted back, keeps its world positions.
    <group ref={pivot} position={EYE}>
      <group position={EYE.map((value) => -value)}>
        <group ref={backdrop}>
          {/* Painted backdrop, the farthest. Its white bottom is hidden by the ground. */}
          <Sprite id="portal-background" url="/assets/img-nico/background.jpg" height={10} outline={false} portal />
        </group>

        <group ref={castle}>
          {/* Ground: a flat plane going back from just behind the mirror (its origin is its near edge):
              starting in front of the mirror, it would hide the couple's legs inside the glass. */}
          <DebugPivot id="portal-ground">
            <mesh rotation-x={-Math.PI / 2} position-z={-GROUND.depth / 2}>
              <planeGeometry args={[GROUND.width, GROUND.depth]} />
              <meshBasicMaterial color={GROUND.color} {...STENCIL} />
            </mesh>
            <mesh position-y={-GROUND.skirt / 2}>
              <planeGeometry args={[GROUND.width, GROUND.skirt]} />
              <meshBasicMaterial color={GROUND.color} {...STENCIL} />
            </mesh>
          </DebugPivot>

          <Sprite id="castle" url="/assets/IMG/castle.webp" height={1.45} portal />
        </group>
      </group>
    </group>
  );
}
