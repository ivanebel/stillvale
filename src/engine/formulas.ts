import {
  CULTIVATION_NODES,
  MASTERY_PERKS,
  SKILLS,
  UPGRADES,
  type ActionDef,
  type UpgradeDef,
} from "./content";
import type {
  CultivationBranch,
  GameState,
  SkillId,
  UpgradeId,
} from "./types";

export const MAX_LEVEL = 99;

/**
 * One shared XP curve for every skill.
 * This is the Melvor-style curve: level 99 lands at 13,034,431 XP.
 */
export const XP_TABLE: number[] = (() => {
  const table = new Array<number>(MAX_LEVEL + 1).fill(0);
  let total = 0;
  for (let level = 1; level <= MAX_LEVEL; level += 1) {
    table[level] = Math.floor(total / 4);
    total += Math.floor(level + 300 * Math.pow(2, level / 7));
  }
  return table;
})();

export function xpForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return XP_TABLE[clamped];
}

export function levelForXp(xp: number): number {
  if (xp <= 0) return 1;
  if (xp >= XP_TABLE[MAX_LEVEL]) return MAX_LEVEL;
  let low = 1;
  let high = MAX_LEVEL;
  while (low < high) {
    const mid = Math.floor((low + high + 1) / 2);
    if (XP_TABLE[mid] <= xp) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return low;
}

export function xpToNextLevel(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return XP_TABLE[level + 1] - XP_TABLE[level];
}

export type LevelProgress = {
  level: number;
  xp: number;
  levelStartXp: number;
  levelEndXp: number;
  intoLevel: number;
  needed: number;
  percent: number;
  maxed: boolean;
};

export function getLevelProgress(xp: number): LevelProgress {
  const level = levelForXp(xp);
  const levelStartXp = XP_TABLE[level];
  const levelEndXp = level >= MAX_LEVEL ? XP_TABLE[MAX_LEVEL] : XP_TABLE[level + 1];
  const intoLevel = Math.max(0, xp - levelStartXp);
  const needed = Math.max(0, levelEndXp - levelStartXp);
  return {
    level,
    xp,
    levelStartXp,
    levelEndXp,
    intoLevel,
    needed,
    percent: level >= MAX_LEVEL ? 100 : needed === 0 ? 100 : (intoLevel / needed) * 100,
    maxed: level >= MAX_LEVEL,
  };
}

export function getEquippedTool(
  state: GameState,
  skillId: SkillId = "woodcutting",
): UpgradeDef | null {
  const id = state.player.equippedTools?.[skillId];
  return id ? UPGRADES[id] : null;
}

export function getIntervalMultiplier(
  state: GameState,
  skillId: SkillId = "woodcutting",
): number {
  return getEquippedTool(state, skillId)?.intervalMultiplier ?? 1;
}

export function getActionDuration(state: GameState, action: ActionDef): number {
  const mastery = getMasteryPoolBonuses(
    state.player.masteryPool?.[action.skillId] ?? 0,
  );
  const branch = getCultivationBranchForSkill(action.skillId);
  const cultivation = branch
    ? getCultivationBonuses(state, branch)
    : null;
  const duration = Math.round(
    action.durationMs *
      getIntervalMultiplier(state, action.skillId) *
      mastery.intervalMultiplier *
      (cultivation?.speed ?? 1),
  );
  return Math.max(250, duration);
}

export function getOfflineActionDuration(
  state: GameState,
  action: ActionDef,
): number {
  const base = getActionDuration(state, action);
  const branch = getCultivationBranchForSkill(action.skillId);
  const offline = branch ? getCultivationBonuses(state, branch).offline : 1;
  return Math.max(250, Math.round(base / offline));
}

export type CultivationBonuses = {
  speed: number;
  xp: number;
  mastery: number;
  drop: number;
  double: number;
  inputSave: number;
  offline: number;
};

export function getCultivationBranchForSkill(
  skillId: SkillId,
): CultivationBranch | null {
  const category = SKILLS[skillId]?.category;
  if (category === "Gathering") return "breath";
  if (category === "Artisan") return "alchemy";
  return null;
}

export function getCultivationBonuses(
  state: GameState,
  branch: CultivationBranch,
): CultivationBonuses {
  const unlocked = state.player.cultivation?.unlocked ?? [];
  const bonuses: CultivationBonuses = {
    speed: 1,
    xp: 1,
    mastery: 1,
    drop: 1,
    double: 0,
    inputSave: 0,
    offline: 1,
  };

  for (const node of CULTIVATION_NODES) {
    if (node.branch !== branch || !unlocked.includes(node.id)) continue;
    bonuses.speed *= node.effect.speed ?? 1;
    bonuses.xp *= node.effect.xp ?? 1;
    bonuses.mastery *= node.effect.mastery ?? 1;
    bonuses.drop *= node.effect.drop ?? 1;
    bonuses.double += node.effect.double ?? 0;
    bonuses.inputSave += node.effect.inputSave ?? 0;
    bonuses.offline *= node.effect.offline ?? 1;
  }

  return bonuses;
}

export type MasteryPoolBonuses = {
  level: number;
  xpMultiplier: number;
  intervalMultiplier: number;
  masteryMultiplier: number;
  dropMultiplier: number;
};

export function getMasteryPoolLevel(poolXp: number): number {
  return levelForXp(Math.max(0, poolXp));
}

export function getMasteryPoolBonuses(poolXp: number): MasteryPoolBonuses {
  const level = getMasteryPoolLevel(poolXp);
  const bonuses: MasteryPoolBonuses = {
    level,
    xpMultiplier: 1,
    intervalMultiplier: 1,
    masteryMultiplier: 1,
    dropMultiplier: 1,
  };

  for (const perk of MASTERY_PERKS) {
    if (level < perk.level) break;
    bonuses.xpMultiplier *= perk.xpMultiplier;
    bonuses.intervalMultiplier *= perk.intervalMultiplier;
    bonuses.masteryMultiplier *= perk.masteryMultiplier;
    bonuses.dropMultiplier *= perk.dropMultiplier;
  }

  return bonuses;
}

export function getUpgradeById(id: UpgradeId): UpgradeDef {
  return UPGRADES[id];
}

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function formatNumber(value: number): string {
  return numberFormatter.format(Math.floor(value));
}

export function formatActionTime(ms: number): string {
  if (ms < 1000) return `${Math.max(1, Math.round(ms))}ms`;
  if (ms < 10_000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms / 1000)}s`;
}

export function formatLongDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const totalMinutes = Math.floor(totalSeconds / 60);
  if (totalMinutes < 60) {
    const seconds = totalSeconds % 60;
    return seconds > 0 ? `${totalMinutes}m ${seconds}s` : `${totalMinutes}m`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (totalHours < 24) {
    return minutes > 0 ? `${totalHours}h ${minutes}m` : `${totalHours}h`;
  }
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
}

export function formatClock(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? singular : plural;
}
