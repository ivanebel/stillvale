import {
  ArrowUpRight,
  Check,
  Clock,
  Coins,
  Gauge,
  Lock,
  Play,
  SlidersHorizontal,
  Sparkles,
  Square,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import {
  ACTIONS,
  ACTIONS_BY_SKILL,
  CULTIVATION_NODES,
  ITEMS,
  MASTERY_PERKS,
  PRAYERS,
  SKILLS,
  UPGRADES,
  UPGRADES_BY_SKILL,
  type ActionDef,
  type CultivationNodeDef,
  type UpgradeDef,
} from "../engine/content";
import {
  getBankValue,
  getMasteryLevel,
  getMasteryPoolXp,
  getMasteryXp,
  getMasteryXpMultiplier,
  getNextUpgrade,
  getPrayerMaxPoints,
  getSkillLevel,
  getSkillXp,
  getUpgradeStatus,
  getXpPerHour,
} from "../engine/engine";
import {
  formatActionTime,
  formatLongDuration,
  formatNumber,
  formatPercent,
  getActionDuration,
  getCultivationBonuses,
  getCultivationBranchForSkill,
  getEquippedTool,
  getLevelProgress,
  getMasteryPoolBonuses,
  getMasteryPoolLevel,
} from "../engine/formulas";
import type {
  ActionId,
  CultivationNodeId,
  GameState,
  ItemId,
  SkillId,
  UpgradeId,
} from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { GlyphIcon, ItemIcon } from "./components/ItemIcon";
import { ProgressBar } from "./components/ProgressBar";
import { SKILL_ICONS } from "./skillIcons";

type Tab = "actions" | "upgrades" | "mastery" | "insights" | "stats";

type SkillViewProps = {
  skillId: SkillId;
};

export function SkillView({ skillId }: SkillViewProps) {
  const state = useGameStore((store) => store.state);
  const start = useGameStore((store) => store.start);
  const stop = useGameStore((store) => store.stop);
  const [tab, setTab] = useState<Tab>("actions");

  const skill = SKILLS[skillId];
  const actions = ACTIONS_BY_SKILL[skillId];
  const upgradeIds = UPGRADES_BY_SKILL[skillId];
  const Icon = SKILL_ICONS[skillId];
  const xp = getSkillXp(state, skillId);
  const level = getSkillLevel(state, skillId);
  const progress = getLevelProgress(xp);
  const activeSlots: Partial<Record<ActionId, number>> = {};
  state.player.activities.forEach((entry, index) => {
    if (entry) activeSlots[entry.actionId] = index;
  });
  const tool = getEquippedTool(state, skillId);
  const nextAction = actions.find((action) => action.level > level);
  const nextUpgradeId = getNextUpgrade(state, skillId);
  const nextUpgrade = nextUpgradeId ? UPGRADES[nextUpgradeId] : null;
  const unlockedCount = actions.filter((action) => action.level <= level).length;

  const bestAction = useMemo(() => {
    const available = actions.filter((action) => action.level <= level);
    return available.reduce<ActionDef | undefined>(
      (best, action) =>
        !best || getXpPerHour(state, action) > getXpPerHour(state, best)
          ? action
          : best,
      undefined,
    );
  }, [actions, level, state]);

  return (
    <main className="main-panel panel">
      <div className="skill-hero">
        <div
          className="skill-emblem"
          aria-hidden="true"
          style={{ "--tint": skill.tint } as CSSProperties}
        >
          <Icon size={30} strokeWidth={1.6} />
        </div>
        <div className="skill-hero-main">
          <div className="skill-title-row">
            <div>
              <p className="eyebrow">{skill.category} skill</p>
              <h2>{skill.name}</h2>
            </div>
            <div className="level-badge">
              <span>Level</span>
              <strong>{level}</strong>
            </div>
          </div>
          <p className="skill-description">{skill.description}</p>
          <div className="xp-meta">
            <span>
              <strong>{formatNumber(progress.intoLevel)}</strong> /{" "}
              {formatNumber(progress.needed)} XP
            </span>
            <span>
              {progress.maxed
                ? "Maximum level reached"
                : `${formatNumber(progress.needed - progress.intoLevel)} XP to level ${level + 1}`}
            </span>
            <span className="xp-total">{formatNumber(xp)} total XP</span>
          </div>
          <ProgressBar
            value={progress.intoLevel}
            max={progress.needed}
            variant="xp"
            label={`${skill.name} level progress`}
          />
        </div>
      </div>

      <div className="skill-toolbar">
        <div className="tabs" role="tablist" aria-label={`${skill.name} sections`}>
          <button
            className={`tab${tab === "actions" ? " is-active" : ""}`}
            onClick={() => setTab("actions")}
            role="tab"
            aria-selected={tab === "actions"}
          >
            {skill.category === "Artisan" ? "Recipes" : "Actions"}
            <span className="tab-count">{actions.length}</span>
          </button>
          <button
            className={`tab${tab === "upgrades" ? " is-active" : ""}`}
            onClick={() => setTab("upgrades")}
            role="tab"
            aria-selected={tab === "upgrades"}
          >
            Upgrades
            <span className="tab-count">{upgradeIds.length}</span>
            {nextUpgradeId ? <span className="tab-dot" aria-label="Next upgrade tier" /> : null}
          </button>
          <button
            className={`tab${tab === "mastery" ? " is-active" : ""}`}
            onClick={() => setTab("mastery")}
            role="tab"
            aria-selected={tab === "mastery"}
          >
            Mastery
            <span className="tab-count">{actions.length}</span>
          </button>
          {skillId === "cultivation" ? (
            <button
              className={`tab${tab === "insights" ? " is-active" : ""}`}
              onClick={() => setTab("insights")}
              role="tab"
              aria-selected={tab === "insights"}
            >
              Insights
              <span className="tab-count">{CULTIVATION_NODES.length}</span>
            </button>
          ) : null}
          <button
            className={`tab${tab === "stats" ? " is-active" : ""}`}
            onClick={() => setTab("stats")}
            role="tab"
            aria-selected={tab === "stats"}
          >
            Stats
          </button>
        </div>
        <div className="toolbar-note">
          <Gauge size={14} />
          <span>
            {tool
              ? `${tool.name} · ${formatPercent((1 - tool.intervalMultiplier) * 100, 0)} faster`
              : "No upgrade equipped"}
          </span>
        </div>
      </div>

      <div className="skill-content">
        {tab === "actions" ? (
          <ActionsTab
            state={state}
            skillId={skillId}
            actions={actions}
            level={level}
            activeSlots={activeSlots}
            start={start}
            stop={stop}
            bestAction={bestAction}
            unlockedCount={unlockedCount}
            nextAction={nextAction}
            nextUpgrade={nextUpgrade}
          />
        ) : null}
        {tab === "upgrades" ? (
          <UpgradesTab
            state={state}
            skillId={skillId}
            upgradeIds={upgradeIds}
            sampleAction={actions.find((action) => action.level <= level) ?? actions[0]}
          />
        ) : null}
        {tab === "mastery" ? (
          <MasteryTab state={state} skillId={skillId} actions={actions} level={level} />
        ) : null}
        {tab === "insights" && skillId === "cultivation" ? (
          <CultivationTab state={state} />
        ) : null}
        {tab === "stats" ? <StatsTab skillId={skillId} /> : null}
      </div>
    </main>
  );
}

type ActionsTabProps = {
  state: GameState;
  skillId: SkillId;
  actions: ActionDef[];
  level: number;
  activeSlots: Partial<Record<ActionId, number>>;
  start: (actionId: ActionId, slot?: number) => void;
  stop: (slot?: number) => void;
  bestAction: ActionDef | undefined;
  unlockedCount: number;
  nextAction: ActionDef | undefined;
  nextUpgrade: UpgradeDef | null;
};

function ActionsTab({
  state,
  skillId,
  actions,
  level,
  activeSlots,
  start,
  stop,
  bestAction,
  unlockedCount,
  nextAction,
  nextUpgrade,
}: ActionsTabProps) {
  const skill = SKILLS[skillId];
  const tool = getEquippedTool(state, skillId);
  const isArtisan = skill.category === "Artisan";
  const hasUpgrades = UPGRADES_BY_SKILL[skillId].length > 0;

  return (
    <>
      {skillId === "prayer" ? <PrayerSummary state={state} /> : null}

      <div className="meta-grid">
        <div className="meta-box">
          <span className="meta-label">{isArtisan ? "Recipes unlocked" : "Actions unlocked"}</span>
          <strong>
            {unlockedCount} <small>/ {actions.length}</small>
          </strong>
          <span className="meta-sub">
            {nextAction ? `Next: ${nextAction.name} at level ${nextAction.level}` : "Everything is unlocked"}
          </span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Best XP / hour</span>
          <strong>{bestAction ? formatNumber(getXpPerHour(state, bestAction)) : "—"}</strong>
          <span className="meta-sub">{bestAction ? bestAction.name : "No action available"}</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Current upgrade</span>
          <strong>{tool ? tool.name : "None equipped"}</strong>
          <span className="meta-sub">
            {tool
              ? `${formatPercent((1 - tool.intervalMultiplier) * 100, 0)} faster`
              : "Buy an upgrade to speed up this skill"}
          </span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Next upgrade</span>
          <strong>
            {hasUpgrades ? (nextUpgrade ? nextUpgrade.name : "All upgrades owned") : "No upgrades"}
          </strong>
          <span className="meta-sub">
            {hasUpgrades
              ? nextUpgrade
                ? `${skill.name} ${nextUpgrade.level} · ${formatNumber(nextUpgrade.costGp)} GP`
                : "The ladder is complete"
              : "This skill has no upgrade ladder"}
          </span>
        </div>
      </div>

      <ModifierBreakdown state={state} skillId={skillId} />

      <div className="table-wrap">
        <table className="data-table actions-table">
          <thead>
            <tr>
              <th className="col-action">{isArtisan ? "Recipe" : "Action"}</th>
              <th className="num">Lvl</th>
              <th className="num">XP</th>
              <th className="num">Time</th>
              <th>Inputs</th>
              <th>Yield</th>
              <th className="num col-rate">XP / hr</th>
              <th className="col-control" aria-label="Action control" />
            </tr>
          </thead>
          <tbody>
            {actions.map((action) => {
              const locked = level < action.level;
              const activeSlot = activeSlots[action.id];
              const active = activeSlot !== undefined;
              const duration = getActionDuration(state, action);
              const faster = action.durationMs - duration >= 10;
              const missing = action.inputs.find(
                (input) => (state.player.bank[input.itemId] ?? 0) < input.quantity,
              );
              const drops = action.drops
                .map(
                  (drop) =>
                    `${ITEMS[drop.itemId].name} ${formatPercent(drop.chance * 100, 1)}`,
                )
                .join(" · ");

              return (
                <tr
                  key={action.id}
                  className={`${locked ? "is-locked" : ""}${active ? " is-active" : ""}`}
                >
                  <td>
                    <div className="action-cell">
                      <GlyphIcon glyph={action.icon} tint={action.tint} size="sm" />
                      <div className="action-copy">
                        <div className="action-name-row">
                          <strong>{action.name}</strong>
                          {active ? <span className="pill pill--live">Running</span> : null}
                          {locked ? (
                            <span className="pill pill--locked">
                              <Lock size={10} /> Level {action.level}
                            </span>
                          ) : null}
                        </div>
                        <span className="action-desc">{action.description}</span>
                        {drops ? <span className="action-drops">Rare: {drops}</span> : null}
                        {!locked && missing ? (
                          <span
                            className={`action-drops${
                              active ? "" : " action-drops--warning"
                            }`}
                          >
                            {active
                              ? "Out of inputs — stopping after this cycle."
                              : `Need ${missing.quantity} × ${
                                  ITEMS[missing.itemId].name
                                } · have ${state.player.bank[missing.itemId] ?? 0}`}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="num">{action.level}</td>
                  <td className="num">{action.xp}</td>
                  <td className="num">
                    <span className="time-value">{formatActionTime(duration)}</span>
                    {faster ? (
                      <span className="time-old">{formatActionTime(action.durationMs)}</span>
                    ) : null}
                  </td>
                  <td>
                    <RecipeCell entries={action.inputs} emptyLabel="—" />
                  </td>
                  <td>
                    <ActionYield action={action} />
                  </td>
                  <td className="num col-rate">{formatNumber(getXpPerHour(state, action))}</td>
                  <td className="col-control">
                    {active ? (
                      <button className="btn btn--danger btn--sm" onClick={() => stop(activeSlot)}>
                        <Square size={12} fill="currentColor" />
                        Stop
                      </button>
                    ) : locked ? (
                      <button className="btn btn--ghost btn--sm" disabled>
                        <Lock size={12} />
                        Locked
                      </button>
                    ) : missing ? (
                      <button
                        className="btn btn--ghost btn--sm"
                        disabled
                        title={`Need ${missing.quantity} × ${ITEMS[missing.itemId].name}`}
                      >
                        <Lock size={12} />
                        Missing
                      </button>
                    ) : (
                      <button className="btn btn--primary btn--sm" onClick={() => start(action.id)}>
                        <Play size={12} fill="currentColor" />
                        {isArtisan ? "Craft" : "Start"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="footnote">
        <Sparkles size={13} />
        <span>
          {isArtisan
            ? "Recipes consume inputs on every completed cycle. The activity stops automatically when a material runs out."
            : "Every action grants XP and materials. Rare drops are rolled per action; offline progress uses the same rolls."}
        </span>
      </div>
    </>
  );
}

function ModifierBreakdown({
  state,
  skillId,
}: {
  state: GameState;
  skillId: SkillId;
}) {
  const skill = SKILLS[skillId];
  const tool = getEquippedTool(state, skillId);
  const pool = getMasteryPoolBonuses(getMasteryPoolXp(state, skillId));
  const branch = getCultivationBranchForSkill(skillId);
  const cultivation = branch ? getCultivationBonuses(state, branch) : null;
  const chips: string[] = [];

  chips.push(
    tool
      ? `Tool ${tool.name} ×${tool.intervalMultiplier.toFixed(2)}`
      : "Tool ×1.00",
  );
  chips.push(`Mastery speed ×${pool.intervalMultiplier.toFixed(2)}`);
  if (cultivation) {
    chips.push(`Cultivation speed ×${cultivation.speed.toFixed(2)}`);
    if (cultivation.xp !== 1) {
      chips.push(`Cultivation XP +${formatPercent((cultivation.xp - 1) * 100, 0)}`);
    }
    if (cultivation.drop !== 1) {
      chips.push(`Rare drops +${formatPercent((cultivation.drop - 1) * 100, 0)}`);
    }
    if (cultivation.double > 0) {
      chips.push(`Double output ${formatPercent(cultivation.double * 100, 0)}`);
    }
    if (cultivation.inputSave > 0) {
      chips.push(`Inputs saved ${formatPercent(cultivation.inputSave * 100, 0)}`);
    }
    if (cultivation.offline !== 1) {
      chips.push(`Offline +${formatPercent((cultivation.offline - 1) * 100, 0)}`);
    }
  }

  return (
    <div className="modifier-breakdown">
      <div className="modifier-head">
        <SlidersHorizontal size={13} />
        <strong>Modifiers</strong>
        <span>{skill.name} · base time × tool × mastery × cultivation</span>
      </div>
      <div className="modifier-chips">
        {chips.map((chip) => (
          <span key={chip} className="modifier-chip">
            {chip}
          </span>
        ))}
      </div>
    </div>
  );
}

function PrayerSummary({ state }: { state: GameState }) {
  const prayer = state.player.prayer;
  const active = PRAYERS.find((entry) => entry.id === prayer.active);
  const max = getPrayerMaxPoints(state);
  return (
    <div className="prayer-summary">
      <div>
        <span className="meta-label">Prayer points</span>
        <strong>
          {formatNumber(prayer.points)} / {formatNumber(max)}
        </strong>
      </div>
      <div>
        <span className="meta-label">Active prayer</span>
        <strong>{active ? active.name : "None"}</strong>
      </div>
      <div className="prayer-summary-copy">
        <span>{active ? active.effect : "Offer bones to fill your prayer points."}</span>
        <small>
          Set an active prayer in the Combat panel. Points drain only while fighting.
        </small>
      </div>
    </div>
  );
}

function ActionYield({ action }: { action: ActionDef }) {
  const hasYield =
    action.outputs.length > 0 ||
    action.gp > 0 ||
    action.prayerPoints > 0 ||
    action.insight > 0;
  if (!hasYield) return <span className="muted-dash">—</span>;

  return (
    <div className="recipe-cell">
      {action.outputs.map((entry) => (
        <span key={entry.itemId} className="yield-item">
          <ItemIcon itemId={entry.itemId} size="sm" />
          <span>
            {ITEMS[entry.itemId].name} ×{entry.quantity}
          </span>
        </span>
      ))}
      {action.gp > 0 ? (
        <span className="yield-item">
          <Coins size={12} />
          <span>{formatNumber(action.gp)} GP</span>
        </span>
      ) : null}
      {action.prayerPoints > 0 ? (
        <span className="yield-item">
          <Sparkles size={12} />
          <span>+{action.prayerPoints} prayer</span>
        </span>
      ) : null}
      {action.insight > 0 ? (
        <span className="yield-item">
          <Sparkles size={12} />
          <span>
            +{action.insight}{" "}
            {action.insightBranch === "breath" ? "Breath" : "Inner Alchemy"}{" "}
            insight
          </span>
        </span>
      ) : null}
    </div>
  );
}

function RecipeCell({
  entries,
  emptyLabel,
}: {
  entries: { itemId: ItemId; quantity: number }[];
  emptyLabel: string;
}) {
  if (entries.length === 0) return <span className="muted-dash">{emptyLabel}</span>;
  return (
    <div className="recipe-cell">
      {entries.map((entry) => (
        <span key={entry.itemId} className="yield-item">
          <ItemIcon itemId={entry.itemId} size="sm" />
          <span>
            {ITEMS[entry.itemId].name} ×{entry.quantity}
          </span>
        </span>
      ))}
    </div>
  );
}

function UpgradesTab({
  state,
  skillId,
  upgradeIds,
  sampleAction,
}: {
  state: GameState;
  skillId: SkillId;
  upgradeIds: UpgradeId[];
  sampleAction: ActionDef | undefined;
}) {
  const buy = useGameStore((store) => store.buy);
  const skill = SKILLS[skillId];
  const tool = getEquippedTool(state, skillId);
  const sampleTime = sampleAction ? getActionDuration(state, sampleAction) : null;

  if (upgradeIds.length === 0) {
    return (
      <div className="empty-bank">
        <div className="empty-bank-icon">
          <Gauge size={28} />
        </div>
        <h3>No upgrades yet</h3>
        <p>{skill.name} does not have an upgrade ladder in this build.</p>
      </div>
    );
  }

  return (
    <>
      <div className="tool-summary">
        <GlyphIcon glyph={tool?.icon ?? "🛠️"} tint={tool?.tint ?? "#7c8a80"} size="lg" />
        <div className="tool-summary-copy">
          <p className="eyebrow">Equipped upgrade</p>
          <h3>{tool?.name ?? "None equipped"}</h3>
          <p>
            {tool
              ? `${tool.description}${sampleAction ? ` ${sampleAction.name} takes ${formatActionTime(sampleTime ?? 0)} per cycle.` : ""}`
              : `No upgrade yet. The first tier is usually the biggest quality-of-life jump for ${skill.name.toLowerCase()}.`}
          </p>
        </div>
        <div className="tool-summary-stat">
          <span>{sampleAction ? `${sampleAction.name} time` : "Action time"}</span>
          <strong>{sampleTime ? formatActionTime(sampleTime) : "—"}</strong>
          <small>
            {tool
              ? `${formatPercent((1 - tool.intervalMultiplier) * 100, 0)} faster`
              : "Base speed"}
          </small>
        </div>
      </div>

      <div className="upgrade-grid">
        {upgradeIds.map((id, index) => {
          const upgrade = UPGRADES[id];
          const status = getUpgradeStatus(state, id);
          const equipped = state.player.equippedTools[skillId] === id;
          const gpHave = state.player.gp;
          const materialHave = upgrade.materials.map((material) => ({
            ...material,
            have: state.player.bank[material.itemId] ?? 0,
          }));

          return (
            <article
              key={id}
              className={`upgrade-card${equipped ? " is-equipped" : ""}${
                status.owned ? " is-owned" : ""
              }${!status.owned && !status.canBuy ? " is-locked" : ""}`}
            >
              <div className="upgrade-card-head">
                <GlyphIcon glyph={upgrade.icon} tint={upgrade.tint} size="md" />
                <div className="upgrade-card-title">
                  <div className="upgrade-name-row">
                    <h3>{upgrade.name}</h3>
                    {equipped ? (
                      <span className="pill pill--equipped">
                        <Check size={10} /> Equipped
                      </span>
                    ) : status.owned ? (
                      <span className="pill">Owned</span>
                    ) : (
                      <span className="pill pill--muted">Tier {index + 1}</span>
                    )}
                  </div>
                  <p>{upgrade.description}</p>
                </div>
              </div>

              <div className="upgrade-facts">
                <span>
                  <Zap size={13} />
                  {formatPercent((1 - upgrade.intervalMultiplier) * 100, 0)} faster
                </span>
                <span>
                  <TrendingUp size={13} />
                  Level {upgrade.level}
                </span>
                <span>
                  <Clock size={13} />
                  {upgrade.requires ? `After ${UPGRADES[upgrade.requires].name}` : "First tier"}
                </span>
              </div>

              <div className="cost-row">
                <span className={`cost-chip${gpHave >= upgrade.costGp ? "" : " is-missing"}`}>
                  <Coins size={13} />
                  <span>{formatNumber(upgrade.costGp)} GP</span>
                  {!status.owned ? (
                    <small>
                      {formatNumber(Math.min(gpHave, upgrade.costGp))}/
                      {formatNumber(upgrade.costGp)}
                    </small>
                  ) : null}
                </span>
                {materialHave.map((material) => (
                  <span
                    key={material.itemId}
                    className={`cost-chip${
                      material.have >= material.quantity ? "" : " is-missing"
                    }`}
                  >
                    <ItemIcon itemId={material.itemId} size="sm" />
                    <span>{ITEMS[material.itemId].name}</span>
                    {!status.owned ? (
                      <small>
                        {formatNumber(Math.min(material.have, material.quantity))}/
                        {formatNumber(material.quantity)}
                      </small>
                    ) : null}
                  </span>
                ))}
              </div>

              {!status.owned && status.reasons.length > 0 ? (
                <p className="upgrade-reason">
                  <Lock size={12} />
                  {status.reasons.join(" · ")}
                </p>
              ) : null}

              <button
                className={`btn btn--sm${status.canBuy ? " btn--primary" : " btn--ghost"}`}
                disabled={!status.canBuy}
                onClick={() => buy(id)}
              >
                {status.owned ? (
                  <>
                    <Check size={12} />
                    {equipped ? "Equipped" : "Owned"}
                  </>
                ) : (
                  <>
                    <ArrowUpRight size={12} />
                    Craft & equip
                  </>
                )}
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}

function CultivationTab({ state }: { state: GameState }) {
  const learnNode = useGameStore((store) => store.learnCultivationNode);
  const level = getSkillLevel(state, "cultivation");
  const cultivation = state.player.cultivation;
  const branches = [
    {
      id: "breath" as const,
      name: "Breath",
      subtitle: "Gathering",
      icon: "🌬️",
      tint: "#a9c3d2",
      insight: cultivation.breathInsight,
      bonuses: getCultivationBonuses(state, "breath"),
    },
    {
      id: "alchemy" as const,
      name: "Inner Alchemy",
      subtitle: "Artisan",
      icon: "⚗️",
      tint: "#c9a46a",
      insight: cultivation.alchemyInsight,
      bonuses: getCultivationBonuses(state, "alchemy"),
    },
  ];

  return (
    <div className="cultivation-layout">
      <div className="meta-grid">
        <div className="meta-box">
          <span className="meta-label">Cultivation level</span>
          <strong>{level}</strong>
          <span className="meta-sub">Shared by both branches</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Breath insight</span>
          <strong>{formatNumber(cultivation.breathInsight)}</strong>
          <span className="meta-sub">Spent on Gathering insights</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Inner Alchemy insight</span>
          <strong>{formatNumber(cultivation.alchemyInsight)}</strong>
          <span className="meta-sub">Spent on Artisan insights</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Insights learned</span>
          <strong>
            {cultivation.unlocked.length} <small>/ {CULTIVATION_NODES.length}</small>
          </strong>
          <span className="meta-sub">Permanent once learned</span>
        </div>
      </div>

      <div className="cultivation-branches">
        {branches.map((branch) => {
          const nodes = CULTIVATION_NODES.filter(
            (node) => node.branch === branch.id,
          );
          return (
            <section
              key={branch.id}
              className={`cultivation-branch cultivation-branch--${branch.id}`}
            >
              <div className="cultivation-branch-head">
                <GlyphIcon glyph={branch.icon} tint={branch.tint} size="md" />
                <div>
                  <p className="eyebrow">{branch.subtitle}</p>
                  <h3>{branch.name}</h3>
                </div>
                <span className="pill pill--muted">
                  {formatNumber(branch.insight)} insight
                </span>
              </div>
              <div className="cultivation-branch-bonuses">
                <span>Speed ×{branch.bonuses.speed.toFixed(2)}</span>
                <span>XP +{formatPercent((branch.bonuses.xp - 1) * 100, 0)}</span>
                <span>
                  Mastery +{formatPercent((branch.bonuses.mastery - 1) * 100, 0)}
                </span>
                {branch.id === "breath" ? (
                  <span>
                    Rare +{formatPercent((branch.bonuses.drop - 1) * 100, 0)}
                  </span>
                ) : (
                  <span>
                    Inputs saved {formatPercent(branch.bonuses.inputSave * 100, 0)}
                  </span>
                )}
                <span>
                  Double {formatPercent(branch.bonuses.double * 100, 0)}
                </span>
                <span>
                  Offline +{formatPercent((branch.bonuses.offline - 1) * 100, 0)}
                </span>
              </div>
              <div className="cultivation-nodes">
                {nodes.map((node) => (
                  <CultivationNodeCard
                    key={node.id}
                    node={node}
                    level={level}
                    insight={branch.insight}
                    unlocked={cultivation.unlocked.includes(node.id)}
                    onLearn={learnNode}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <p className="muted-copy">
        Train Cultivation with Breath Practice or Inner Alchemy. Each completed
        cycle grants insight for that branch. Insights are permanent and apply
        to every skill in their domain.
      </p>
    </div>
  );
}

function CultivationNodeCard({
  node,
  level,
  insight,
  unlocked,
  onLearn,
}: {
  node: CultivationNodeDef;
  level: number;
  insight: number;
  unlocked: boolean;
  onLearn: (nodeId: CultivationNodeId) => void;
}) {
  const locked = level < node.level;
  const affordable = insight >= node.cost;
  return (
    <article
      className={`cultivation-node${unlocked ? " is-unlocked" : ""}${
        locked ? " is-locked" : ""
      }`}
    >
      <div className="cultivation-node-head">
        <GlyphIcon glyph={node.icon} tint={node.tint} size="sm" />
        <div>
          <strong>{node.name}</strong>
          <span>
            {unlocked
              ? "Learned"
              : `Cultivation ${node.level} · ${node.cost} insight`}
          </span>
        </div>
        {unlocked ? <Check size={14} className="cultivation-check" /> : null}
      </div>
      <p>{node.description}</p>
      <button
        className="btn btn--ghost btn--sm"
        disabled={unlocked || locked || !affordable}
        onClick={() => onLearn(node.id)}
      >
        {unlocked
          ? "Learned"
          : locked
            ? `Requires Cultivation ${node.level}`
            : !affordable
              ? `Need ${node.cost - insight} insight`
              : "Learn insight"}
      </button>
    </article>
  );
}

function MasteryTab({
  state,
  skillId,
  actions,
  level,
}: {
  state: GameState;
  skillId: SkillId;
  actions: ActionDef[];
  level: number;
}) {
  const poolXp = getMasteryPoolXp(state, skillId);
  const poolLevel = getMasteryPoolLevel(poolXp);
  const poolBonuses = getMasteryPoolBonuses(poolXp);
  const nextPerk = MASTERY_PERKS.find((perk) => perk.level > poolLevel);
  const mastered = actions.filter(
    (action) => getMasteryLevel(state, action.id) >= 99,
  ).length;

  return (
    <div className="mastery-layout">
      <div className="meta-grid">
        <div className="meta-box">
          <span className="meta-label">Mastery pool</span>
          <strong>M{poolLevel}</strong>
          <span className="meta-sub">{formatNumber(poolXp)} total pool XP</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Actions mastered</span>
          <strong>
            {mastered} <small>/ {actions.length}</small>
          </strong>
          <span className="meta-sub">Mastery 99 on an individual action</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Pool bonuses</span>
          <strong>
            +{formatPercent((poolBonuses.xpMultiplier - 1) * 100, 0)} XP
          </strong>
          <span className="meta-sub">
            +{formatPercent((1 - poolBonuses.intervalMultiplier) * 100, 0)} speed ·{" "}
            +{formatPercent((poolBonuses.dropMultiplier - 1) * 100, 0)} drops
          </span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Next pool perk</span>
          <strong>{nextPerk ? nextPerk.name : "All perks unlocked"}</strong>
          <span className="meta-sub">
            {nextPerk
              ? `Mastery pool ${nextPerk.level} · ${nextPerk.description}`
              : "The pool has given everything it has"}
          </span>
        </div>
      </div>

      <div className="mastery-perks">
        {MASTERY_PERKS.map((perk) => {
          const unlocked = poolLevel >= perk.level;
          return (
            <div
              key={perk.level}
              className={`mastery-perk${unlocked ? " is-unlocked" : ""}`}
            >
              <span className="pill pill--muted">M{perk.level}</span>
              <div>
                <strong>{perk.name}</strong>
                <span>{perk.description}</span>
              </div>
              <span className="mastery-perk-state">
                {unlocked ? "Active" : "Locked"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mastery-grid">
        {actions.map((action) => {
          const xp = getMasteryXp(state, action.id);
          const masteryLevel = getMasteryLevel(state, action.id);
          const progress = getLevelProgress(xp);
          const multiplier = getMasteryXpMultiplier(state, action.id);
          const locked = level < action.level;
          return (
            <article
              key={action.id}
              className={`mastery-card${locked ? " is-locked" : ""}`}
            >
              <div className="mastery-card-head">
                <GlyphIcon glyph={action.icon} tint={action.tint} size="sm" />
                <div>
                  <strong>{action.name}</strong>
                  <span>{formatNumber(xp)} mastery XP</span>
                </div>
                <span className="pill pill--live-soft">M{masteryLevel}</span>
              </div>
              <ProgressBar
                value={progress.intoLevel}
                max={progress.needed}
                variant="xp"
                label={`${action.name} mastery progress`}
              />
              <div className="mastery-card-foot">
                <span>
                  {progress.maxed
                    ? "Mastery complete"
                    : `${formatNumber(progress.needed - progress.intoLevel)} XP to M${masteryLevel + 1}`}
                </span>
                <span>+{formatPercent((multiplier - 1) * 100, 1)} XP</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function StatsTab({ skillId }: { skillId: SkillId }) {
  const state = useGameStore((store) => store.state);
  const skill = SKILLS[skillId];
  const stats = state.player.stats;
  const xp = getSkillXp(state, skillId);
  const level = getSkillLevel(state, skillId);
  const uniqueItems = Object.keys(state.player.bank).length;
  const session =
    state.player.activities.find(
      (entry) => entry?.skillId === skillId,
    ) ?? null;
  const sessionAction = session ? ACTIONS[session.actionId] : null;
  const actions = ACTIONS_BY_SKILL[skillId];
  const nextAction = actions.find((action) => action.level > level);
  const nextUpgradeId = getNextUpgrade(state, skillId);
  const bankValue = getBankValue(state);

  return (
    <div className="stats-layout">
      <div className="stat-card-grid">
        <div className="stat-card">
          <span>Actions completed</span>
          <strong>{formatNumber(stats.actionsCompleted)}</strong>
          <small>Across every skill in the valley.</small>
        </div>
        <div className="stat-card">
          <span>Items gathered</span>
          <strong>{formatNumber(stats.itemsGained)}</strong>
          <small>Resources, bars, planks, and meals.</small>
        </div>
        <div className="stat-card">
          <span>Gold earned</span>
          <strong>{formatNumber(stats.gpEarned)}</strong>
          <small>Total from selling surplus.</small>
        </div>
        <div className="stat-card">
          <span>{skill.name} XP</span>
          <strong>{formatNumber(xp)}</strong>
          <small>
            Level {level} of 99.
          </small>
        </div>
        <div className="stat-card">
          <span>Time in the valley</span>
          <strong>{formatLongDuration(stats.playtimeMs)}</strong>
          <small>Offline time is not counted here.</small>
        </div>
        <div className="stat-card">
          <span>Bank value</span>
          <strong>{formatNumber(bankValue)} GP</strong>
          <small>{uniqueItems} item types in the storehouse.</small>
        </div>
      </div>

      <div className="stats-side">
        <div className="subpanel">
          <div className="subpanel-head">
            <h3>Current session</h3>
            <span className="pill">{session ? "Running" : "Idle"}</span>
          </div>
          {session ? (
            <dl className="mini-dl">
              <div>
                <dt>Action</dt>
                <dd>{sessionAction?.name ?? "Unknown"}</dd>
              </div>
              <div>
                <dt>XP gained</dt>
                <dd>{formatNumber(session.sessionXp)}</dd>
              </div>
              <div>
                <dt>Items gained</dt>
                <dd>{formatNumber(session.sessionItems)}</dd>
              </div>
              <div>
                <dt>Cycles</dt>
                <dd>{formatNumber(session.sessionCycles)}</dd>
              </div>
            </dl>
          ) : (
            <p className="muted-copy">
              No {skill.name.toLowerCase()} activity is running. Start one from the{" "}
              {skill.category === "Artisan" ? "Recipes" : "Actions"} tab.
            </p>
          )}
        </div>

        <div className="subpanel">
          <div className="subpanel-head">
            <h3>Milestones</h3>
            <TrendingUp size={15} />
          </div>
          <ul className="milestone-list">
            <li>
              <span className="milestone-dot" />
              <div>
                <strong>Next unlock</strong>
                <small>
                  {nextAction
                    ? `${nextAction.name} at ${skill.name} ${nextAction.level}.`
                    : "Every action for this skill is unlocked."}
                </small>
              </div>
            </li>
            <li>
              <span className="milestone-dot" />
              <div>
                <strong>Next upgrade</strong>
                <small>
                  {nextUpgradeId
                    ? `${UPGRADES[nextUpgradeId].name} at level ${UPGRADES[nextUpgradeId].level}.`
                    : "All upgrades owned."}
                </small>
              </div>
            </li>
            <li>
              <span className="milestone-dot" />
              <div>
                <strong>Level 99</strong>
                <small>The long quiet road. No rush.</small>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
