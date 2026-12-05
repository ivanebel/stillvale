import {
  ChevronRight,
  Lock,
  Package,
  ScrollText,
  Wand2,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { SKILLS } from "../engine/content";
import {
  getBankCapacity,
  getBankSlotsUsed,
  getBankValue,
  getSkillLevel,
  getSkillXp,
} from "../engine/engine";
import { formatNumber, getLevelProgress } from "../engine/formulas";
import type { SkillId } from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { ProgressBar } from "./components/ProgressBar";
import { SKILL_ICONS } from "./skillIcons";

type ComingSoonItem = {
  name: string;
  icon: LucideIcon;
  group: "Gathering" | "Artisan" | "Passive" | "Combat";
};

const LIVE_GROUPS: { label: string; skills: SkillId[] }[] = [
  {
    label: "Gathering",
    skills: ["woodcutting", "mining", "fishing", "hunting", "foraging"],
  },
  {
    label: "Artisan",
    skills: ["woodworking", "smithing", "crafting", "cooking", "alchemy"],
  },
  { label: "Passive", skills: ["farming", "ranching"] },
  {
    label: "Combat",
    skills: ["attack", "strength", "defence", "hitpoints", "ranged", "magic"],
  },
];

const COMING_SOON: ComingSoonItem[] = [
  { name: "Runecrafting", icon: Wand2, group: "Artisan" },
];

function LiveSkillRow({ skillId }: { skillId: SkillId }) {
  const view = useGameStore((store) => store.view);
  const setView = useGameStore((store) => store.setView);
  const xp = useGameStore((store) => getSkillXp(store.state, skillId));
  const level = useGameStore((store) => getSkillLevel(store.state, skillId));
  const isActive = useGameStore((store) =>
    store.state.player.activities.some((activity) => activity?.skillId === skillId),
  );
  const skill = SKILLS[skillId];
  const Icon = SKILL_ICONS[skillId];
  const progress = getLevelProgress(xp);

  return (
    <button
      className={`skill-nav${view === skillId ? " is-selected" : ""}${
        isActive ? " is-active" : ""
      }`}
      onClick={() => setView(skillId)}
    >
      <span
        className="nav-icon nav-icon--skill"
        style={{ "--tint": skill.tint } as CSSProperties}
      >
        <Icon size={17} strokeWidth={1.8} />
      </span>
      <span className="nav-copy">
        <strong>{skill.name}</strong>
        <small>
          Level {level} · {formatNumber(xp)} XP
        </small>
        <ProgressBar
          value={progress.intoLevel}
          max={progress.needed}
          variant="subtle"
          label={`${skill.name} progress to next level`}
        />
      </span>
      <span className="nav-level">{level}</span>
    </button>
  );
}

function ComingSoonRow({ item }: { item: ComingSoonItem }) {
  const Icon = item.icon;
  return (
    <div
      className="skill-nav is-locked"
      title={`${item.name} is coming in a later phase.`}
      aria-disabled="true"
    >
      <span className="nav-icon">
        <Icon size={15} strokeWidth={1.8} />
      </span>
      <span className="nav-copy">
        <strong>{item.name}</strong>
        <small>Not yet built</small>
      </span>
      <Lock size={12} className="nav-lock" />
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="nav-section">
      <p className="nav-label">{label}</p>
      <div className="nav-list">{children}</div>
    </section>
  );
}

export function Sidebar() {
  const view = useGameStore((store) => store.view);
  const setView = useGameStore((store) => store.setView);
  const bankSlots = useGameStore((store) => getBankSlotsUsed(store.state));
  const bankValue = useGameStore((store) => getBankValue(store.state));
  const itemCount = useGameStore((store) => store.state.player.collection.items.length);
  const monsterCount = useGameStore(
    (store) => store.state.player.collection.monsters.length,
  );
  const bankCapacity = getBankCapacity();

  return (
    <aside className="sidebar panel">
      <div className="sidebar-scroll">
        {LIVE_GROUPS.map((group) => {
          const coming = COMING_SOON.filter((item) => item.group === group.label);
          return (
            <Group key={group.label} label={group.label}>
              {group.skills.map((skillId) => (
                <LiveSkillRow key={skillId} skillId={skillId} />
              ))}
              {coming.map((item) => (
                <ComingSoonRow key={item.name} item={item} />
              ))}
              {group.label === "Passive" ? (
                <div className="nav-note">
                  <Wheat size={13} />
                  <span>Farming and ranching will tick while you are away.</span>
                </div>
              ) : null}
            </Group>
          );
        })}

        <Group label="Storehouse">
          <button
            className={`skill-nav${view === "bank" ? " is-selected" : ""}`}
            onClick={() => setView("bank")}
          >
            <span className="nav-icon nav-icon--amber">
              <Package size={17} strokeWidth={1.8} />
            </span>
            <span className="nav-copy">
              <strong>Bank</strong>
              <small>
                {bankSlots}/{bankCapacity} slots · {formatNumber(bankValue)} value
              </small>
            </span>
            <ChevronRight size={14} className="nav-chevron" />
          </button>
          <button
            className={`skill-nav${view === "journal" ? " is-selected" : ""}`}
            onClick={() => setView("journal")}
          >
            <span className="nav-icon">
              <ScrollText size={16} strokeWidth={1.8} />
            </span>
            <span className="nav-copy">
              <strong>Journal</strong>
              <small>
                {itemCount} items · {monsterCount} monsters
              </small>
            </span>
            <ChevronRight size={14} className="nav-chevron" />
          </button>
        </Group>
      </div>

      <div className="sidebar-footer">
        <span>v0.5.0 · Phase 5</span>
        <span>18 skills · 24h cap</span>
      </div>
    </aside>
  );
}
