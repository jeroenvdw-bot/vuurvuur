let deferredPrompt = null;
let wakeLock = null;
let wantWakeLock = false;
let installCallback = null;
let installedCallback = null;

// Capture the install event as early as possible: it can fire while the
// game is still loading its assets, before setupPwa() has been called.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    installCallback?.();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installedCallback?.();
  });
}

export function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.navigator.standalone === true
  );
}

export function isIos() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function canInstall() {
  return Boolean(deferredPrompt) && !isStandalone();
}

export function setupPwa(options = {}) {
  installCallback = options.onInstallAvailable || null;
  installedCallback = options.onInstalled || null;
  if (deferredPrompt) installCallback?.();

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    const register = () => {
      navigator.serviceWorker
        .register("./sw.js", { updateViaCache: "none" })
        .then((registration) => {
          registration.update().catch(() => {});
        })
        .catch(() => {
          // The game remains playable without offline support.
        });
    };
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && wantWakeLock) {
      requestWakeLock();
    }
  });
}

export async function promptInstall() {
  if (!deferredPrompt) return false;
  const prompt = deferredPrompt;
  deferredPrompt = null;
  prompt.prompt();
  const choice = await prompt.userChoice.catch(() => ({ outcome: "dismissed" }));
  installCallback?.();
  return choice.outcome === "accepted";
}

async function requestWakeLock() {
  if (!("wakeLock" in navigator) || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
    });
  } catch {
    wakeLock = null;
  }
}

async function releaseWakeLock() {
  wantWakeLock = false;
  if (wakeLock) {
    try { await wakeLock.release(); } catch { /* noop */ }
    wakeLock = null;
  }
}

export async function enterGameMode() {
  wantWakeLock = true;
  requestWakeLock();

  if (isStandalone()) return;

  if (window.matchMedia("(pointer: coarse)").matches && document.fullscreenEnabled) {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch {
      // Fullscreen is optional; the PWA still provides a clean view.
    }
  }

  if (screen.orientation && screen.orientation.lock) {
    screen.orientation.lock("portrait").catch(() => {});
  }
}

export async function leaveGameMode() {
  await releaseWakeLock();
  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}
