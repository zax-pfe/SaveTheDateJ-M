import Sprite from "@/components/Sprite/Sprite";

// A tuft of grass drawn on a plane (not to be confused with Grass, the shader grass field).
// variant: 1, 2 or 3 (grass_1.png / grass_2.png / grass_3.png).
export default function GrassTuft({ id, variant = 1 }) {
  return <Sprite id={id} url={`/assets/img-nico/grass_${variant}.png`} height={0.6} castShadow />;
}
