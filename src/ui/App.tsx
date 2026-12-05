import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useGameStore } from "../store/gameStore";
import { ActivityPanel } from "./ActivityPanel";
import { BankView } from "./BankView";
import { CombatView } from "./CombatView";
import { FarmingView } from "./FarmingView";
import { HomeView } from "./HomeView";
import { JournalView } from "./JournalView";
import { LogPanel } from "./LogPanel";
import { OfflineModal } from "./OfflineModal";
import { PwaManager } from "./PwaManager";
import { RanchingView } from "./RanchingView";
import { SettingsModal } from "./SettingsModal";
import { Sidebar } from "./Sidebar";
import { SkillView } from "./SkillView";
import { SlayerView } from "./SlayerView";
import { TopBar } from "./TopBar";
import { COMBAT_SKILL_IDS } from "../engine/content";

const OFFLINE_CAP_MS = 24 * 60 * 60 * 1000;

export function App() {
  const view = useGameStore((store) => store.view);
  const tick = useGameStore((store) => store.tick);
  const saveNow = useGameStore((store) => store.saveNow);
  const toast = useGameStore((store) => store.toast);
  const dismissToast = useGameStore((store) => store.dismissToast);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    let last = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const elapsed = now - last;
      last = now;
      if (elapsed > 50) tick(Math.min(elapsed, OFFLINE_CAP_MS));
    }, 250);

    const onVisibilityChange = () => {
      if (document.hidden) {
        saveNow();
        return;
      }
      const now = Date.now();
      const elapsed = now - last;
      last = now;
      if (elapsed > 50) tick(Math.min(elapsed, OFFLINE_CAP_MS));
      saveNow();
    };

    const onBeforeUnload = () => saveNow();

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [saveNow, tick]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const store = useGameStore.getState();
      if (store.dirty) store.saveNow();
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="app">
      <TopBar onOpenSettings={() => setSettingsOpen(true)} />
      <div className="shell">
        <Sidebar />
        {view === "home" ? (
          <HomeView />
        ) : view === "bank" ? (
          <BankView />
        ) : view === "farming" ? (
          <FarmingView />
        ) : view === "ranching" ? (
          <RanchingView />
        ) : view === "journal" ? (
          <JournalView />
        ) : view === "slayer" ? (
          <SlayerView />
        ) : COMBAT_SKILL_IDS.includes(view as (typeof COMBAT_SKILL_IDS)[number]) ? (
          <CombatView />
        ) : (
          <SkillView key={view} skillId={view} />
        )}
        <ActivityPanel />
        <LogPanel />
      </div>

      <OfflineModal />
      <PwaManager />
      {settingsOpen ? <SettingsModal onClose={() => setSettingsOpen(false)} /> : null}

      {toast ? (
        <div className={`toast toast--${toast.tone}`} role="status">
          <span>{toast.message}</span>
          <button className="toast-close" onClick={dismissToast} aria-label="Dismiss notification">
            <X size={14} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
