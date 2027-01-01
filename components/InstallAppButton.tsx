"use client";

import { Download, Plus, Share, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import type { InstallPromptEvent } from "@/lib/pwa-install";

function isAppleMobile() {
  const isAppleDevice = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return isAppleDevice || isIPadOS;
}

export default function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const isIOS = typeof navigator !== "undefined" && isAppleMobile();

  useEffect(() => {
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const updateInstalledState = () => {
      const browserNavigator = navigator as Navigator & { standalone?: boolean };
      setIsInstalled(displayMode.matches || browserNavigator.standalone === true);
    };
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as InstallPromptEvent;
      window.__tapInstallPrompt = promptEvent;
      setInstallPrompt(promptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      window.__tapInstallPrompt = undefined;
      setInstallPrompt(null);
    };
    const updateAvailablePrompt = () => setInstallPrompt(window.__tapInstallPrompt ?? null);

    updateInstalledState();
    updateAvailablePrompt();
    displayMode.addEventListener("change", updateInstalledState);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("tap-install-prompt-available", updateAvailablePrompt);
    return () => {
      displayMode.removeEventListener("change", updateInstalledState);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener("tap-install-prompt-available", updateAvailablePrompt);
    };
  }, []);

  useEffect(() => {
    if (!showInstructions) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowInstructions(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [showInstructions]);

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowInstructions(true);
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") setIsInstalled(true);
      window.__tapInstallPrompt = undefined;
      setInstallPrompt(null);
    } catch {
      window.__tapInstallPrompt = undefined;
      setInstallPrompt(null);
      setShowInstructions(true);
    }
  };

  return <>
    {!isInstalled && <button aria-label="Install The Movies Club" className="install-app-button" onClick={() => void handleInstall()} title="Install app" type="button"><Download aria-hidden="true" size={16} /><span>Install</span></button>}
    {showInstructions && createPortal(
      <div className="install-help-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setShowInstructions(false)}>
        <section aria-labelledby="install-help-title" aria-modal="true" className="install-help-dialog" role="dialog">
          <button aria-label="Close install instructions" className="install-help-close" onClick={() => setShowInstructions(false)} type="button"><X size={18} /></button>
          <span className="install-help-kicker">INSTALL APP</span>
          <h2 id="install-help-title">The Movies Club</h2>
          <p>Keep the site on your home screen and open it in its own app window.</p>
          <ol>
            {isIOS ? <>
              <li><Share aria-hidden="true" size={17} />Tap Share in Safari.</li>
              <li><Plus aria-hidden="true" size={17} />Choose Add to Home Screen.</li>
            </> : <>
              <li>Open your browser menu.</li>
              <li>Choose Install app or Add to Home Screen.</li>
            </>}
          </ol>
          <p className="install-help-note">An internet connection is needed to stream videos.</p>
        </section>
      </div>,
      document.body,
    )}
  </>;
}