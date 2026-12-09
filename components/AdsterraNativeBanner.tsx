"use client";

import { useEffect, useRef } from "react";

interface AdsterraNativeBannerProps {
  className?: string;
}

const NATIVE_BANNER_SRC =
  "https://bauval.org/21/4535bf07e890f898672a18a2ceefa26d";
const NATIVE_BANNER_CONTAINER_ID =
  "container-4535bf07e890f898672a18a2ceefa26d";

export default function AdsterraNativeBanner({
  className = "",
}: AdsterraNativeBannerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    wrapper.innerHTML = "";

    const adSlot = document.createElement("div");
    adSlot.id = NATIVE_BANNER_CONTAINER_ID;
    wrapper.appendChild(adSlot);

    const script = document.createElement("script");
    script.async = true;
    script.setAttribute("fetchpriority", "high");
    script.setAttribute("data-cfasync", "false");
    script.src = NATIVE_BANNER_SRC;

    wrapper.appendChild(script);

    return () => {
      wrapper.innerHTML = "";
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className={`w-full flex justify-center items-center my-4 min-h-[90px] ${className}`}
    />
  );
}
