import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import Sprite from "@/components/Sprite/Sprite";
import scene from "@/data/scene.json";

// Clouds in the painted sky, in front of the backdrop, at different depths (the far ones look
// smaller, drift slower, and move less when the view turns): one left of the peak, a low wisp
// across the mountain's flank, one up right, and a long flat one far away above the basilica.
// Their starting places: scene.json. speed: how fast each drifts to the right (world units / s).
// Each comes twice, the copy half a loop away and a little higher or lower (dy), so the sky is
// never empty.
const LANES = [
  { id: "cloud-1", url: "/assets/IMG/clouds/cloud_6.png", height: 0.9, speed: 0.07, dy: 0.35 },
  { id: "cloud-2", url: "/assets/IMG/clouds/cloud_3.png", height: 0.69, speed: 0.09, dy: -0.2 },
  { id: "cloud-3", url: "/assets/IMG/clouds/cloud_2.png", height: 0.73, speed: 0.055, dy: -0.3 },
  { id: "cloud-4", url: "/assets/IMG/clouds/cloud_4.png", height: 0.56, speed: 0.04, dy: 0.25 },
];
// Past this x (world units, either side), a cloud is out of sight behind the frame: on the right it
// comes back on the left. bob: a slow rise and fall as it goes (amplitude in world units, period s).
const DRIFT = { limit: 3.8, bob: 0.035, period: [11, 17] };
const CLOUDS = LANES.flatMap((lane) => [
  { ...lane, key: lane.id, dx: 0, dy: 0 },
  { ...lane, key: `${lane.id}-copy`, dx: DRIFT.limit, dy: lane.dy },
]);
const STILL = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Where the cloud is at `time`, as an offset from its place in scene.json.
function drift(group, { id, speed, dx, dy }, index, time) {
  const home = scene[id]?.position ?? [0, 0, 0];
  const span = DRIFT.limit * 2;
  const x = ((((home[0] + dx + time * speed + DRIFT.limit) % span) + span) % span) - DRIFT.limit;
  const period = DRIFT.period[0] + ((DRIFT.period[1] - DRIFT.period[0]) * index) / (CLOUDS.length - 1);
  group.position.set(x - home[0], dy + DRIFT.bob * Math.sin((time / period) * Math.PI * 2 + index * 1.7), 0);
}

// The clouds drift slowly to the right, each at its own pace, forever. Still with reduced motion.
export default function Clouds() {
  const group = useRef(null);

  useFrame(({ clock }) => {
    if (STILL) return;
    group.current.children.forEach((child, index) => drift(child, CLOUDS[index], index, clock.elapsedTime));
  });

  return (
    <group ref={group}>
      {CLOUDS.map(({ key, id, url, height }) => (
        <group key={key}>
          <Sprite id={id} url={url} height={height} outline={false} portal />
        </group>
      ))}
    </group>
  );
}
