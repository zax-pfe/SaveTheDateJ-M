import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { EqualStencilFunc, MathUtils } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import Sprite from "@/components/Sprite/Sprite";
import GroundMaterial from "@/components/Scene/Ground/Ground";
import Particles from "@/components/Scene/Particles/Particles";
import Backdrop from "@/components/Scene/Backdrop/Backdrop";
import Castle from "@/components/Scene/Castle/Castle";
import Clouds from "@/components/Scene/Clouds/Clouds";
import { CAMERA_VIEWS } from "@/data/camera";
import { PORTAL_STENCIL } from "@/data/portal";
import { portalView, useDebugStore, useExperienceStore } from "@/stores/store";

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
// the farthest, moves the most, as through a window; the clouds, in front of it, a little less.
// The castle and its ground only slide sideways (moving them up would lift the ground off the
// bottom of the glass).
const PARALLAX = { backdrop: [0.375, 0.27], cloud: [0.3, 0.21], castle: [0.15, 0] };
// Small things on the lawn: Ronflex near the front with a tuft before him, one tuft midway,
// and three tufts along the castle's foot (they soften its straight lower edge). They slide with the ground (castle layer).
// Sizes are world sizes, close for all the tufts: the perspective makes the far ones look
// smaller and the near ones bigger. Places: scene.json.
const LAWN = [
  { id: "ronflex", url: "/assets/IMG/ronflex.webp", height: 0.48 },
  { id: "grass-1", url: "/assets/IMG/grass/grass_1.webp", height: 0.3 },
  { id: "grass-2", url: "/assets/IMG/grass/grass_2.webp", height: 0.25 },
  { id: "grass-3", url: "/assets/IMG/grass/grass_3.webp", height: 0.27 },
  { id: "grass-4", url: "/assets/IMG/grass/grass_1.webp", height: 0.27 },
  { id: "grass-5", url: "/assets/IMG/grass/grass_3.webp", height: 0.23 },
];
// The golden dust also floats in the mirror's scene: a box from just behind the glass to beyond
// the castle, bigger dots as they are farther (debug panel, "portal particles" folder).
const PORTAL_PARTICLES = { count: 40, size: 0.36, width: 7, height: 5, near: -0.8, far: -9 };
// Drag distance (share of the screen) for a full slide; wheel distance (px) for a full slide.
const DRAG_RANGE = 0.5;
const WHEEL_RANGE = 600;
// How fast the view follows the finger, and comes back to the center once released.
const FOLLOW = 8;
const RETURN = 3;
// On arrival, the view makes one round by itself, as a thumb circling the screen: it shows that
// the scene follows a sliding finger. Starts `delay` (s) after the loader is gone, lasts
// `duration` (s); radius: share of a full drag. Stops as soon as the user presses or scrolls.
const DEMO = { delay: 1.2, duration: 3.5, radius: 0.7 };

// The scene seen through the mirror, far behind it: the painted backdrop (sky, mountains,
// basilica, train), a ground, the castle, and on the lawn a few tufts of grass and Ronflex.
// Everything here is masked by the glass (stencil), so none of it shows beside the mirror.
// Sliding a finger (or scrolling) turns this view a little and slides its layers (parallax);
// the couple and the mailbox drift the other way, the mirror tilts (Scene/Mirror). Off with
// reduced motion. The drag starts on the canvas only (not on the debug panel).
export default function Portal() {
  const canvas = useThree((state) => state.gl.domElement);
  const pivot = useRef(null);
  const backdrop = useRef(null);
  const cloud = useRef(null);
  const castle = useRef(null);
  // target: where the input asks the view to be (-1..1 on each axis); current: eased toward it.
  // demo: time (s) into the arrival's round (negative: not started yet), null when none runs.
  const view = useRef({ target: [0, 0], current: [0, 0], held: false, demo: null });
  const arrived = useExperienceStore((state) => state.phase === "intro");

  useEffect(() => {
    if (!arrived || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    view.current.demo = -DEMO.delay;
  }, [arrived]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const state = view.current;
    let start = null;
    const clamp = (value) => MathUtils.clamp(value, -1, 1);

    const onDown = (event) => {
      // Orbit controls on (debug): dragging turns the camera only.
      if (useDebugStore.getState().orbit) return;
      // The user takes over: the drag starts from where the round left the view.
      state.demo = null;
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
      state.demo = null;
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
    // The arrival's round: out from the center, once around clockwise (right, down, left, up),
    // eased in and out, back to the center.
    let demo = false;
    if (state.demo !== null) {
      // At most 0.1 s a frame: a hitch on arrival (loading, compiling) pauses the round, not skips it.
      state.demo += Math.min(delta, 0.1);
      const t = state.demo / DEMO.duration;
      if (t >= 1) state.demo = null;
      else if (t > 0) {
        demo = true;
        const radius = DEMO.radius * MathUtils.smoothstep(t, 0, 0.2) * (1 - MathUtils.smoothstep(t, 0.8, 1));
        const angle = Math.PI * (1 - Math.cos(Math.PI * t));
        state.target[0] = Math.cos(angle) * radius;
        state.target[1] = Math.sin(angle) * radius;
      }
    }
    for (let axis = 0; axis < 2; axis++) {
      // Not held (nor in the round): the target eases back to the center.
      if (!state.held && !demo) state.target[axis] = MathUtils.damp(state.target[axis], 0, RETURN, delta);
      state.current[axis] = MathUtils.damp(state.current[axis], state.target[axis], FOLLOW, delta);
    }
    // Follows the finger: dragging right turns the scene to the right, down turns it down.
    const [x, y] = state.current;
    portalView.x = x;
    portalView.y = y;
    pivot.current.rotation.set(-y * TURN[1], -x * TURN[0], 0, "YXZ");
    backdrop.current.position.set(x * PARALLAX.backdrop[0], -y * PARALLAX.backdrop[1], 0);
    cloud.current.position.set(x * PARALLAX.cloud[0], -y * PARALLAX.cloud[1], 0);
    castle.current.position.set(x * PARALLAX.castle[0], -y * PARALLAX.castle[1], 0);
  });

  return (
    // Pivot at the camera's position; the content, shifted back, keeps its world positions.
    <group ref={pivot} position={EYE}>
      <group position={EYE.map((value) => -value)}>
        <group ref={backdrop}>
          {/* Painted backdrop (a video), the farthest. Its white bottom is hidden by the ground. */}
          <Backdrop />
        </group>

        <group ref={cloud}>
          <Clouds />
        </group>

        <group ref={castle}>
          {/* Ground: a flat plane going back from just behind the mirror (its origin is its near edge):
              starting in front of the mirror, it would hide the couple's legs inside the glass. */}
          <DebugPivot id="portal-ground">
            <mesh rotation-x={-Math.PI / 2} position-z={-GROUND.depth / 2}>
              <planeGeometry args={[GROUND.width, GROUND.depth]} />
              <GroundMaterial {...STENCIL} />
            </mesh>
            <mesh position-y={-GROUND.skirt / 2}>
              <planeGeometry args={[GROUND.width, GROUND.skirt]} />
              <meshBasicMaterial color={GROUND.color} {...STENCIL} />
            </mesh>
          </DebugPivot>

          {/* The castle, a video drawing itself (before the backdrop's). */}
          <Castle />

          {LAWN.map(({ id, url, height }) => (
            <Sprite key={id} id={id} url={url} height={height} outline={false} portal />
          ))}
        </group>

        <Particles folder="portal particles" portal defaults={PORTAL_PARTICLES} />
      </group>
    </group>
  );
}
