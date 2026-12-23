// components/NativeBannerAd.tsx
"use client";

import { useEffect, useRef } from "react";

interface NativeBannerAdProps {
  containerId?: string;
  scriptSrc?: string;
  label?: string;
}

export default function NativeBannerAd({
  containerId = "container-da6a9da0e239e1d5553599f9c433f22b",
  scriptSrc = "https://bancadeltempoidea.org/21/da6a9da0e239e1d5553599f9c433f22b",
  label = "SPONSORED",
}: NativeBannerAdProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !scriptSrc || !containerId) return;

    host.innerHTML = "";

    const container = document.createElement("div");
    container.id = containerId;
    host.appendChild(container);

    const script = document.createElement("script");
    script.async = true;
    script.fetchPriority = "high";
    script.setAttribute("data-cfasync", "false");
    script.src = scriptSrc;
    host.appendChild(script);

    return () => {
      host.innerHTML = "";
    };
  }, [containerId, scriptSrc]);

  return (
    <section aria-label="Sponsored content" className="native-ad-wrap">
      <span className="native-ad-label">{label}</span>
      <div className="native-ad-slot" ref={hostRef} />
    </section>
  );
}