import {
  AlertTriangle,
  Coins,
  Egg,
  Moon,
  Sparkles,
  Sprout,
  Swords,
  TrendingUp,
} from "lucide-react";
import { ITEMS, SKILLS } from "../engine/content";
import { formatLongDuration, formatNumber } from "../engine/formulas";
import type { ItemId, OfflineActionReport } from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { ItemIcon } from "./components/ItemIcon";
import { Modal } from "./components/Modal";

export function OfflineModal() {
  const report = useGameStore((store) => store.offlineReport);
  const dismiss = useGameStore((store) => store.dismissOffline);
  if (!report) return null;

  const levels = report.levels.filter((level) => level.to > level.from);
  const actionXp = report.actions.reduce((sum, action) => sum + action.xpGained, 0);
  const combat = report.combat;
  const totalXp = actionXp + report.ranchXp + (combat?.xpGained ?? 0);
  const totalGp =
    report.actions.reduce((sum, action) => sum + action.gpGained, 0) +
    (combat?.gpGained ?? 0);
  const actionItems = report.actions.reduce(
    (sum, action) => sum + totalItemsIn(action),
    0,
  );
  const ranchItems = (Object.entries(report.ranchItems) as [ItemId, number][]).filter(
    ([, quantity]) => (quantity ?? 0) > 0,
  );
  const combatItems = combat
    ? (Object.entries(combat.loot) as [ItemId, number][]).filter(
        ([, quantity]) => (quantity ?? 0) > 0,
      )
    : [];
  const ranchTotal = ranchItems.reduce((sum, [, quantity]) => sum + quantity, 0);
  const combatTotal = combatItems.reduce((sum, [, quantity]) => sum + quantity, 0);
  const totalItems = actionItems + ranchTotal + combatTotal;

  return (
    <Modal
      title="Welcome back to Stillvale"
      eyebrow="While you were away"
      onClose={dismiss}
      footer={
        <button className="btn btn--primary" onClick={dismiss}>
          Continue
        </button>
      }
    >
      <div className="offline-hero">
        <div className="offline-icon">
          <Moon size={26} />
        </div>
        <div>
          <p>
            The valley kept working for{" "}
            <strong>{formatLongDuration(report.effectiveMs)}</strong>.
          </p>
          <p className="muted-copy">
            {report.capped
              ? "Offline progress is capped at 24 hours; time beyond that was not simulated."
              : "Active skills, plots, and pens all continued on their own."}
          </p>
        </div>
      </div>

      {report.actions.some((action) => action.stoppedReason) ? (
        <div className="offline-warning">
          <AlertTriangle size={15} />
          <span>
            One or more active slots stopped early. Check the details below.
          </span>
        </div>
      ) : null}

      <div className="offline-stats">
        <div>
          <Sparkles size={14} />
          <span>XP gained</span>
          <strong>{formatNumber(totalXp)}</strong>
        </div>
        <div>
          <TrendingUp size={14} />
          <span>Levels gained</span>
          <strong>
            {levels.length > 0
              ? levels.map((level) => `+${level.to - level.from}`).join(", ")
              : "0"}
          </strong>
        </div>
        <div>
          <Sparkles size={14} />
          <span>Items gained</span>
          <strong>{formatNumber(totalItems)}</strong>
        </div>
        <div>
          <Coins size={14} />
          <span>GP gained</span>
          <strong>{formatNumber(totalGp)}</strong>
        </div>
      </div>

      {report.actions.length > 0 ? (
        <div className="offline-section">
          <h3>Active slots</h3>
          <div className="offline-action-list">
            {report.actions.map((action, index) => (
              <OfflineActionRow key={`${action.slot}-${index}`} action={action} />
            ))}
          </div>
        </div>
      ) : null}

      {ranchItems.length > 0 || report.ranchPaused ? (
        <div className="offline-section">
          <h3>
            <Egg size={12} /> Ranching
          </h3>
          {ranchItems.length > 0 ? (
            <div className="offline-items">
              {ranchItems.map(([itemId, quantity]) => (
                <div key={itemId} className="offline-item">
                  <ItemIcon itemId={itemId} size="sm" />
                  <span>{ITEMS[itemId].name}</span>
                  <strong>×{formatNumber(quantity)}</strong>
                </div>
              ))}
            </div>
          ) : null}
          {report.ranchPaused ? (
            <p className="offline-note">
              <AlertTriangle size={12} /> Production paused — the feed trough is empty.
            </p>
          ) : null}
        </div>
      ) : null}

      {report.readyCrops > 0 ? (
        <div className="offline-section">
          <h3>
            <Sprout size={12} /> Farming
          </h3>
          <p className="offline-note offline-note--good">
            {report.readyCrops} crop{report.readyCrops === 1 ? " is" : "s are"} ready to harvest.
          </p>
        </div>
      ) : null}

      {combat && (combat.kills > 0 || combat.died || combat.dungeonComplete) ? (
        <div className="offline-section">
          <h3>
            <Swords size={12} /> Combat
          </h3>
          <div className={`offline-action${combat.died ? " is-stopped" : ""}`}>
            <div className="offline-action-head">
              <strong>{combat.monsterName}</strong>
              <span className="offline-action-meta">
                {formatNumber(combat.kills)} kills · {formatNumber(combat.damageDealt)} damage ·{" "}
                {formatNumber(combat.xpGained)} XP · {formatNumber(combat.gpGained)} GP
              </span>
            </div>
            {combatItems.length > 0 ? (
              <div className="offline-action-items">
                {combatItems.map(([itemId, quantity]) => (
                  <span key={itemId} className="offline-item">
                    <ItemIcon itemId={itemId} size="sm" />
                    <span>{ITEMS[itemId].name}</span>
                    <strong>×{formatNumber(quantity)}</strong>
                  </span>
                ))}
              </div>
            ) : null}
            {combat.dungeonComplete ? (
              <p className="offline-note offline-note--good">
                <Swords size={12} /> Dungeon cleared.
              </p>
            ) : null}
            {combat.died ? (
              <p className="offline-note">
                <AlertTriangle size={12} /> You were defeated. Your gear is safe.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {levels.length > 0 ? (
        <div className="offline-section">
          <h3>Level ups</h3>
          <div className="offline-level-list">
            {levels.map((level) => (
              <div key={`${level.skillId}-${level.from}-${level.to}`} className="offline-level">
                <span>{SKILLS[level.skillId].name}</span>
                <strong>
                  {level.from} → {level.to}
                </strong>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function totalItemsIn(action: OfflineActionReport): number {
  return (Object.values(action.itemsGained) as number[]).reduce(
    (sum, quantity) => sum + (quantity ?? 0),
    0,
  );
}

function OfflineActionRow({ action }: { action: OfflineActionReport }) {
  const items = (Object.entries(action.itemsGained) as [ItemId, number][]).filter(
    ([, quantity]) => (quantity ?? 0) > 0,
  );
  return (
    <div className={`offline-action${action.stoppedReason ? " is-stopped" : ""}`}>
      <div className="offline-action-head">
        <span className="pill pill--muted">Slot {action.slot + 1}</span>
        <strong>{action.actionName}</strong>
        <span className="offline-action-meta">
          {SKILLS[action.skillId].name} · {formatNumber(action.cycles)} cycles ·{" "}
          {formatNumber(action.xpGained)} XP
          {action.gpGained > 0 ? ` · ${formatNumber(action.gpGained)} GP` : ""}
          {action.insightGained > 0
            ? ` · ${formatNumber(action.insightGained)} insight`
            : ""}
        </span>
      </div>
      {items.length > 0 ? (
        <div className="offline-action-items">
          {items.map(([itemId, quantity]) => (
            <span key={itemId} className="offline-item">
              <ItemIcon itemId={itemId} size="sm" />
              <span>{ITEMS[itemId].name}</span>
              <strong>×{formatNumber(quantity)}</strong>
            </span>
          ))}
        </div>
      ) : null}
      {action.stoppedReason ? (
        <p className="offline-note">
          <AlertTriangle size={12} /> Stopped early — {action.stoppedReason}.
        </p>
      ) : null}
    </div>
  );
}
