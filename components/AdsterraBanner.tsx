"use client";

import { useEffect, useRef } from "react";

const BANNER_SRC =
  "https://bancadeltempoidea.org/22/2c683311b5be56d590eb6f78a171771c";

export default function AdsterraBanner() {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    wrapper.innerHTML = "";

    const options = document.createElement("script");
    options.text = "window.atOptions = { key: '2c683311b5be56d590eb6f78a171771c', format: 'iframe', height: 90, width: 728, params: {} };";
    wrapper.appendChild(options);

    const script = document.createElement("script");
    script.setAttribute("data-cfasync", "false");
    script.src = BANNER_SRC;
    wrapper.appendChild(script);

    return () => {
      wrapper.innerHTML = "";
    };
  }, []);

  return <div ref={wrapperRef} className="display-ad-slot" />;
}