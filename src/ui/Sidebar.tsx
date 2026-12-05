import {
  ChevronRight,
  House,
  Orbit,
  Package,
  ScrollText,
  Wheat,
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

const LIVE_GROUPS: { label: string; skills: SkillId[] }[] = [
  {
    label: "Gathering",
    skills: ["woodcutting", "mining", "fishing", "hunting", "foraging", "thieving"],
  },
  {
    label: "Artisan",
    skills: [
      "woodworking",
      "smithing",
      "crafting",
      "cooking",
      "alchemy",
      "runecrafting",
    ],
  },
  { label: "Discipline", skills: ["cultivation"] },
  { label: "Passive", skills: ["farming", "ranching"] },
  {
    label: "Combat",
    skills: [
      "attack",
      "strength",
      "defence",
      "hitpoints",
      "ranged",
      "magic",
      "prayer",
      "slayer",
    ],
  },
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
      aria-current={view === skillId ? "page" : undefined}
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
        <Group label="Valley">
          <button
            className={`skill-nav${view === "home" ? " is-selected" : ""}`}
            onClick={() => setView("home")}
            aria-current={view === "home" ? "page" : undefined}
          >
            <span className="nav-icon nav-icon--amber">
              <House size={17} strokeWidth={1.8} />
            </span>
            <span className="nav-copy">
              <strong>Home</strong>
              <small>Your valley at a glance</small>
            </span>
            <ChevronRight size={14} className="nav-chevron" />
          </button>
        </Group>

        {LIVE_GROUPS.map((group) => {
          return (
            <Group key={group.label} label={group.label}>
              {group.skills.map((skillId) => (
                <LiveSkillRow key={skillId} skillId={skillId} />
              ))}
              {group.label === "Passive" ? (
                <div className="nav-note">
                  <Wheat size={13} />
                  <span>Farming and ranching will tick while you are away.</span>
                </div>
              ) : null}
              {group.label === "Discipline" ? (
                <div className="nav-note">
                  <Orbit size={13} />
                  <span>Insights sharpen gathering and artisan work.</span>
                </div>
              ) : null}
            </Group>
          );
        })}

        <Group label="Storehouse">
          <button
            className={`skill-nav${view === "bank" ? " is-selected" : ""}`}
            onClick={() => setView("bank")}
            aria-current={view === "bank" ? "page" : undefined}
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
            aria-current={view === "journal" ? "page" : undefined}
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
        <span>v0.10.0 · Phase 6</span>
        <span>23 skills · 24h cap</span>
      </div>
    </aside>
  );
}
