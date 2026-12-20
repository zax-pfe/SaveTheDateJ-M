"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { Leva } from "leva";
import Modal from "@/components/Modal/Modal";
import GuestForm from "@/components/GuestForm/GuestForm";
import Loader from "@/components/Loader/Loader";
import Music from "@/components/Music/Music";
import Heading from "@/components/Heading/Heading";
import { listenDebugMode, useDebugStore, useExperienceStore } from "@/stores/store";
import styles from "./page.module.scss";

const Canvas = dynamic(() => import("@/components/Canvas/Canvas"), {
  ssr: false,
});

export default function Home() {
  const debug = useDebugStore((state) => state.debug);
  const phase = useExperienceStore((state) => state.phase);
  const form = useExperienceStore((state) => state.form);
  const closeForm = () => useExperienceStore.setState({ form: false });

  useEffect(() => listenDebugMode(), []);

  return (
    <main className={styles.page}>
      <Canvas />
      <Heading />
      <Modal open={form} onClose={closeForm} label="Le faire-part : vos coordonnées">
        <GuestForm onClose={closeForm} />
      </Modal>
      <Music />
      {phase !== "intro" && <Loader />}
      {/* Debug panel, only visible with #debug in the URL. */}
      <Leva hidden={!debug} />
    </main>
  );
}
