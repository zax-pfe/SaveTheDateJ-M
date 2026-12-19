import { PCFShadowMap } from "three";
import { Canvas as FiberCanvas } from "@react-three/fiber";
import Experience from "@/components/Experience/Experience";
import { CAMERA_VIEWS } from "@/data/camera";
import styles from "./style.module.scss";

// Default R3F WebGL renderer for now (drei gizmos work). Switch to WebGPURenderer
// when starting TSL shaders: see CLAUDE.md.
export default function Canvas() {
  return (
    <div className={styles.canvas}>
      <FiberCanvas
        dpr={[1, 1.5]}
        flat
        // Not `shadows`: R3F's default PCFSoftShadowMap was removed from three and logs a warning.
        shadows={{ type: PCFShadowMap }}
        camera={{ position: CAMERA_VIEWS.start.position, fov: CAMERA_VIEWS.start.fov, near: 0.1, far: 100 }}
      >
        <Experience />
      </FiberCanvas>
    </div>
  );
}
