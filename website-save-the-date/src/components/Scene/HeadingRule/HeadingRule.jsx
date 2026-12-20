import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3 } from "three";

// Depth of the rule: just behind the mirror (z -0.5), so the mirror hides it.
const RULE_Z = -0.6;
// Same color as the title text (Heading/style.module.scss).
const RULE_COLOR = "#3b3730";

const ray = new Vector3();
const left = new Vector3();
const right = new Vector3();
const below = new Vector3();
// The title box is measured every this many frames (measuring reads the page's layout).
const MEASURE_EVERY = 15;

// Point of the plane z = RULE_Z under the screen point (x, y) of the canvas (CSS px).
function screenToWorld(x, y, rect, camera, target) {
  ray.set((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1, 0.5).unproject(camera);
  ray.sub(camera.position).normalize();
  return target.copy(camera.position).addScaledVector(ray, (RULE_Z - camera.position.z) / ray.z);
}

// The rule under the editorial title, as a thin plane behind the mirror. Not placed from
// scene.json like the other elements (no DebugPivot): every frame it lines up on the invisible
// #heading-rule box of the HTML title (measured a few times a second), so it stays exactly under
// the text on any screen.
// Hidden when the title has no rule (other layouts).
export default function HeadingRule() {
  const mesh = useRef(null);
  const canvas = useThree((state) => state.gl.domElement);
  // Last measures, boxes: { rect, box } (null: no title rule); frame: frames since.
  const measure = useRef({ boxes: null, frame: MEASURE_EVERY });

  useFrame(({ camera }) => {
    if (++measure.current.frame >= MEASURE_EVERY) {
      const anchor = document.getElementById("heading-rule");
      measure.current.frame = 0;
      measure.current.boxes = anchor && { rect: canvas.getBoundingClientRect(), box: anchor.getBoundingClientRect() };
    }
    const { boxes } = measure.current;
    mesh.current.visible = Boolean(boxes);
    if (!boxes) return;

    const { rect, box } = boxes;
    const x0 = box.left - rect.left;
    const x1 = box.right - rect.left;
    // Middle of the box's height: the rule's axis.
    const y = box.top - rect.top + box.height / 2;

    screenToWorld(x0, y, rect, camera, left);
    screenToWorld(x1, y, rect, camera, right);
    // One box height lower (1 CSS px), for the rule's thickness.
    screenToWorld(x0, y + box.height, rect, camera, below);

    // From the left end to the right end. When the camera is turned (orbit controls), the
    // two ends are no longer at the same height: the plane is tilted to join them.
    mesh.current.position.set((left.x + right.x) / 2, (left.y + right.y) / 2, RULE_Z);
    mesh.current.rotation.z = Math.atan2(right.y - left.y, right.x - left.x);
    mesh.current.scale.set(left.distanceTo(right), left.distanceTo(below), 1);
  });

  return (
    <mesh ref={mesh}>
      <planeGeometry />
      <meshBasicMaterial color={RULE_COLOR} />
    </mesh>
  );
}
