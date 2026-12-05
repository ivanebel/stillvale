import { create } from "zustand";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type PwaStore = {
  canInstall: boolean;
  installed: boolean;
  offlineReady: boolean;
  updateReady: boolean;
  updateApplying: boolean;
  registration: ServiceWorkerRegistration | null;
  install: () => Promise<boolean>;
  setRegistration: (registration: ServiceWorkerRegistration) => void;
  setOfflineReady: (ready: boolean) => void;
  setUpdateReady: (ready: boolean) => void;
  applyUpdate: () => void;
};

let deferredPrompt: InstallPromptEvent | null = null;

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export const usePwaStore = create<PwaStore>()((set, get) => ({
  canInstall: false,
  installed: isStandalone(),
  offlineReady: false,
  updateReady: false,
  updateApplying: false,
  registration: null,

  install: async () => {
    if (!deferredPrompt) return false;
    const prompt = deferredPrompt;
    deferredPrompt = null;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    const accepted = choice.outcome === "accepted";
    set({ canInstall: false, installed: accepted || isStandalone() });
    return accepted;
  },

  setRegistration: (registration) => set({ registration }),
  setOfflineReady: (offlineReady) => set({ offlineReady }),
  setUpdateReady: (updateReady) => set({ updateReady }),

  applyUpdate: () => {
    const registration = get().registration;
    set({ updateApplying: true });
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: "SKIP_WAITING" });
      return;
    }
    window.location.reload();
  },
}));

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as InstallPromptEvent;
    usePwaStore.setState({ canInstall: true });
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    usePwaStore.setState({ canInstall: false, installed: true });
  });
}
