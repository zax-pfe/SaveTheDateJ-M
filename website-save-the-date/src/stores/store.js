import { create } from "zustand";

// Debug mode: on when the URL ends with #debug (debug panel + gizmos).
// orbit: orbit controls on (debug panel, "camera" folder); the portal's slide is then off.
export const useDebugStore = create(() => ({
  debug: false,
  orbit: false,
}));

// Slide of the portal's view (-1..1 on x and y), eased. Written every frame by the Portal, read by
// the mirror's reflection: a plain object, no React re-render per frame.
export const portalView = { x: 0, y: 0 };

// Step of the experience: "loading" (fake loader) → "intro".
export const useExperienceStore = create(() => ({
  phase: "loading",
}));

export function listenDebugMode() {
  const update = () =>
    useDebugStore.setState({ debug: window.location.hash === "#debug" });

  update();
  window.addEventListener("hashchange", update);

  return () => window.removeEventListener("hashchange", update);
}
