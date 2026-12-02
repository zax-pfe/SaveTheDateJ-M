import { useEffect, useRef } from "react";
import { folder, useControls } from "leva";
import { MathUtils } from "three";
import DebugPivot from "@/components/DebugPivot/DebugPivot";
import ShadowCatcher from "@/components/ShadowCatcher/ShadowCatcher";
import { bendGround } from "./shaders";

const SIZE = 40;
// Grid resolution (across, depth), so the slope and the curve bend smoothly.
const SEGMENTS = [100, 200];

export default function Ground() {
  const controls = useControls("ground", {
    slope: folder({
      // Average slope; positive goes down toward the back.
      angle: { value: -5.5, min: -60, max: 60, step: 0.5, label: "angle (°)" },
      // Depth where the slope begins, from the ground's center (negative = toward the camera).
      start: { value: -4.5, min: -20, max: 20, step: 0.1 },
      length: { value: 24.6, min: 0.1, max: 40, step: 0.1 },
      easeStart: { value: 0.61, min: 0, max: 1, step: 0.01, label: "ease start" },
      easeEnd: { value: 0.34, min: 0, max: 1, step: 0.01, label: "ease end" },
    }),
    curve: folder({
      // How much lower the sides are at `width` from the crown (negative = a "u" instead of an "n").
      curveDrop: { value: 0.49, min: -5, max: 5, step: 0.01, label: "drop" },
      curveWidth: { value: 5.5, min: 0.5, max: 20, step: 0.1, label: "width" },
      // Flat top on each side of the center before the sides start to fall.
      curveFlat: { value: 1.3, min: 0, max: 10, step: 0.1, label: "flat top" },
      // 1 = straight sides, 2 = round, higher = flatter top and steeper sides.
      curveShape: { value: 1.6, min: 0.5, max: 6, step: 0.1, label: "shape" },
    }),
  });

  // Shared by the ground and its shadow catcher, so both bend the same way.
  const uniforms = useRef({
    uSlopeStart: { value: 0 },
    uSlopeLength: { value: 1 },
    uSlopeDrop: { value: 0 },
    uSlopeEaseStart: { value: 0 },
    uSlopeEaseEnd: { value: 0 },
    uCurveDrop: { value: 0 },
    uCurveWidth: { value: 1 },
    uCurveFlat: { value: 0 },
    uCurveShape: { value: 2 },
  });

  useEffect(() => {
    const u = uniforms.current;
    u.uSlopeStart.value = controls.start;
    u.uSlopeLength.value = controls.length;
    u.uSlopeDrop.value = Math.tan(MathUtils.degToRad(controls.angle)) * controls.length;
    u.uSlopeEaseStart.value = controls.easeStart;
    u.uSlopeEaseEnd.value = controls.easeEnd;
    u.uCurveDrop.value = controls.curveDrop;
    u.uCurveWidth.value = controls.curveWidth;
    u.uCurveFlat.value = controls.curveFlat;
    u.uCurveShape.value = controls.curveShape;
  }, [controls]);

  const bend = (shader) => bendGround(shader, uniforms.current);

  return (
    <DebugPivot id="ground">
      <group rotation-x={-Math.PI / 2}>
        <mesh>
          <planeGeometry args={[SIZE, SIZE, ...SEGMENTS]} />
          <meshLambertMaterial color="#8aa870" onBeforeCompile={bend} />
        </mesh>
        <ShadowCatcher width={SIZE} height={SIZE} segments={SEGMENTS} onBeforeCompile={bend} position-z={0.01} />
      </group>
    </DebugPivot>
  );
}
