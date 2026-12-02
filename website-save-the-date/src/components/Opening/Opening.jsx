import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { button, useControls } from "leva";
import gsap from "gsap";
import { QuadraticBezierCurve3, Vector3 } from "three";
import { CAMERA_VIEWS } from "@/data/camera";
import { portalOpening } from "@/stores/store";

const toXYZ = ([x, y, z]) => ({ x, y, z });
// Max pointer movement (px) between press and release for it to count as a tap.
const TAP_DISTANCE = 10;

let timeline = null;

// The camera jumps back to its start view with the gate closed,
// then the gate opens while the camera flies up to it along a curve.
function play({ camera, controls }, { duration, side, up, peak }) {
  const { start, portal } = CAMERA_VIEWS;
  timeline?.kill();

  camera.position.set(...start.position);
  controls.target.set(...start.target);
  camera.fov = start.fov;
  camera.updateProjectionMatrix();
  portalOpening.progress = 0;

  // Bezier path: its control point is a point of the straight line (at `peak`, 0 = start, 1 = end),
  // pushed sideways and up. The path bends toward it, by about half the offset.
  const from = new Vector3(...start.position);
  const to = new Vector3(...portal.position);
  const control = from.clone().lerp(to, peak).add(new Vector3(side, up, 0));
  const path = new QuadraticBezierCurve3(from, control, to);
  const travel = { progress: 0 };

  timeline = gsap
    .timeline({ defaults: { duration, ease: "power2.inOut" } })
    .to(portalOpening, { progress: 1 }, 0)
    // getPointAt: progress is a share of the path's length, so the ease alone sets the speed.
    .to(travel, { progress: 1, onUpdate: () => path.getPointAt(travel.progress, camera.position) }, 0)
    .to(controls.target, toXYZ(portal.target), 0)
    .to(camera, { fov: portal.fov, onUpdate: () => camera.updateProjectionMatrix() }, 0);

  // Reduced motion: straight to the end view, no camera flight.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) timeline.progress(1);
}

// A click or a tap on the scene opens the gate, once.
// Debug: a button that replays the opening, and the shape of the camera's path.
export default function Opening() {
  const getThree = useThree((state) => state.get);
  const canvas = useThree((state) => state.gl.domElement);

  const controls = useControls("opening", {
    duration: { value: 2.5, min: 0.5, max: 10, step: 0.1, label: "duration (s)" },
    // Offset of the Bezier control point: sideways (+ = right) and up (+ = higher).
    side: { value: 0.4, min: -5, max: 5, step: 0.05, label: "curve side" },
    up: { value: 0.3, min: -3, max: 3, step: 0.05, label: "curve up" },
    // Where the bend is along the way: lower = curves early, then a straight approach to the gate.
    peak: { value: 0.4, min: 0, max: 1, step: 0.01, label: "curve peak" },
    play: button((getControl) =>
      play(getThree(), {
        duration: getControl("opening.duration"),
        side: getControl("opening.side"),
        up: getControl("opening.up"),
        peak: getControl("opening.peak"),
      }),
    ),
  });

  // Pointer events cover mouse and touch. A press that moves more than a few pixels is a drag
  // (orbit controls), not a tap.
  useEffect(() => {
    let down = null;
    const onDown = (event) => {
      down = { x: event.clientX, y: event.clientY };
    };
    const onUp = (event) => {
      const isTap = down && Math.hypot(event.clientX - down.x, event.clientY - down.y) < TAP_DISTANCE;
      down = null;
      if (isTap && portalOpening.progress === 0) play(getThree(), controls);
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
    };
  }, [canvas, getThree, controls]);

  return null;
}
