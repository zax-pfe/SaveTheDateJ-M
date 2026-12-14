import { useControls } from "leva";

// Invisible surface that only shows the shadows it receives, laid over a flat-colored one:
// a plane (`width` × `height`) or the covered surface's own `geometry`.
// The intensity is shared by every catcher, set in the "light" folder of the debug panel.
export default function ShadowCatcher({ width, height, geometry, ...props }) {
  const { shadowOpacity } = useControls("light", {
    shadowOpacity: { value: 0.3, min: 0, max: 1, step: 0.01, label: "shadow intensity" },
  });

  return (
    <mesh receiveShadow geometry={geometry} {...props}>
      {!geometry && <planeGeometry args={[width, height]} />}
      {/* polygonOffset: drawn just in front of the surface it covers, without z-fighting. */}
      <shadowMaterial opacity={shadowOpacity} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
    </mesh>
  );
}
