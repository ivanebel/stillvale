import {
  ArrowRight,
  CircleDot,
  Clock,
  Coins,
  Compass,
  Egg,
  Play,
  Sprout,
  Swords,
  TreePine,
  TrendingUp,
} from "lucide-react";
import type { CSSProperties } from "react";
import {
  ACTIONS,
  AREAS,
  ITEMS,
  MONSTERS,
  SKILLS,
} from "../engine/content";
import {
  getActiveSlotCount,
  getBankCapacity,
  getBankSlotsUsed,
  getCombatMonster,
  getPlayerCombatStats,
  getReadyCropCount,
  getSkillLevel,
  getSlotCount,
  getTotalLevel,
} from "../engine/engine";
import {
  formatClock,
  formatLongDuration,
  formatNumber,
  getActionDuration,
} from "../engine/formulas";
import type { ActivityState, GameState, SkillId } from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { ProgressBar } from "./components/ProgressBar";
import { SKILL_ICONS } from "./skillIcons";

export function HomeView() {
  const state = useGameStore((store) => store.state);
  const setView = useGameStore((store) => store.setView);

  const totalLevel = getTotalLevel(state);
  const slotCount = getSlotCount(state);
  const activeSlots = getActiveSlotCount(state);
  const bankSlots = getBankSlotsUsed(state);
  const bankCapacity = getBankCapacity();
  const readyCrops = getReadyCropCount(state);
  const activePens = state.player.pens.filter((pen) => pen.animalId).length;
  const totalItems = Object.keys(ITEMS).length;
  const totalMonsters = Object.keys(MONSTERS).length;
  const itemsFound = state.player.collection.items.length;
  const monstersFound = state.player.collection.monsters.length;
  const activities = state.player.activities
    .map((activity, slot) => ({ activity, slot }))
    .filter(
      (entry): entry is { activity: ActivityState; slot: number } =>
        entry.activity !== null,
    );
  const combat = state.player.combat;
  const currentSkillId: SkillId | null = combat
    ? "attack"
    : activities[0]?.activity.skillId ?? null;
  const recentLog = state.player.log.slice(-6).reverse();

  return (
    <main className="main-panel panel">
      <div className="home-hero">
        <div className="home-hero-mark" aria-hidden="true">
          <TreePine size={32} strokeWidth={1.5} />
        </div>
        <div className="skill-hero-main">
          <p className="eyebrow">Welcome to Stillvale</p>
          <h2>A quiet valley, one skill at a time.</h2>
          <p className="home-intro">
            Stillvale is a calm idle RPG about small, steady progress. Pick a
            skill, start a task, and let the valley keep working while you are
            away. There is no clock to beat — only the next small improvement.
          </p>
          <div className="home-actions">
            <button
              className="btn btn--primary"
              onClick={() => setView(currentSkillId ?? "woodcutting")}
            >
              <Play size={13} fill="currentColor" />
              {currentSkillId ? "Open current skill" : "Start with Woodcutting"}
            </button>
            <button className="btn btn--ghost" onClick={() => setView("bank")}>
              <Coins size={13} />
              Open bank
            </button>
            <button className="btn btn--ghost" onClick={() => setView("journal")}>
              <Compass size={13} />
              View journal
            </button>
          </div>
        </div>
      </div>

      <div className="skill-content home-content">
        <div className="home-grid">
          <section className="home-card">
            <div className="home-card-head">
              <div>
                <p className="eyebrow">Now doing</p>
                <h3>Current work</h3>
              </div>
              <span className="pill pill--live-soft">
                <CircleDot size={11} />
                {activeSlots} / {slotCount}
              </span>
            </div>

            {combat || activities.length > 0 ? (
              <div className="home-active-list">
                {combat ? <HomeCombatRow state={state} onOpen={setView} /> : null}
                {activities.map(({ activity, slot }) => (
                  <HomeActivityRow
                    key={`${slot}-${activity.actionId}`}
                    state={state}
                    activity={activity}
                    slot={slot}
                    onOpen={setView}
                  />
                ))}
              </div>
            ) : (
              <div className="home-empty">
                <span className="home-empty-icon">
                  <Compass size={24} />
                </span>
                <h3>Nothing is running yet</h3>
                <p>
                  The valley is patient. Choose a skill from the left, or take
                  the first small step into Woodcutting.
                </p>
                <button
                  className="btn btn--primary btn--sm"
                  onClick={() => setView("woodcutting")}
                >
                  <Play size={12} fill="currentColor" />
                  Open Woodcutting
                </button>
              </div>
            )}
          </section>

          <section className="home-card">
            <div className="home-card-head">
              <div>
                <p className="eyebrow">Your valley</p>
                <h3>At a glance</h3>
              </div>
              <TrendingUp size={15} className="home-card-mark" />
            </div>
            <div className="home-stat-grid">
              <HomeStat label="Gold" value={formatNumber(state.player.gp)} />
              <HomeStat label="Total level" value={formatNumber(totalLevel)} />
              <HomeStat
                label="Focus slots"
                value={`${activeSlots} / ${slotCount}`}
              />
              <HomeStat
                label="Bank"
                value={`${bankSlots} / ${bankCapacity}`}
              />
              <HomeStat
                label="Items found"
                value={`${itemsFound} / ${totalItems}`}
              />
              <HomeStat
                label="Monsters found"
                value={`${monstersFound} / ${totalMonsters}`}
              />
              <HomeStat
                label="Valley time"
                value={formatLongDuration(state.player.stats.playtimeMs)}
              />
              <HomeStat
                label="Actions"
                value={formatNumber(state.player.stats.actionsCompleted)}
              />
            </div>
          </section>
        </div>

        <div className="home-grid home-grid--bottom">
          <section className="home-card">
            <div className="home-card-head">
              <div>
                <p className="eyebrow">While you work</p>
                <h3>Passive progress</h3>
              </div>
              <Sprout size={15} className="home-card-mark" />
            </div>
            <div className="home-passive-list">
              <button className="home-passive-row" onClick={() => setView("farming")}>
                <Sprout size={15} />
                <div>
                  <strong>Farming</strong>
                  <span>
                    {readyCrops > 0
                      ? `${readyCrops} crop${readyCrops === 1 ? "" : "s"} ready to harvest`
                      : "Three plots waiting on the season"}
                  </span>
                </div>
                <ArrowRight size={13} />
              </button>
              <button className="home-passive-row" onClick={() => setView("ranching")}>
                <Egg size={15} />
                <div>
                  <strong>Ranching</strong>
                  <span>
                    {activePens > 0
                      ? `${activePens} pen${activePens === 1 ? "" : "s"} producing`
                      : "The pens are quiet for now"}
                  </span>
                </div>
                <ArrowRight size={13} />
              </button>
            </div>
            <p className="home-card-note">
              Farming and ranching keep ticking offline, even when every focus
              slot is idle.
            </p>
          </section>

          <section className="home-card">
            <div className="home-card-head">
              <div>
                <p className="eyebrow">The latest</p>
                <h3>Journal</h3>
              </div>
              <button className="text-btn" onClick={() => setView("journal")}>
                Open <ArrowRight size={12} />
              </button>
            </div>
            {recentLog.length > 0 ? (
              <div className="home-log">
                {recentLog.map((entry) => (
                  <div key={entry.id} className="home-log-row">
                    <span className="home-log-time">{formatClock(entry.at)}</span>
                    <span>{entry.message}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-copy">
                Nothing here yet. Start an action and the valley will start
                talking.
              </p>
            )}
          </section>
        </div>

        <p className="home-footnote">
          <Clock size={12} />
          Progress continues offline for up to 24 hours. The Journal keeps the
          story of what happened while you were away.
        </p>
      </div>
    </main>
  );
}

function HomeActivityRow({
  state,
  activity,
  slot,
  onOpen,
}: {
  state: GameState;
  activity: ActivityState;
  slot: number;
  onOpen: (view: SkillId) => void;
}) {
  const action = ACTIONS[activity.actionId];
  const skill = SKILLS[activity.skillId];
  const Icon = SKILL_ICONS[activity.skillId];
  if (!action) return null;
  const duration = getActionDuration(state, action);
  const progress = Math.min(activity.progressMs, duration);

  return (
    <article className="home-active-row">
      <span
        className="home-active-icon"
        style={{ "--tint": skill.tint } as CSSProperties}
      >
        <Icon size={16} strokeWidth={1.8} />
      </span>
      <div className="home-active-main">
        <div className="home-active-head">
          <strong>{action.name}</strong>
          <span>
            {skill.name} · slot {slot + 1} · level {getSkillLevel(state, skill.id)}
          </span>
        </div>
        <ProgressBar
          value={progress}
          max={duration}
          variant="activity"
          label={`${action.name} progress`}
        />
        <div className="home-active-meta">
          <span>{formatNumber(activity.sessionXp)} XP</span>
          <span>{formatNumber(activity.sessionCycles)} cycles</span>
          <span>{activity.repeat ? "Repeating" : "One cycle"}</span>
          {activity.queue.length > 0 ? (
            <span>{activity.queue.length} queued</span>
          ) : null}
        </div>
      </div>
      <button className="text-btn" onClick={() => onOpen(skill.id)}>
        Open
      </button>
    </article>
  );
}

function HomeCombatRow({
  state,
  onOpen,
}: {
  state: GameState;
  onOpen: (view: SkillId) => void;
}) {
  const combat = state.player.combat;
  if (!combat) return null;
  const monster = getCombatMonster(combat);
  if (!monster) return null;
  const stats = getPlayerCombatStats(state, combat.style);
  const area = AREAS[combat.areaId];

  return (
    <article className="home-active-row home-active-row--combat">
      <span className="home-active-icon home-active-icon--combat">
        <Swords size={16} strokeWidth={1.8} />
      </span>
      <div className="home-active-main">
        <div className="home-active-head">
          <strong>{monster.name}</strong>
          <span>{area.name} · combat</span>
        </div>
        <ProgressBar
          value={Math.max(0, combat.monsterHp)}
          max={monster.maxHp}
          variant="activity"
          label={`${monster.name} hitpoints`}
        />
        <div className="home-active-meta">
          <span>
            You {Math.ceil(combat.playerHp)} / {stats.maxHp} HP
          </span>
          <span>{formatNumber(combat.sessionKills)} kills</span>
          <span>{formatNumber(combat.sessionXp)} XP</span>
        </div>
      </div>
      <button className="text-btn" onClick={() => onOpen("attack")}>
        Open
      </button>
    </article>
  );
}

function HomeStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="home-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
