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

// Gate opening, 0 (closed) → 1 (open). Tweened by GSAP and read every frame by the Portal,
// so it is a plain object: no React re-render per animation frame.
export const portalOpening = { progress: 0 };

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
