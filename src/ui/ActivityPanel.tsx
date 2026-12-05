import {
  ChevronRight,
  CircleDot,
  Clock,
  Coins,
  Gauge,
  ListPlus,
  Lock,
  Package,
  Play,
  RotateCw,
  Square,
  Swords,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { ACTIONS, ACTIONS_BY_SKILL, AREAS, ITEMS, SKILLS, type ActionDef } from "../engine/content";
import { getSkillPixelScene } from "../content/pixelScenes";
import {
  getActiveSlotCount,
  getBankCapacity,
  getBankSlotsUsed,
  getCombatMonster,
  getFirstActiveActivity,
  getItemsPerHour,
  getPlayerCombatStats,
  getSkillLevel,
  getSlotCount,
  getSlotEfficiency,
  getTotalLevel,
  getXpPerHour,
} from "../engine/engine";
import {
  formatActionTime,
  formatNumber,
  formatPercent,
  getActionDuration,
  getLevelProgress,
} from "../engine/formulas";
import type {
  ActionId,
  ActivityState,
  CombatState,
  GameState,
  ItemId,
  SkillId,
} from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { GlyphIcon, ItemIcon } from "./components/ItemIcon";
import { PixelActionScene } from "./components/PixelActionScene";
import { ProgressBar } from "./components/ProgressBar";

export function ActivityPanel() {
  const state = useGameStore((store) => store.state);
  const view = useGameStore((store) => store.view);
  const setView = useGameStore((store) => store.setView);
  const start = useGameStore((store) => store.start);
  const stop = useGameStore((store) => store.stop);
  const setRepeat = useGameStore((store) => store.setRepeat);
  const queue = useGameStore((store) => store.queue);
  const clearQueue = useGameStore((store) => store.clearQueue);
  const removeQueued = useGameStore((store) => store.removeQueued);
  const stopCombat = useGameStore((store) => store.stopCombat);

  const combat = state.player.combat;
  const firstActive = getFirstActiveActivity(state);
  const focusSkillId: SkillId =
    view === "bank" || view === "journal" || view === "home"
      ? firstActive?.skillId ?? (combat ? "attack" : "woodcutting")
      : view;
  const focusSkill = SKILLS[focusSkillId];
  const level = getSkillLevel(state, focusSkillId);
  const xpProgress = getLevelProgress(state.player.skills[focusSkillId].xp);
  const slotCount = getSlotCount(state);
  const totalLevel = getTotalLevel(state);
  const bankSlots = getBankSlotsUsed(state);
  const bankCapacity = getBankCapacity();

  const focusActions = ACTIONS_BY_SKILL[focusSkillId].filter(
    (action) => action.level <= level,
  );

  const bankTop = (Object.entries(state.player.bank) as [ItemId, number][])
    .filter(([, quantity]) => quantity > 0)
    .sort((a, b) => (ITEMS[b[0]]?.value ?? 0) * b[1] - (ITEMS[a[0]]?.value ?? 0) * a[1])
    .slice(0, 3);

  return (
    <aside className="right-panel panel">
      <div className="right-panel-scroll">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Now doing</p>
            <h2>Activity</h2>
          </div>
          <span className="pill pill--live-soft">
            <CircleDot size={11} />
            {getActiveSlotCount(state)} / {slotCount}
          </span>
        </div>

        {[0, 1].map((slot) => {
          const activity = state.player.activities[slot];
          const locked = slot >= slotCount;
          return (
            <SlotCard
              key={slot}
              slot={slot}
              activity={activity}
              combat={slot === 0 ? combat : null}
              locked={locked}
              state={state}
              focusSkillId={focusSkillId}
              focusActions={focusActions}
              totalLevel={totalLevel}
              start={start}
              stop={stop}
              setRepeat={setRepeat}
              queue={queue}
              clearQueue={clearQueue}
              removeQueued={removeQueued}
              stopCombat={stopCombat}
              setView={setView}
            />
          );
        })}

        {slotCount === 1 ? (
          <div className="slot-unlock-note">
            <Lock size={13} />
            <span>
              The second focus slot unlocks at total level 50 and runs at 75% speed.
            </span>
          </div>
        ) : null}

        <div className="level-mini">
          <div className="level-mini-head">
            <span>{focusSkill.name}</span>
            <strong>Level {level}</strong>
          </div>
          <ProgressBar
            value={xpProgress.intoLevel}
            max={xpProgress.needed}
            variant="subtle"
            label={`${focusSkill.name} level progress`}
          />
          <div className="level-mini-foot">
            <span>{formatNumber(xpProgress.needed - xpProgress.intoLevel)} XP to next</span>
            <span>{formatNumber(xpProgress.xp)} total</span>
          </div>
        </div>

        <div className="bank-teaser">
          <div className="subpanel-head">
            <h3>
              <Package size={14} />
              Storehouse
            </h3>
            <button className="text-btn" onClick={() => setView("bank")}>
              Open <ChevronRight size={13} />
            </button>
          </div>
          <div className="bank-teaser-meta">
            <span>
              {bankSlots}/{bankCapacity} slots
            </span>
            <span>Gold {formatNumber(state.player.gp)}</span>
          </div>
          {bankTop.length > 0 ? (
            <div className="bank-top-list">
              {bankTop.map(([itemId, quantity]) => (
                <div key={itemId} className="bank-top-row">
                  <ItemIcon itemId={itemId} size="sm" />
                  <span>{ITEMS[itemId].name}</span>
                  <strong>×{formatNumber(quantity)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-copy">No supplies yet. The first log is the hardest.</p>
          )}
          <button className="btn btn--ghost btn--block" onClick={() => setView("bank")}>
            <Coins size={13} />
            Sell surplus
          </button>
        </div>

        <div className="session-footnote">
          <Clock size={13} />
          <span>
            Offline progress is capped at 24 hours. Passive plots and pens continue on their own.
          </span>
        </div>
      </div>
    </aside>
  );
}

type SlotCardProps = {
  slot: number;
  activity: ActivityState | null;
  combat: CombatState | null;
  locked: boolean;
  state: GameState;
  focusSkillId: SkillId;
  focusActions: ActionDef[];
  totalLevel: number;
  start: (actionId: ActionId, slot?: number) => void;
  stop: (slot?: number) => void;
  setRepeat: (slot: number, repeat: boolean) => void;
  queue: (slot: number, actionId: ActionId) => void;
  clearQueue: (slot: number) => void;
  removeQueued: (slot: number, index: number) => void;
  stopCombat: () => void;
  setView: (view: SkillId | "bank") => void;
};

function SlotCard({
  slot,
  activity,
  combat,
  locked,
  state,
  focusSkillId,
  focusActions,
  totalLevel,
  start,
  stop,
  setRepeat,
  queue,
  clearQueue,
  removeQueued,
  stopCombat,
  setView,
}: SlotCardProps) {
  if (locked) {
    return (
      <div className="slot-card is-locked">
        <div className="slot-card-head">
          <span className="slot-card-icon">
            <Lock size={16} />
          </span>
          <div>
            <strong>Slot {slot + 1}</strong>
            <small>Unlocks at total level 50</small>
          </div>
          <span className="pill pill--muted">{Math.min(totalLevel, 50)}/50</span>
        </div>
        <ProgressBar
          value={Math.min(totalLevel, 50)}
          max={50}
          variant="subtle"
          label={`Progress toward focus slot ${slot + 1}`}
        />
      </div>
    );
  }

  if (combat) {
    return (
      <CombatSlotCard
        combat={combat}
        state={state}
        onStop={stopCombat}
        onOpen={() => setView("attack")}
      />
    );
  }

  if (!activity) {
    const skill = SKILLS[focusSkillId];
    return (
      <div className="slot-card">
        <div className="slot-card-head">
          <span className="slot-card-icon">
            <CircleDot size={16} />
          </span>
          <div>
            <strong>Slot {slot + 1}</strong>
            <small>{slot === 0 ? "Ready for an active skill" : "75% speed"}</small>
          </div>
          <span className="pill pill--muted">Idle</span>
        </div>
        {focusActions.length > 0 ? (
          <div className="quick-actions">
            {focusActions.slice(0, 2).map((item) => {
              const missing = item.inputs.find(
                (input) => (state.player.bank[input.itemId] ?? 0) < input.quantity,
              );
              return (
                <button
                  key={item.id}
                  className="quick-action"
                  onClick={() => start(item.id, slot)}
                  disabled={Boolean(missing)}
                  title={
                    missing
                      ? `Need ${missing.quantity} × ${ITEMS[missing.itemId].name}`
                      : undefined
                  }
                >
                  <GlyphIcon glyph={item.icon} tint={item.tint} size="sm" />
                  <span>
                    <strong>{item.name}</strong>
                    <small>
                      {missing
                        ? `Need ${missing.quantity} × ${ITEMS[missing.itemId].name}`
                        : `${formatActionTime(getActionDuration(state, item))} per cycle`}
                    </small>
                  </span>
                  <Play size={12} />
                </button>
              );
            })}
          </div>
        ) : (
          <p className="muted-copy">
            {skill.name} runs from its own panel. Pick an active skill to use this slot.
          </p>
        )}
      </div>
    );
  }

  const action = ACTIONS[activity.actionId];
  const skill = SKILLS[action.skillId];
  const efficiency = getSlotEfficiency(slot);
  const duration = getActionDuration(state, action);
  const progress = duration > 0 ? (activity.progressMs / duration) * 100 : 0;
  const remaining = Math.max(0, duration - activity.progressMs);
  const level = getSkillLevel(state, action.skillId);
  const queueOptions = ACTIONS_BY_SKILL[action.skillId].filter(
    (entry) => entry.level <= level,
  );

  return (
    <div className="slot-card is-active">
      <div className="slot-card-head">
        {getSkillPixelScene(action.skillId) ? (
          <PixelActionScene
            key={action.id}
            skillId={action.skillId}
            sessionCycles={activity.sessionCycles}
          />
        ) : (
          <GlyphIcon glyph={action.icon} tint={action.tint} size="md" />
        )}
        <div className="slot-card-title">
          <strong>{action.name}</strong>
          <small>
            {skill.name} · Level {level}
          </small>
        </div>
        <span className="pill pill--live">Slot {slot + 1}</span>
      </div>

      {slot === 1 ? (
        <div className="slot-efficiency">
          <Gauge size={12} />
          <span>75% speed</span>
        </div>
      ) : null}

      <div className="activity-progress">
        <div className="activity-progress-labels">
          <span>{formatPercent(progress, 0)}</span>
          <span>{formatActionTime(remaining)} left</span>
        </div>
        <ProgressBar value={progress} max={100} variant="activity" label="Action progress" />
        <div className="activity-progress-foot">
          <span>
            {formatActionTime(activity.progressMs)} / {formatActionTime(duration)}
          </span>
          <span>{formatNumber(activity.sessionCycles)} cycles</span>
        </div>
      </div>

      {action.inputs.length > 0 ? (
        <div className="activity-consumes">
          <span>Consumes</span>
          <div>
            {action.inputs.map((input) => (
              <span key={input.itemId} className="yield-item">
                <ItemIcon itemId={input.itemId} size="sm" />
                <span>
                  {ITEMS[input.itemId].name} ×{input.quantity}
                </span>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="activity-rates">
        <div>
          <Zap size={13} />
          <span>XP / hr</span>
          <strong>{formatNumber(getXpPerHour(state, action) * efficiency)}</strong>
        </div>
        <div>
          <Package size={13} />
          <span>Items / hr</span>
          <strong>{formatNumber(getItemsPerHour(state, action) * efficiency)}</strong>
        </div>
      </div>

      <div className="activity-session">
        <div>
          <span>Session XP</span>
          <strong>{formatNumber(activity.sessionXp)}</strong>
        </div>
        <div>
          <span>Session items</span>
          <strong>{formatNumber(activity.sessionItems)}</strong>
        </div>
      </div>

      <div className="slot-controls">
        <button
          className={`btn btn--sm ${activity.repeat ? "btn--ghost" : "btn--primary"}`}
          onClick={() => setRepeat(slot, !activity.repeat)}
          aria-pressed={activity.repeat}
          title="Repeat turns the action back on after each cycle"
        >
          <RotateCw size={12} />
          {activity.repeat ? "Repeat on" : "Repeat off"}
        </button>
        <button className="btn btn--danger btn--sm" onClick={() => stop(slot)}>
          <Square size={12} fill="currentColor" />
          Stop
        </button>
      </div>

      <QueueEditor
        slot={slot}
        activity={activity}
        options={queueOptions}
        queue={queue}
        clearQueue={clearQueue}
        removeQueued={removeQueued}
      />
    </div>
  );
}

function CombatSlotCard({
  combat,
  state,
  onStop,
  onOpen,
}: {
  combat: CombatState;
  state: GameState;
  onStop: () => void;
  onOpen: () => void;
}) {
  const monster = getCombatMonster(combat);
  if (!monster) return null;
  const stats = getPlayerCombatStats(state, combat.style);
  const area = AREAS[combat.areaId];
  const playerPercent = Math.max(0, (combat.playerHp / stats.maxHp) * 100);
  const monsterPercent = Math.max(
    0,
    (combat.monsterHp / monster.maxHp) * 100,
  );
  const food = combat.foodItem ? ITEMS[combat.foodItem] : null;

  return (
    <div className="slot-card is-active combat-slot">
      <div className="slot-card-head">
        <GlyphIcon glyph={monster.icon} tint={monster.tint} size="md" />
        <div className="slot-card-title">
          <strong>{monster.name}</strong>
          <small>{combat.dungeonId ? area.name : `${area.name} · Level ${monster.level}`}</small>
        </div>
        <span className="pill pill--live">Combat</span>
      </div>

      <div className="combat-hp-bars">
        <div className="combat-hp-head">
          <span>You</span>
          <strong>
            {Math.ceil(combat.playerHp)} / {stats.maxHp}
          </strong>
        </div>
        <ProgressBar value={playerPercent} max={100} variant="xp" label="Your hitpoints" />
        <div className="combat-hp-head">
          <span>{monster.name}</span>
          <strong>
            {Math.max(0, Math.ceil(combat.monsterHp))} / {monster.maxHp}
          </strong>
        </div>
        <ProgressBar
          value={monsterPercent}
          max={100}
          variant="activity"
          label={`${monster.name} hitpoints`}
        />
      </div>

      <div className="activity-session">
        <div>
          <span>Kills</span>
          <strong>{formatNumber(combat.sessionKills)}</strong>
        </div>
        <div>
          <span>Session XP</span>
          <strong>{formatNumber(combat.sessionXp)}</strong>
        </div>
      </div>

      <div className="combat-settings-line">
        <span>Style: {combat.style}</span>
        <span>Food: {food ? food.name : "none"}</span>
        <span>Eat at {combat.autoEatPercent}%</span>
      </div>

      <div className="slot-controls">
        <button className="btn btn--ghost btn--sm" onClick={onOpen}>
          <Swords size={12} />
          Open combat
        </button>
        <button className="btn btn--danger btn--sm" onClick={onStop}>
          <Square size={12} fill="currentColor" />
          Retreat
        </button>
      </div>
    </div>
  );
}

function QueueEditor({
  slot,
  activity,
  options,
  queue,
  clearQueue,
  removeQueued,
}: {
  slot: number;
  activity: ActivityState;
  options: ActionDef[];
  queue: (slot: number, actionId: ActionId) => void;
  clearQueue: (slot: number) => void;
  removeQueued: (slot: number, index: number) => void;
}) {
  const [choice, setChoice] = useState<ActionId | "">("");
  const selected = choice || options[0]?.id || "";

  return (
    <div className="queue-editor">
      <div className="queue-head">
        <h3>
          <ListPlus size={13} />
          Queue
        </h3>
        {activity.queue.length > 0 ? (
          <button className="text-btn" onClick={() => clearQueue(slot)}>
            Clear
          </button>
        ) : null}
      </div>

      {activity.queue.length > 0 ? (
        <div className="queue-list">
          {activity.queue.map((actionId, index) => {
            const action = ACTIONS[actionId];
            return (
              <span key={`${actionId}-${index}`} className="queue-chip">
                <span>{action.name}</span>
                <button
                  className="queue-remove"
                  onClick={() => removeQueued(slot, index)}
                  aria-label={`Remove ${action.name} from queue`}
                >
                  <X size={11} />
                </button>
              </span>
            );
          })}
        </div>
      ) : (
        <p className="muted-copy">
          Empty. Queue the next action for when this one stops or finishes a single cycle.
        </p>
      )}

      <div className="queue-add">
        <select
          value={selected}
          onChange={(event) => setChoice(event.target.value as ActionId)}
          aria-label="Action to queue"
        >
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => selected && queue(slot, selected)}
          disabled={!selected || activity.queue.length >= 5}
        >
          Add
        </button>
      </div>
    </div>
  );
}
