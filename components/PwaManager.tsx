"use client";

import React, { useEffect, useState } from "react";
import { Download, RefreshCw, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "aagami_pwa_install_dismissed_v1";

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(true); // default hidden until verified not installed
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [updatingBanner, setUpdatingBanner] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Detect if already running as an installed app (Mobile or Laptop)
    const checkInstalled = async (): Promise<boolean> => {
      const standaloneMedia =
        window.matchMedia?.("(display-mode: standalone)").matches ||
        window.matchMedia?.("(display-mode: window-controls-overlay)").matches;
      const iosStandalone =
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;

      if (standaloneMedia || iosStandalone) {
        return true;
      }

      // Check Chromium getInstalledRelatedApps if supported
      const navWithRelated = window.navigator as unknown as {
        getInstalledRelatedApps?: () => Promise<Array<{ platform: string }>>;
      };
      if (typeof navWithRelated.getInstalledRelatedApps === "function") {
        try {
          const apps = await navWithRelated.getInstalledRelatedApps();
          if (apps && apps.length > 0) return true;
        } catch {
          // ignore
        }
      }

      return false;
    };

    checkInstalled().then((installed) => {
      setIsInstalled(installed);
    });

    // Check if user dismissed install pill for this session
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // ignore
    }

    // Detect iOS Safari (doesn't emit beforeinstallprompt)
    const ua = window.navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    setIsIosSafari(isIos && isSafari);

    // 2. Listen for Chromium install prompt (Android + Windows/Mac Chrome/Edge)
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstalled(false);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    // 3. Register Service Worker + Auto-Update on Code Push
    let updateInterval: number | undefined;
    let refreshing = false;

    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      setUpdatingBanner(true);
      window.setTimeout(() => {
        window.location.reload();
      }, 650);
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => {
          // Check immediately for newer deployment
          reg.update().catch(() => undefined);

          const activateWaiting = (worker: ServiceWorker | null) => {
            if (worker) {
              worker.postMessage({ type: "SKIP_WAITING" });
            }
          };

          if (reg.waiting) {
            activateWaiting(reg.waiting);
          }

          reg.addEventListener("updatefound", () => {
            const nextWorker = reg.installing;
            if (!nextWorker) return;
            nextWorker.addEventListener("statechange", () => {
              if (
                nextWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                activateWaiting(nextWorker);
              }
            });
          });

          // Re-check for app updates every 10 minutes and when returning to the app
          updateInterval = window.setInterval(() => {
            reg.update().catch(() => undefined);
          }, 10 * 60 * 1000);

          const onVisible = () => {
            if (document.visibilityState === "visible") {
              reg.update().catch(() => undefined);
            }
          };
          document.addEventListener("visibilitychange", onVisible);
        })
        .catch(() => undefined);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener(
          "controllerchange",
          onControllerChange
        );
      }
      if (updateInterval) window.clearInterval(updateInterval);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    if (isIosSafari) {
      setShowIosGuide(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    setShowIosGuide(false);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  // Show auto-update toast briefly when a new version activates
  if (updatingBanner) {
    return (
      <div className="no-print fixed top-4 left-1/2 z-[60] -translate-x-1/2 inline-flex items-center gap-2 rounded-full bg-[#183f2d] px-4 py-2 text-xs font-bold text-[#dce9c7] shadow-xl">
        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
        Updating Aagami App to latest version…
      </div>
    );
  }

  // Never show Install App on already-installed devices
  if (isInstalled || dismissed) return null;

  const canShowInstall = Boolean(deferredPrompt) || isIosSafari;
  if (!canShowInstall) return null;

  return (
    <div className="no-print fixed bottom-5 left-4 z-50 max-w-[270px]">
      {showIosGuide ? (
        <div className="rounded-2xl border border-[#173b2b]/15 bg-white p-3.5 text-xs text-[#173b2b] shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <p className="font-extrabold text-[#183f2d]">Install Aagami App</p>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close"
              className="rounded-full p-0.5 text-[#526356] hover:bg-[#f1f5ed]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1.5 leading-5 text-[#4a5c4e]">
            Tap <Share className="inline h-3.5 w-3.5 text-[#183f2d]" />{" "}
            <strong>Share</strong> in Safari, then choose{" "}
            <strong>Add to Home Screen</strong>.
          </p>
        </div>
      ) : (
        <div className="inline-flex items-center gap-1 rounded-full bg-[#183f2d] p-1 pr-2 text-white shadow-xl ring-2 ring-[#dce9c7]/80">
          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center gap-2 rounded-full bg-[#dce9c7] px-3.5 py-2 text-xs font-extrabold text-[#183f2d] transition hover:bg-white"
          >
            <Download className="h-3.5 w-3.5" />
            Install App
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="grid h-7 w-7 place-items-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
