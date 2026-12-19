"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { Leva } from "leva";
import Modal from "@/components/Modal/Modal";
import Loader from "@/components/Loader/Loader";
import Heading from "@/components/Heading/Heading";
import { listenDebugMode, listenDeviceMode, useDebugStore, useExperienceStore } from "@/stores/store";
import styles from "./page.module.scss";

const Canvas = dynamic(() => import("@/components/Canvas/Canvas"), {
  ssr: false,
});

export default function Home() {
  const debug = useDebugStore((state) => state.debug);
  const phase = useExperienceStore((state) => state.phase);

  useEffect(() => listenDeviceMode(), []);
  useEffect(() => listenDebugMode(), []);

  return (
    <main className={styles.page}>
      <Canvas />
      <Heading />
      <Modal />
      {phase === "loading" && <Loader />}
      {/* Debug panel, only visible with #debug in the URL. */}
      <Leva hidden={!debug} />
    </main>
  );
}
