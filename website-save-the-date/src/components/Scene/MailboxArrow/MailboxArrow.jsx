import { Html } from "@react-three/drei";
import { useExperienceStore } from "@/stores/store";
import styles from "./style.module.scss";

// Hint inviting to hold the mailbox: « Ouvrez-moi » handwritten, and a pen arrow curving down to
// the box. It writes itself in, the arrow draws, stays, fades out, and again (it never moves).
// HTML over the canvas (drei Html), pinned to a point of the mailbox sprite, so it follows its
// drift. Shown once the scene is in place. With reduced motion: drawn at once, still.

// The arrow's tip, in the mailbox sprite's space (see Scene/MailboxHalo: the box is at
// [-0.017, 0.492]): just above-left of the box.
const TIP = [-0.1, 0.6, 0];

export default function MailboxArrow() {
  const shown = useExperienceStore((state) => state.phase === "intro");
  if (!shown) return null;

  return (
    // Under the HTML of the page (the form's sheet is at z-index 20).
    <Html position={TIP} zIndexRange={[5, 0]} pointerEvents="none">
      <div className={styles.hint} aria-hidden="true">
        <svg className={styles.svg} viewBox="0 0 160 100" width="160" height="100">
          <text className={styles.text} x="2" y="30">
            Ouvrez-moi
          </text>
          <path className={`${styles.stroke} ${styles.arrow}`} pathLength="1" d="M66 40 C 98 42, 132 54, 140 93" />
          <path className={`${styles.stroke} ${styles.head}`} pathLength="1" d="M128 84 L140 94 L147 80" />
        </svg>
      </div>
    </Html>
  );
}
