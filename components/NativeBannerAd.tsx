"use client";

import { useEffect, useRef } from "react";

const CONTAINER_ID = "container-da6a9da0e239e1d5553599f9c433f22b";
const SCRIPT_SRC =
  "https://bancadeltempoidea.org/21/da6a9da0e239e1d5553599f9c433f22b";

interface NativeBannerAdProps {
  label?: string;
}

export default function NativeBannerAd({ label = "SPONSORED" }: NativeBannerAdProps) {
  const slotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;

    if (!document.getElementById(CONTAINER_ID)) {
      const div = document.createElement("div");
      div.id = CONTAINER_ID;
      slot.appendChild(div);
    }

    const existingScript = document.querySelector(
      `script[data-native-banner="${CONTAINER_ID}"]`,
    );
    if (existingScript) return;

    const script = document.createElement("script");
    script.async = true;
    script.fetchPriority = "high";
    script.setAttribute("data-cfasync", "false");
    script.setAttribute("data-native-banner", CONTAINER_ID);
    script.src = SCRIPT_SRC;
    document.body.appendChild(script);
  }, []);

  return (
    <section aria-label="Sponsored content" className="native-ad-wrap">
      <span className="native-ad-label">{label}</span>
      <div className="native-ad-slot" ref={slotRef} />
    </section>
  );
}