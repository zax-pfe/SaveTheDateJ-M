import { useControls } from "leva";
import styles from "./style.module.scss";

// Venue and date at the top of the screen, above the mirror. Not animated: it is already there,
// under the loader, and shows when the loader fades out.
// Debug: the "composition" folder switches between the layouts of the mockups.
export default function Heading() {
  const { layout } = useControls("composition", {
    layout: { value: "editorial", options: ["centered", "editorial", "script"] },
  });

  if (layout === "editorial") {
    // Venue on the left, date on the right, a thin rule under both. The rule is drawn in the 3D
    // scene, behind the mirror (Scene/HeadingRule): this one stays invisible and only marks its place.
    return (
      <h1 className={`${styles.heading} ${styles.editorial}`}>
        <span className={styles.editorialVenue}>
          <span>Château de</span>
          <span className={styles.italic}>Villersexel</span>
        </span>
        <span className={styles.editorialDate}>
          <span>03.06</span>
          <span>2028</span>
        </span>
        <span id="heading-rule" className={styles.rule} aria-hidden="true" />
      </h1>
    );
  }

  if (layout === "script") {
    // As centered, with the venue in a script font and the date between two short rules.
    return (
      <h1 className={`${styles.heading} ${styles.centered}`}>
        <span className={styles.kicker}>Château de</span>
        <span className={styles.scriptVenue}>Villersexel</span>
        <span className={styles.ruledDate}>3 juin 2028</span>
      </h1>
    );
  }

  return (
    <h1 className={`${styles.heading} ${styles.centered}`}>
      <span className={styles.kicker}>Château de</span>
      <span className={styles.venue}>Villersexel</span>
      <span className={styles.date}>03 · 06 · 2028</span>
    </h1>
  );
}
