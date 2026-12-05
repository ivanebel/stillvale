import { Check, Coins, Download, Save, Settings, Sparkles, Swords, Timer, TreePine, TrendingUp } from "lucide-react";
import { ACTIONS, SKILLS } from "../engine/content";
import {
  getActiveSlotCount,
  getFirstActiveActivity,
  getSkillLevel,
  getSlotCount,
  getTotalLevel,
} from "../engine/engine";
import { formatClock, formatNumber } from "../engine/formulas";
import { useGameStore } from "../store/gameStore";
import { usePwaStore } from "../store/pwaStore";
import { MusicPlayer } from "./MusicPlayer";
import { SKILL_ICONS } from "./skillIcons";

type TopBarProps = {
  onOpenSettings: () => void;
};

export function TopBar({ onOpenSettings }: TopBarProps) {
  const gp = useGameStore((store) => store.state.player.gp);
  const setView = useGameStore((store) => store.setView);
  const totalLevel = useGameStore((store) => getTotalLevel(store.state));
  const activity = useGameStore((store) => getFirstActiveActivity(store.state));
  const combat = useGameStore((store) => store.state.player.combat);
  const activeAction = activity ? ACTIONS[activity.actionId] : null;
  const activeSkillId = activeAction?.skillId;
  const activeLevel = useGameStore((store) => {
    const current = getFirstActiveActivity(store.state);
    return current ? getSkillLevel(store.state, current.skillId) : null;
  });
  const ActiveIcon = combat
    ? Swords
    : activeSkillId
      ? SKILL_ICONS[activeSkillId]
      : Sparkles;
  const activeSlots = useGameStore((store) => getActiveSlotCount(store.state));
  const hasActivity = activeSlots > 0;
  const slots = useGameStore((store) => getSlotCount(store.state));
  const dirty = useGameStore((store) => store.dirty);
  const saveFlash = useGameStore((store) => store.saveFlash);
  const savedAt = useGameStore((store) => store.savedAt);
  const saveNow = useGameStore((store) => store.saveNow);
  const canInstall = usePwaStore((store) => store.canInstall);
  const install = usePwaStore((store) => store.install);

  return (
    <header className="topbar">
      <a
        className="brand"
        href="#home"
        onClick={(event) => {
          event.preventDefault();
          setView("home");
        }}
        title="Go to home"
      >
        <div className="brand-mark" aria-hidden="true">
          <TreePine size={21} strokeWidth={1.8} />
        </div>
        <div className="brand-text">
          <h1>Stillvale</h1>
          <p>A quiet valley, one skill at a time.</p>
        </div>
      </a>

      <div className="top-stats" aria-label="Character summary">
        <div className="stat-chip">
          <Coins size={15} />
          <span>Gold</span>
          <strong>{formatNumber(gp)}</strong>
        </div>
        <div className="stat-chip">
          <TrendingUp size={15} />
          <span>Total level</span>
          <strong>{formatNumber(totalLevel)}</strong>
        </div>
        <div className={`stat-chip${hasActivity ? " is-live" : ""}`}>
          <ActiveIcon size={15} />
          <span>{combat ? "Combat" : activeSkillId ? SKILLS[activeSkillId].name : "Activity"}</span>
          <strong>{combat ? "Fighting" : activeLevel ?? "Idle"}</strong>
          {hasActivity ? <span className="live-dot" aria-hidden="true" /> : null}
        </div>
        <div className="stat-chip stat-chip--muted">
          <Timer size={15} />
          <span>Focus</span>
          <strong>
            {activeSlots} / {slots}
          </strong>
        </div>
      </div>

      <div className="top-actions">
        <MusicPlayer />
        {canInstall ? (
          <button
            className="icon-btn"
            onClick={() => void install()}
            aria-label="Install Stillvale"
            title="Install Stillvale"
          >
            <Download size={17} />
          </button>
        ) : null}
        <button
          className={`btn btn--ghost save-button${saveFlash ? " is-saved" : ""}`}
          onClick={saveNow}
          title={`Last saved at ${formatClock(savedAt)}`}
        >
          {saveFlash ? <Check size={15} /> : <Save size={15} />}
          <span>{saveFlash ? "Saved" : dirty ? "Save" : "Saved"}</span>
        </button>
        <button
          className="icon-btn"
          onClick={onOpenSettings}
          aria-label="Open settings"
          title="Settings"
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
