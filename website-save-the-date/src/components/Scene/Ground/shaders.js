// Ground shape, injected into three's own materials (Lambert ground + shadow catcher),
// so lighting and shadows keep working on the bent surface.
// Plane local space: x = across, y = depth (toward the back once the plane lies down), z = up.

const ground = /* glsl */ `
  uniform float uSlopeStart;
  uniform float uSlopeLength;
  uniform float uSlopeDrop;
  uniform float uSlopeEaseStart;
  uniform float uSlopeEaseEnd;
  uniform float uCurveDrop;
  uniform float uCurveWidth;
  uniform float uCurveFlat;
  uniform float uCurveShape;

  // Along the depth: flat, then the slope, then flat again, uSlopeDrop lower.
  // The slope is a cubic Bezier from 0 to 1: straight when both eases are 0,
  // flattening at the start / end as uSlopeEaseStart / uSlopeEaseEnd grow (S-curve when both are 1).
  float slopeHeight(float depth) {
    float t = clamp((depth - uSlopeStart) / uSlopeLength, 0.0, 1.0);
    float s = 1.0 - t;
    float p1 = (1.0 - uSlopeEaseStart) / 3.0;
    float p2 = 1.0 - (1.0 - uSlopeEaseEnd) / 3.0;
    return -uSlopeDrop * (3.0 * s * s * t * p1 + 3.0 * s * t * t * p2 + t * t * t);
  }

  // Across (an "n" seen from the front): a flat crown uCurveFlat wide on each side of the center,
  // then both sides fall, uCurveDrop lower at uCurveWidth from the crown, and keep falling beyond.
  // uCurveShape: 1 = straight sides, 2 = round, higher = flatter crown and steeper sides.
  float curveHeight(float across) {
    float d = max(abs(across) - uCurveFlat, 0.0) / uCurveWidth;
    return -uCurveDrop * pow(d, uCurveShape);
  }

  float groundHeight(vec2 p) {
    return slopeHeight(p.y) + curveHeight(p.x);
  }

  // Normal of the bent plane, from the height's derivatives (for the lighting).
  vec3 groundNormal(vec2 p) {
    float e = 0.01;
    float dx = (groundHeight(p + vec2(e, 0.0)) - groundHeight(p - vec2(e, 0.0))) / (2.0 * e);
    float dy = (groundHeight(p + vec2(0.0, e)) - groundHeight(p - vec2(0.0, e))) / (2.0 * e);
    return normalize(vec3(-dx, -dy, 1.0));
  }
`;

// For a material's onBeforeCompile. `uniforms` is shared, so updating its values bends every patched material.
export function bendGround(shader, uniforms) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${ground}`)
    .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = groundNormal(position.xy);")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z += groundHeight(position.xy);");
}
