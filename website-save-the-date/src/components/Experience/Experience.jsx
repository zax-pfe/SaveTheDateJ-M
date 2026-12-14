import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { button, useControls } from "leva";
import { CAMERA_VIEWS } from "@/data/camera";
import Opening from "@/components/Opening/Opening";
import Background from "@/components/Scene/Background/Background";
import Cloud from "@/components/Scene/Cloud/Cloud";
import Portal from "@/components/Scene/Portal/Portal";
import Ground from "@/components/Scene/Ground/Ground";
import Light from "@/components/Scene/Light/Light";
import Castle from "@/components/Scene/Castle/Castle";
import Mailbox from "@/components/Scene/Mailbox/Mailbox";
import Mirror from "@/components/Scene/Mirror/Mirror";
import MarieJean from "@/components/Scene/MarieJean/MarieJean";
import GrassTuft from "@/components/Scene/GrassTuft/GrassTuft";
import Outline from "@/components/Outline/Outline";

// To add a tuft: add an entry here (variant 1, 2 or 3), it appears at the origin, then move it with its gizmo.
const GRASS_TUFTS = [
  { id: "grass-1", variant: 1 },
  { id: "grass-2", variant: 2 },
  { id: "grass-3", variant: 3 },
];

// Positions live in src/data/scene.json (edited with the gizmos in #debug mode).
export default function Experience() {
  // Debug: logs the current view (camera position + the point it looks at), e.g. to pick animation keyframes.
  const get = useThree((state) => state.get);
  useControls("camera", {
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
      <OrbitControls makeDefault target={CAMERA_VIEWS.start.target} />
      <Opening />
      <color attach="background" args={["#efe3c8"]} />

      <Light />
      <Outline />

      <Background />
      <Ground />
      <Castle />
      <Mailbox />
      <Mirror />
      <MarieJean />
      {GRASS_TUFTS.map(({ id, variant }) => (
        <GrassTuft key={id} id={id} variant={variant} />
      ))}

      <Cloud id="cloud-back" />
      <Cloud id="cloud-mid" />
      <Cloud id="cloud-front" />
      <Portal />
    </>
  );
}
