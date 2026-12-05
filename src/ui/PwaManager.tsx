import { RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { usePwaStore } from "../store/pwaStore";

export function PwaManager() {
  const updateReady = usePwaStore((store) => store.updateReady);
  const applyUpdate = usePwaStore((store) => store.applyUpdate);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !import.meta.env.PROD) return;

    let mounted = true;
    let reloading = false;
    let refreshOnVisibility: (() => void) | null = null;

    const onControllerChange = () => {
      const state = usePwaStore.getState();
      state.setOfflineReady(true);
      if (state.updateApplying && !reloading) {
        reloading = true;
        window.location.reload();
      }
    };

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          `${import.meta.env.BASE_URL}sw.js`,
        );
        if (!mounted) return;
        usePwaStore.getState().setRegistration(registration);

        if (registration.waiting) {
          usePwaStore.getState().setUpdateReady(true);
        }
        if (navigator.serviceWorker.controller) {
          usePwaStore.getState().setOfflineReady(true);
        }

        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              usePwaStore.getState().setUpdateReady(true);
            }
            if (installing.state === "activated") {
              usePwaStore.getState().setOfflineReady(true);
            }
          });
        });

        refreshOnVisibility = () => {
          if (!document.hidden) void registration.update();
        };
        document.addEventListener("visibilitychange", refreshOnVisibility);
      } catch {
        // PWA support is optional; the game works as a normal web page.
      }
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      onControllerChange,
    );
    if (document.readyState === "complete") {
      void register();
    } else {
      window.addEventListener("load", register, { once: true });
    }

    return () => {
      mounted = false;
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange,
      );
      window.removeEventListener("load", register);
      if (refreshOnVisibility) {
        document.removeEventListener("visibilitychange", refreshOnVisibility);
      }
    };
  }, []);

  if (!updateReady) return null;

  return (
    <div className="update-banner" role="status" aria-live="polite">
      <div className="update-banner-copy">
        <RefreshCw size={15} />
        <span>
          <strong>A new Stillvale is ready.</strong> Reload to pick up the latest
          build.
        </span>
      </div>
      <button className="btn btn--primary btn--sm" onClick={applyUpdate}>
        Reload update
      </button>
    </div>
  );
}
