// Stencil value written by the mirror's glass (Scene/Mirror). Everything of the portal scene
// (Scene/Portal) is drawn only where the stencil holds it: inside the glass, not beside the mirror.
export const PORTAL_STENCIL = 1;

// Slide of the foreground (the couple and the mailbox) at full slide of the portal's view, in world
// units: [x, y]. Opposite to the portal's layers, as the nearest layer of a parallax.
export const FOREGROUND_DRIFT = [0.05, 0.035];
