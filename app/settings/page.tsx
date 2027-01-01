"use client";

import { useEffect, useState } from "react";
import InstallAppButton from "@/components/InstallAppButton";
import SiteFrame from "@/components/SiteFrame";

interface DisplaySettings {
  lowLight: boolean;
  highContrast: boolean;
  autoplay: boolean;
}

const initialSettings: DisplaySettings = { lowLight: false, highContrast: false, autoplay: true };

export default function SettingsPage() {
  const [settings, setSettings] = useState(initialSettings);

  useEffect(() => {
    try {
      const root = document.documentElement;
      const read = (key: string) => localStorage.getItem(key) === "true";
      const next = {
        lowLight: read("tap:data-low-light"),
        highContrast: read("tap:data-high-contrast"),
        autoplay: localStorage.getItem("streamo:auto-next") !== "off",
      };
      setSettings(next);
      root.setAttribute("data-low-light", String(next.lowLight));
      root.setAttribute("data-high-contrast", String(next.highContrast));
    } catch {
      return;
    }
  }, []);

  const toggle = (key: keyof DisplaySettings) => {
    setSettings((current) => {
      const next = { ...current, [key]: !current[key] };
      if (key === "autoplay") {
        try {
          localStorage.setItem("streamo:auto-next", next.autoplay ? "on" : "off");
        } catch {
          return current;
        }
      } else {
        const attribute = key === "lowLight" ? "data-low-light" : "data-high-contrast";
        document.documentElement.setAttribute(attribute, String(next[key]));
        try {
          localStorage.setItem(`tap:${attribute}`, String(next[key]));
        } catch {
          return current;
        }
      }
      return next;
    });
  };

  return (
    <SiteFrame>
      <main className="settings-page">
        <header className="catalog-heading"><span className="section-kicker">THE MOVIES CLUB / PREFERENCES</span><h1>Settings</h1><p>Manage this device's display and playback preferences.</p></header>
        <section className="settings-group" aria-label="Display and playback settings">
          <h2>Display</h2>
          <label className="settings-toggle"><span><b>Reduced brightness</b><small>Lower the overall interface intensity.</small></span><input checked={settings.lowLight} onChange={() => toggle("lowLight")} role="switch" type="checkbox" /></label>
          <label className="settings-toggle"><span><b>High contrast</b><small>Strengthen text and border contrast.</small></span><input checked={settings.highContrast} onChange={() => toggle("highContrast")} role="switch" type="checkbox" /></label>
          <h2>Playback</h2>
          <label className="settings-toggle"><span><b>Autoplay next episode</b><small>Continue to the next available episode.</small></span><input checked={settings.autoplay} onChange={() => toggle("autoplay")} role="switch" type="checkbox" /></label>
          <div className="settings-install"><div><b>Install The Movies Club</b><small>Available when this browser supports installation.</small></div><InstallAppButton /></div>
        </section>
      </main>
    </SiteFrame>
  );
}