import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { button, useControls } from "leva";
import { CAMERA_VIEWS } from "@/data/camera";
import { useDebugStore } from "@/stores/store";
import Outline from "@/components/Outline/Outline";
import Paper from "@/components/Scene/Paper/Paper";
import ShadowWall from "@/components/Scene/ShadowWall/ShadowWall";
import Mirror from "@/components/Scene/Mirror/Mirror";
import MarieJean from "@/components/Scene/MarieJean/MarieJean";
import Mailbox from "@/components/Scene/Mailbox/Mailbox";
import HeadingRule from "@/components/Scene/HeadingRule/HeadingRule";
import Portal from "@/components/Scene/Portal/Portal";
import Particles from "@/components/Scene/Particles/Particles";
import PostProcessing from "@/components/PostProcessing/PostProcessing";

// Positions live in src/data/scene.json (edited with the gizmos in #debug mode).
export default function Experience() {
  // Debug: logs the current view (camera position + the point it looks at), e.g. to pick animation keyframes.
  const get = useThree((state) => state.get);
  const orbit = useDebugStore((state) => state.orbit);

  // The camera looks at its target. R3F aims a new camera at the origin (down at the scene), and
  // the orbit controls, which used to aim it at their target every frame, are disabled.
  useEffect(() => {
    get().camera.lookAt(...CAMERA_VIEWS.start.target);
  }, [get]);
  useControls("camera", {
    orbit: {
      value: false,
      label: "orbit controls",
      onChange: (value) => useDebugStore.setState({ orbit: value }),
    },
    fov: {
      value: CAMERA_VIEWS.start.fov,
      min: 10,
      max: 120,
      step: 0.5,
      onChange: (value) => {
        const { camera } = get();
        camera.fov = value;
        camera.updateProjectionMatrix();
      },
    },
    log: button(() => {
      const { camera, controls } = get();
      const round = (vector) => vector.toArray().map((value) => Math.round(value * 1000) / 1000);
      console.log(
        "camera",
        JSON.stringify({ position: round(camera.position), target: round(controls.target), fov: camera.fov }),
      );
    }),
  });

  return (
    <>
      {/* On from the debug panel ("camera" folder); its target is also used by the camera log. */}
      <OrbitControls makeDefault enabled={orbit} target={CAMERA_VIEWS.start.target} />
      <Paper />
      {/* The sprites are lit (Lambert): an ambient light of π shows the images' own colors. */}
      <ambientLight intensity={Math.PI} />
      <Outline />
      <ShadowWall />

      <HeadingRule />
      <Portal />
      <Mirror />
      <MarieJean />
      <Mailbox />
      <Particles />

      <PostProcessing />
    </>
  );
}
