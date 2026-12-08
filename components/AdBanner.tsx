"use client";

import { useEffect, useRef } from "react";

const AD_KEY = "4535bf07e890f898672a18a2ceefa26d";
const AD_SCRIPT_SRC = `https://bauval.org/21/${AD_KEY}`;
const AD_CONTAINER_ID = `container-${AD_KEY}`;

/**
 * Native ad banner. The ad network script fills the container with this
 * exact ID, so only one banner can be on a page at a time. The script is
 * injected on mount (and removed on unmount) so the ad loads again after
 * client-side navigation between pages.
 */
export default function AdBanner() {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const script = document.createElement("script");
    script.async = true;
    script.src = AD_SCRIPT_SRC;
    script.setAttribute("fetchpriority", "high");
    script.setAttribute("data-cfasync", "false");
    wrapper.appendChild(script);

    return () => {
      script.remove();
      const container = document.getElementById(AD_CONTAINER_ID);
      if (container) container.innerHTML = "";
    };
  }, []);

  return (
    <div className="ad-banner" ref={wrapperRef}>
      <div id={AD_CONTAINER_ID} />
    </div>
  );
}
