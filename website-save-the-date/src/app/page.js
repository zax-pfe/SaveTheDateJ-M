"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { Leva } from "leva";
import Modal from "@/components/Modal/Modal";
import GuestForm from "@/components/GuestForm/GuestForm";
import Loader from "@/components/Loader/Loader";
import Music from "@/components/Music/Music";
import HoldGauge from "@/components/HoldGauge/HoldGauge";
import Polaroid from "@/components/Polaroid/Polaroid";
import Heading from "@/components/Heading/Heading";
import { listenDebugMode, useDebugStore, useExperienceStore } from "@/stores/store";
import styles from "./page.module.scss";

// A long press opens no browser menu (Android; on iOS see globals.scss), except in the form's
// fields (paste).
function preventMenu(event) {
  if (event.target.closest?.("input")) return;
  event.preventDefault();
}

const Canvas = dynamic(() => import("@/components/Canvas/Canvas"), {
  ssr: false,
});

export default function Home() {
  const debug = useDebugStore((state) => state.debug);
  const phase = useExperienceStore((state) => state.phase);
  const form = useExperienceStore((state) => state.form);
  const montmartre = useExperienceStore((state) => state.montmartre);
  const couple = useExperienceStore((state) => state.couple);
  const closeForm = () => useExperienceStore.setState({ form: false });
  const closeMontmartre = () => useExperienceStore.setState({ montmartre: false });
  const closeCouple = () => useExperienceStore.setState({ couple: false });

  useEffect(() => listenDebugMode(), []);
  useEffect(() => {
    window.addEventListener("contextmenu", preventMenu);
    return () => window.removeEventListener("contextmenu", preventMenu);
  }, []);

  return (
    <main className={styles.page}>
      <Canvas />
      <Heading />
      <Modal open={form} onClose={closeForm} label="Le faire-part : vos coordonnées">
        <GuestForm onClose={closeForm} />
      </Modal>
      <Polaroid
        open={montmartre}
        onClose={closeMontmartre}
        label="Montmartre"
        src="/assets/IMG/Modals/montMartre.jpeg"
        alt="Montmartre"
      />
      <Polaroid
        open={couple}
        onClose={closeCouple}
        label="Marie et Jean"
        src="/assets/IMG/Modals/LDC.jpeg"
        alt="Marie et Jean"
      />
      <HoldGauge />
      <Music />
      {phase !== "intro" && <Loader />}
      {/* Debug panel, only visible with #debug in the URL. */}
      <Leva hidden={!debug} />
    </main>
  );
}
