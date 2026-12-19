import { create } from "zustand";

export const DEVICE_BREAKPOINTS = {
  phone: 750,
  m: 1300,
  l: 1920,
};

export const useDeviceStore = create(() => ({
  deviceMode: null,
}));

// Debug mode: on when the URL ends with #debug (debug panel + gizmos).
export const useDebugStore = create(() => ({
  debug: false,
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

export function listenDeviceMode() {
  const queries = Object.entries(DEVICE_BREAKPOINTS).map(([mode, width]) => ({
    mode,
    media: window.matchMedia(`(max-width: ${width}px)`),
  }));

  const update = () => {
    const match = queries.find(({ media }) => media.matches);

    useDeviceStore.setState({
      deviceMode: match ? match.mode : "xl",
    });
  };

  update();

  queries.forEach(({ media }) => media.addEventListener("change", update));

  return () =>
    queries.forEach(({ media }) => media.removeEventListener("change", update));
}
