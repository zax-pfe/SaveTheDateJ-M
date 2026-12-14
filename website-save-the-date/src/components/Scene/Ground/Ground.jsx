import { useGLTF } from "@react-three/drei";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import ShadowCatcher from "@/components/ShadowCatcher/ShadowCatcher";

const URL = "/assets/3D/groundEXp.glb";

// Ground modeled in Blender: a flat stage with a slope down toward the camera.
// The file has no material, so it gets the scene's lit flat color, with a shadow catcher on top.
export default function Ground() {
  const { nodes } = useGLTF(URL);
  const geometry = nodes.Plane.geometry;

  return (
    <DebugPivot id="ground">
      <mesh geometry={geometry}>
        <meshLambertMaterial color="#8aa870" />
      </mesh>
      <ShadowCatcher geometry={geometry} />
    </DebugPivot>
  );
}

useGLTF.preload(URL);
