import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { HalfFloatType, WebGLRenderTarget } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { FilmPass } from "three/examples/jsm/postprocessing/FilmPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { useControls } from "leva";

// Film grain over the whole 3D render (not the HTML text on top), with three's FilmPass.
// The grain is static: its time never moves, so it stays fixed on the screen like paper.
export default function PostProcessing() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const passes = useRef(null);

  const { intensity, grayscale } = useControls("post-processing", {
    intensity: { value: 0.25, min: 0, max: 1, step: 0.01, label: "grain intensity" },
    grayscale: { value: false, label: "grain grayscale" },
  });

  useEffect(() => {
    // 4 samples of antialiasing for the sprites' edges (the composer has none by default).
    // Stencil buffer: the mirror's glass masks the portal scene with it (src/data/portal.js).
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4, stencilBuffer: true });
    const composer = new EffectComposer(gl, target);
    const film = new FilmPass();
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(film);
    // Back to the screen's color space (sRGB), as the renderer does without a composer.
    composer.addPass(new OutputPass());
    passes.current = { composer, film };

    return () => {
      composer.dispose();
      passes.current = null;
    };
  }, [gl, scene, camera]);

  useEffect(() => {
    passes.current.composer.setPixelRatio(gl.getPixelRatio());
    passes.current.composer.setSize(size.width, size.height);
  }, [gl, scene, camera, size]);

  useEffect(() => {
    passes.current.film.uniforms.intensity.value = intensity;
    passes.current.film.uniforms.grayscale.value = grayscale;
  }, [gl, scene, camera, intensity, grayscale]);

  // Priority 1: R3F stops rendering the scene itself, the composer does it.
  // Delta 0: the grain's time stays at 0, so the grain doesn't move.
  useFrame(() => passes.current?.composer.render(0), 1);

  return null;
}
