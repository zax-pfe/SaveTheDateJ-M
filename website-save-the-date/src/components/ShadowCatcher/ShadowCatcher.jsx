import { useControls } from "leva";

// Invisible plane that only shows the shadows it receives, laid over a flat-colored surface.
// The intensity is shared by every catcher, set in the "light" folder of the debug panel.
// `segments` ([across, along]) and `onBeforeCompile` let it follow a surface bent in a shader (the ground).
export default function ShadowCatcher({ width, height, segments = [1, 1], onBeforeCompile, ...props }) {
  const { shadowOpacity } = useControls("light", {
    shadowOpacity: { value: 0.3, min: 0, max: 1, step: 0.01, label: "shadow intensity" },
  });

  return (
    <mesh receiveShadow {...props}>
      <planeGeometry args={[width, height, ...segments]} />
      <shadowMaterial opacity={shadowOpacity} onBeforeCompile={onBeforeCompile} />
    </mesh>
  );
}
