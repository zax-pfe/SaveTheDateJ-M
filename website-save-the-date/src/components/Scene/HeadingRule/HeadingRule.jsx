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

// Point of the plane z = RULE_Z under the screen point (x, y) of the canvas (CSS px).
function screenToWorld(x, y, rect, camera, target) {
  ray.set((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1, 0.5).unproject(camera);
  ray.sub(camera.position).normalize();
  return target.copy(camera.position).addScaledVector(ray, (RULE_Z - camera.position.z) / ray.z);
}

// The rule under the editorial title, as a thin plane behind the mirror. Not placed from
// scene.json like the other elements (no DebugPivot): every frame it lines up on the invisible
// #heading-rule box of the HTML title, so it stays exactly under the text on any screen.
// Hidden when the title has no rule (other layouts).
export default function HeadingRule() {
  const mesh = useRef(null);
  const canvas = useThree((state) => state.gl.domElement);

  useFrame(({ camera }) => {
    const anchor = document.getElementById("heading-rule");
    mesh.current.visible = Boolean(anchor);
    if (!anchor) return;

    const rect = canvas.getBoundingClientRect();
    const box = anchor.getBoundingClientRect();
    const x0 = box.left - rect.left;
    const x1 = box.right - rect.left;
    const y = box.top - rect.top;

    screenToWorld(x0, y, rect, camera, left);
    screenToWorld(x1, y, rect, camera, right);
    // One CSS pixel lower, for the rule's thickness.
    screenToWorld(x0, y + box.height, rect, camera, below);

    const thickness = left.y - below.y;
    mesh.current.position.set((left.x + right.x) / 2, left.y - thickness / 2, RULE_Z);
    mesh.current.scale.set(right.x - left.x, thickness, 1);
  });

  return (
    <mesh ref={mesh}>
      <planeGeometry />
      <meshBasicMaterial color={RULE_COLOR} />
    </mesh>
  );
}
