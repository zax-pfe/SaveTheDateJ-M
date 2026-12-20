import { create } from "zustand";

// Debug mode: on when the URL ends with #debug (debug panel + gizmos).
// orbit: orbit controls on (debug panel, "camera" folder); the portal's slide is then off.
export const useDebugStore = create(() => ({
  debug: false,
  orbit: false,
}));

// Slide of the portal's view (-1..1 on x and y), eased. Written every frame by the Portal, read by
// the mirror (tilt, reflection) and the foreground (couple, mailbox): a plain object, no React re-render per frame.
export const portalView = { x: 0, y: 0 };

// Step of the experience: "loading" (loader) → "entering" ("Entrer" clicked, the loader fades out,
// the scene starts arriving) → "intro" (loader gone).
// form: the address form is open (hold on the mailbox).
// montmartre: the Montmartre polaroid is open (hold on the basilica, in the mirror).
// couple: the couple's polaroid is open (hold on the couple).
export const useExperienceStore = create(() => ({
  phase: "loading",
  form: false,
  montmartre: false,
  couple: false,
}));

export function listenDebugMode() {
  const update = () =>
    useDebugStore.setState({ debug: window.location.hash === "#debug" });

  update();
  window.addEventListener("hashchange", update);

  return () => window.removeEventListener("hashchange", update);
}
