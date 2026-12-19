import { useEffect } from "react";
import { useControls } from "leva";
import { Color, MathUtils, PlaneGeometry } from "three";

// White "sticker" outline around the drawings, computed in the shader from the image's alpha
// (the images are not modified). Width is in world units, so every asset gets the same line.

// Room added around the image for the outline (world units). The outline can't be wider.
export const OUTLINE_PADDING = 0.15;

// Shared by every outlined material, driven by the Leva folder below.
const outlineUniforms = {
  uOutlineWidth: { value: 0.03 },
  uOutlineColor: { value: new Color("#ffffff") },
};

// A plane showing its texture, `width` × `height`, with OUTLINE_PADDING added around it.
// The padding's UVs go beyond [0, 1]; the outline shader treats them as transparent.
export function createOutlinedPlane(width, height) {
  const pad = OUTLINE_PADDING;
  const geometry = new PlaneGeometry(width + pad * 2, height + pad * 2);

  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, MathUtils.lerp(-pad / width, 1 + pad / width, uv.getX(i)));
    uv.setY(i, MathUtils.lerp(-pad / height, 1 + pad / height, uv.getY(i)));
  }

  return geometry;
}

// onBeforeCompile for the image's material. textureWidth/textureHeight: world size of the texture.
export function addOutline(shader, textureWidth, textureHeight) {
  shader.uniforms.uOutlineWidth = outlineUniforms.uOutlineWidth;
  shader.uniforms.uOutlineColor = outlineUniforms.uOutlineColor;
  shader.uniforms.uTextureSize = { value: [textureWidth, textureHeight] };

  shader.vertexShader = shader.vertexShader
    .replace("void main() {", "varying vec2 vWorldScale;\nvoid main() {")
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvWorldScale = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));",
    );

  shader.fragmentShader = shader.fragmentShader
    .replace(
      "void main() {",
      /* glsl */ `
      uniform float uOutlineWidth;
      uniform vec3 uOutlineColor;
      uniform vec2 uTextureSize;
      varying vec2 vWorldScale;

      #ifdef USE_MAP
        // Alpha of the image, 0 outside of it (the padding)
        float outlineAlpha(vec2 uv) {
          vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
          return texture2D(map, uv).a * inside.x * inside.y;
        }
      #endif

      void main() {`,
    )
    .replace(
      "#include <map_fragment>",
      /* glsl */ `
      #ifdef USE_MAP
        vec4 sampledDiffuseColor = texture2D(map, vMapUv);
        sampledDiffuseColor.a = outlineAlpha(vMapUv);

        // Outline: is there some drawing within uOutlineWidth (2 rings of 16 samples)?
        float outline = 0.0;
        if (uOutlineWidth > 0.0) {
          vec2 radius = uOutlineWidth / (uTextureSize * vWorldScale);
          for (int i = 0; i < 16; i++) {
            vec2 direction = vec2(cos(float(i) * 0.3927), sin(float(i) * 0.3927));
            outline = max(outline, outlineAlpha(vMapUv + direction * radius));
            outline = max(outline, outlineAlpha(vMapUv + direction * radius * 0.5));
          }
        }

        diffuseColor *= vec4(
          mix(uOutlineColor, sampledDiffuseColor.rgb, sampledDiffuseColor.a),
          max(sampledDiffuseColor.a, outline)
        );
      #endif`,
    );
}

// Leva controls of the outline. Mounted once (in Experience).
export default function Outline() {
  const { width, color } = useControls("outline", {
    width: { value: 0.01, min: 0, max: OUTLINE_PADDING, step: 0.001 },
    color: "#ffffff",
  });

  useEffect(() => {
    outlineUniforms.uOutlineWidth.value = width;
    outlineUniforms.uOutlineColor.value.set(color);
  }, [width, color]);

  return null;
}
