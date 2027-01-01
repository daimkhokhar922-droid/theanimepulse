"use client";

import { useEffect } from "react";
import type { InstallPromptEvent } from "@/lib/pwa-install";

export default function PwaServiceWorker() {
  useEffect(() => {
    const captureInstallPrompt = (event: Event) => {
      event.preventDefault();
      window.__tapInstallPrompt = event as InstallPromptEvent;
      window.dispatchEvent(new Event("tap-install-prompt-available"));
    };
    const clearInstallPrompt = () => {
      window.__tapInstallPrompt = undefined;
      window.dispatchEvent(new Event("tap-app-installed"));
    };

    window.addEventListener("beforeinstallprompt", captureInstallPrompt);
    window.addEventListener("appinstalled", clearInstallPrompt);
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", captureInstallPrompt);
      window.removeEventListener("appinstalled", clearInstallPrompt);
    };
  }, []);

  return null;
}