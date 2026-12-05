import {
  ACTIONS,
  ANIMALS,
  AREAS,
  BANK_SLOTS,
  CROPS,
  CULTIVATION_NODES,
  EQUIPMENT_STATS,
  FARM_PLOTS,
  ITEMS,
  MONSTERS,
  PRAYERS,
  RANCH_PENS,
  SKILLS,
  SKILL_ORDER,
  SLAYER_REWARDS,
  SLAYER_TARGETS,
  UPGRADES,
  UPGRADES_BY_SKILL,
  type ActionDef,
  type MonsterDef,
} from "./content";
import {
  getActionDuration,
  getCultivationBonuses,
  getCultivationBranchForSkill,
  getMasteryPoolBonuses,
  getOfflineActionDuration,
  levelForXp,
  MAX_LEVEL,
  XP_TABLE,
} from "./formulas";
import type {
  ActionId,
  ActionResult,
  ActivityState,
  AnimalId,
  AreaId,
  CombatSkillId,
  CombatState,
  CombatStyle,
  CropId,
  CultivationNodeId,
  DungeonId,
  EquipmentSlot,
  FarmPlot,
  GameState,
  ItemId,
  MonsterId,
  OfflineActionReport,
  OfflineCombatReport,
  OfflineReport,
  Pen,
  PrayerId,
  SkillId,
  SkillState,
  SlayerRewardId,
  UpgradeId,
} from "./types";

export const OFFLINE_CAP_MS = 24 * 60 * 60 * 1000;
export const MAX_QUEUE = 5;
export const ANIMAL_START_FEED = 5;
export const FEED_COST_PER_UNIT = 6;
export const PRAYER_DRAIN_MS = 8000;

const MAX_LOG_ENTRIES = 250;
const MAX_TICK_CYCLES = 1_000_000;
const SLOT_EFFICIENCY = [1, 0.75];

function randomSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) || 1;
}

export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function addLog(
  state: GameState,
  kind: GameState["player"]["log"][number]["kind"],
  message: string,
  at = Date.now(),
): void {
  state.player.log.push({
    id: state.player.nextLogId,
    at,
    kind,
    message,
  });
  state.player.nextLogId += 1;
  if (state.player.log.length > MAX_LOG_ENTRIES) {
    state.player.log.splice(0, state.player.log.length - MAX_LOG_ENTRIES);
  }
}

function emptySkills(): Record<SkillId, SkillState> {
  return SKILL_ORDER.reduce(
    (result, skillId) => {
      result[skillId] = { xp: 0 };
      return result;
    },
    {} as Record<SkillId, SkillState>,
  );
}

function emptyActivities(): (ActivityState | null)[] {
  return [null, null];
}

function emptyFarms(): FarmPlot[] {
  return Array.from({ length: FARM_PLOTS }, () => ({
    cropId: null,
    plantedAt: 0,
    readyAt: 0,
  }));
}

function emptyPens(): Pen[] {
  return Array.from({ length: RANCH_PENS }, () => ({
    animalId: null,
    progressMs: 0,
  }));
}

export function createInitialGame(now = Date.now(), seed = randomSeed()): GameState {
  const state: GameState = {
    version: 7,
    seed,
    rngState: seed || 1,
    createdAt: now,
    lastSavedAt: now,
    player: {
      gp: 120,
      skills: emptySkills(),
      bank: {},
      unlockedUpgrades: [],
      equippedTools: {},
      activities: emptyActivities(),
      farms: emptyFarms(),
      pens: emptyPens(),
      equipment: { weapon: null, body: null, ring: null },
      combat: null,
      prayer: { points: 0, active: "none" },
      cultivation: { breathInsight: 0, alchemyInsight: 0, unlocked: [] },
      slayerTask: null,
      slayerPoints: 0,
      slayerRewards: [],
      mastery: {},
      masteryPool: {},
      collection: { items: [], monsters: [] },
      stats: {
        actionsCompleted: 0,
        itemsGained: 0,
        gpEarned: 0,
        totalXp: 0,
        playtimeMs: 0,
      },
      log: [],
      nextLogId: 1,
    },
  };

  addLog(
    state,
    "system",
    "Welcome to Stillvale. The forest is quiet, the plots are waiting, and nobody is in a hurry.",
    now,
  );
  return state;
}

export function nextRandom(state: GameState): number {
  let t = (state.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function randomInt(state: GameState, min: number, max: number): number {
  const low = Math.ceil(Math.min(min, max));
  const high = Math.floor(Math.max(min, max));
  return low + Math.floor(nextRandom(state) * (high - low + 1));
}

export function getSkillXp(state: GameState, skillId: SkillId): number {
  return state.player.skills[skillId]?.xp ?? 0;
}

export function getSkillLevel(state: GameState, skillId: SkillId): number {
  return levelForXp(getSkillXp(state, skillId));
}

export function getPrayerMaxPoints(state: GameState): number {
  return 10 + getSkillLevel(state, "prayer") * 2;
}

export function getTotalLevel(state: GameState): number {
  return SKILL_ORDER.reduce(
    (total, skillId) => total + getSkillLevel(state, skillId),
    0,
  );
}

export function getSlotCount(state: GameState): number {
  return getTotalLevel(state) >= 50 ? SLOT_EFFICIENCY.length : 1;
}

export function getActiveSlotCount(state: GameState): number {
  return (
    state.player.activities.filter(Boolean).length +
    (state.player.combat ? 1 : 0)
  );
}

function isSlotOccupied(state: GameState, slot: number): boolean {
  return Boolean(state.player.activities[slot]) || (slot === 0 && Boolean(state.player.combat));
}

export function getSlotEfficiency(slot: number): number {
  return SLOT_EFFICIENCY[slot] ?? 1;
}

export type CombatStats = {
  maxHp: number;
  attack: number;
  maxHit: number;
  evasion: number;
  damageReduction: number;
  attackIntervalMs: number;
};

export type EquipmentBonuses = {
  attackBonus: number;
  strengthBonus: number;
  defenceBonus: number;
  damageReduction: number;
  speedMs: number | null;
};

export function getEquipmentBonuses(state: GameState): EquipmentBonuses {
  let attackBonus = 0;
  let strengthBonus = 0;
  let defenceBonus = 0;
  let damageReduction = 0;
  let speedMs: number | null = null;

  for (const slot of ["weapon", "body", "ring"] as EquipmentSlot[]) {
    const itemId = state.player.equipment[slot];
    if (!itemId) continue;
    const stats = EQUIPMENT_STATS[itemId];
    if (!stats) continue;
    attackBonus += stats.attackBonus ?? 0;
    strengthBonus += stats.strengthBonus ?? 0;
    defenceBonus += stats.defenceBonus ?? 0;
    damageReduction += stats.damageReduction ?? 0;
    if (stats.speedMs) speedMs = stats.speedMs;
  }

  return {
    attackBonus,
    strengthBonus,
    defenceBonus,
    damageReduction,
    speedMs,
  };
}

export function getPlayerCombatStats(
  state: GameState,
  style: CombatStyle = "accurate",
): CombatStats {
  const attackLevel = getSkillLevel(state, "attack");
  const strengthLevel = getSkillLevel(state, "strength");
  const defenceLevel = getSkillLevel(state, "defence");
  const hitpointsLevel = getSkillLevel(state, "hitpoints");
  const rangedLevel = getSkillLevel(state, "ranged");
  const magicLevel = getSkillLevel(state, "magic");
  const bonuses = getEquipmentBonuses(state);
  const accuracyLevel =
    style === "ranged" ? rangedLevel : style === "magic" ? magicLevel : attackLevel;
  const damageLevel =
    style === "ranged"
      ? rangedLevel
      : style === "magic"
        ? magicLevel
        : strengthLevel;
  const prayer =
    state.player.prayer?.points > 0 ? state.player.prayer.active : "none";
  let attack = 30 + accuracyLevel * 4 + bonuses.attackBonus * 2;
  let maxHit = Math.max(
    1,
    2 + Math.floor(damageLevel * 0.8) + bonuses.strengthBonus,
  );
  let evasion = 10 + defenceLevel * 3 + bonuses.defenceBonus;
  let damageReduction = bonuses.damageReduction;

  if (prayer === "accuracy") attack = Math.round(attack * 1.1);
  if (prayer === "strength") maxHit = Math.max(1, Math.round(maxHit * 1.1));
  if (prayer === "defence") evasion = Math.round(evasion * 1.1);
  if (prayer === "protection") damageReduction += 0.1;

  return {
    maxHp: 10 + hitpointsLevel * 10,
    attack,
    maxHit,
    evasion,
    damageReduction: Math.min(0.7, damageReduction),
    attackIntervalMs: Math.max(1200, bonuses.speedMs ?? 3000),
  };
}

export function getCombatMonster(combat: CombatState | null): MonsterDef | null {
  return combat ? MONSTERS[combat.monsterId] ?? null : null;
}

export function getCombatFoodOptions(state: GameState): ItemId[] {
  return (Object.entries(state.player.bank) as [ItemId, number][])
    .filter(([itemId, quantity]) => (ITEMS[itemId]?.heal ?? 0) > 0 && quantity > 0)
    .map(([itemId]) => itemId);
}

export function equipItem(
  state: GameState,
  itemId: ItemId,
  now = Date.now(),
): ActionResult {
  const item = ITEMS[itemId];
  const stats = EQUIPMENT_STATS[itemId];
  if (!item) return { ok: false, state, reason: "Unknown item." };
  if (!stats) return { ok: false, state, reason: "That item cannot be equipped." };
  if (state.player.combat) {
    return { ok: false, state, reason: "Retreat before changing equipment." };
  }
  if ((state.player.bank[itemId] ?? 0) < 1) {
    return { ok: false, state, reason: `No ${item.name} in the bank.` };
  }

  const next = cloneState(state);
  next.player.bank[itemId] -= 1;
  if (next.player.bank[itemId] <= 0) delete next.player.bank[itemId];
  const previous = next.player.equipment[stats.slot];
  if (previous) addItem(next, previous, 1);
  next.player.equipment[stats.slot] = itemId;
  addLog(next, "upgrade", `Equipped ${item.name}.`, now);
  return { ok: true, state: next };
}

export function unequipItem(
  state: GameState,
  slot: EquipmentSlot,
  now = Date.now(),
): ActionResult {
  if (state.player.combat) {
    return { ok: false, state, reason: "Retreat before changing equipment." };
  }
  const itemId = state.player.equipment[slot];
  if (!itemId) return { ok: false, state, reason: "That slot is empty." };
  const next = cloneState(state);
  addItem(next, itemId, 1);
  next.player.equipment[slot] = null;
  addLog(next, "upgrade", `Unequipped ${ITEMS[itemId].name}.`, now);
  return { ok: true, state: next };
}

function grantCombatXp(
  state: GameState,
  combat: CombatState,
  damage: number,
  now: number,
  logLevels: boolean,
  levels?: Map<SkillId, { from: number; to: number }>,
): number {
  const skillByStyle: Record<CombatStyle, CombatSkillId> = {
    accurate: "attack",
    aggressive: "strength",
    defensive: "defence",
    ranged: "ranged",
    magic: "magic",
  };
  const skillId = skillByStyle[combat.style];
  let mainXp = Math.max(1, Math.round(damage * 4));
  if (state.player.slayerTask?.monsterId === combat.monsterId) {
    mainXp = Math.round(mainXp * 1.2);
  }
  const hpXp = Math.max(1, Math.round(damage * 2));
  const main = grantXp(state, skillId, mainXp, now, logLevels);
  const hp = grantXp(state, "hitpoints", hpXp, now, logLevels);
  if (levels) {
    mergeLevels(levels, skillId, main.from, main.to);
    mergeLevels(levels, "hitpoints", hp.from, hp.to);
  }
  const gained = main.gained + hp.gained;
  combat.sessionXp += gained;
  return gained;
}

function eatFood(
  state: GameState,
  combat: CombatState,
  maxHp: number,
  now: number,
  log: boolean,
): boolean {
  if (!combat.foodItem) return false;
  const item = ITEMS[combat.foodItem];
  const heal = item?.heal ?? 0;
  if (heal <= 0) return false;
  if ((state.player.bank[combat.foodItem] ?? 0) < 1) return false;

  state.player.bank[combat.foodItem] -= 1;
  if (state.player.bank[combat.foodItem] <= 0) delete state.player.bank[combat.foodItem];
  combat.playerHp = Math.min(maxHp, combat.playerHp + heal);
  if (log) {
    addLog(
      state,
      "combat",
      `Ate ${item.name} and recovered ${heal} HP.`,
      now,
    );
  }
  return true;
}

export type CombatAdvance = {
  kills: number;
  damage: number;
  xp: number;
  loot: Partial<Record<ItemId, number>>;
  gp: number;
  died: boolean;
  dungeonComplete: boolean;
  stoppedReason?: string;
};

function finishCombat(
  state: GameState,
  result: CombatAdvance,
  reason: string,
  now: number,
  log: boolean,
): CombatAdvance {
  state.player.combat = null;
  if (log) addLog(state, "combat", reason, now);
  return { ...result, stoppedReason: reason };
}

function handleMonsterKill(
  state: GameState,
  combat: CombatState,
  monster: MonsterDef,
  result: CombatAdvance,
  now: number,
  log: boolean,
  logLevels: boolean,
  levels?: Map<SkillId, { from: number; to: number }>,
): CombatAdvance | null {
  discoverMonster(state, monster.id);
  combat.sessionKills += 1;
  result.kills += 1;

  const gp = randomInt(state, monster.gpMin, monster.gpMax);
  state.player.gp += gp;
  state.player.stats.gpEarned += gp;
  result.gp += gp;

  for (const drop of monster.drops) {
    if (nextRandom(state) <= drop.chance) {
      const quantity = drop.quantity ?? 1;
      addItem(state, drop.itemId, quantity);
      result.loot[drop.itemId] = (result.loot[drop.itemId] ?? 0) + quantity;
      combat.sessionLoot[drop.itemId] =
        (combat.sessionLoot[drop.itemId] ?? 0) + quantity;
      if (log) {
        addLog(
          state,
          "loot",
          `${monster.name} dropped ${ITEMS[drop.itemId].name} ×${quantity}.`,
          now,
        );
      }
    }
  }

  if (log) {
    addLog(
      state,
      "combat",
      `Defeated ${monster.name}${gp > 0 ? ` and found ${gp} GP` : ""}.`,
      now,
    );
  }

  if (state.player.slayerTask?.monsterId === monster.id) {
    const task = state.player.slayerTask;
    const killXp = grantXp(
      state,
      "slayer",
      Math.max(5, Math.round(monster.level * 4)),
      now,
      logLevels,
    );
    if (levels) mergeLevels(levels, "slayer", killXp.from, killXp.to);
    result.xp += killXp.gained;
    combat.sessionXp += killXp.gained;
    task.remaining = Math.max(0, task.remaining - 1);

    if (task.remaining <= 0) {
      const completionXp = grantXp(state, "slayer", task.rewardXp, now, logLevels);
      if (levels) {
        mergeLevels(levels, "slayer", completionXp.from, completionXp.to);
      }
      result.xp += completionXp.gained;
      combat.sessionXp += completionXp.gained;
      state.player.slayerPoints += task.points;
      if (log) {
        addLog(
          state,
          "combat",
          `Slayer contract complete: ${monster.name} ×${task.total}. +${task.points} Slayer points.`,
          now,
        );
      }
      state.player.slayerTask = null;
    } else if (log && task.total > 1) {
      addLog(
        state,
        "combat",
        `Slayer contract: ${task.remaining} ${monster.name} remaining.`,
        now,
      );
    }
  }

  if (combat.dungeonId) {
    const area = AREAS[combat.areaId];
    const dungeon = area.dungeon;
    if (!dungeon) {
      return finishCombat(state, result, "Dungeon data missing.", now, log);
    }
    combat.waveKills += 1;
    if (combat.waveKills >= dungeon.waves[combat.waveIndex].count) {
      combat.waveIndex += 1;
      combat.waveKills = 0;
    }
    if (combat.waveIndex >= dungeon.waves.length) {
      state.player.gp += dungeon.completionGp;
      state.player.stats.gpEarned += dungeon.completionGp;
      result.gp += dungeon.completionGp;
      if (dungeon.completionItem) {
        addItem(state, dungeon.completionItem, 1);
        result.loot[dungeon.completionItem] =
          (result.loot[dungeon.completionItem] ?? 0) + 1;
        combat.sessionLoot[dungeon.completionItem] =
          (combat.sessionLoot[dungeon.completionItem] ?? 0) + 1;
      }
      if (log) {
        addLog(
          state,
          "combat",
          `Dungeon complete: ${area.name}. Found ${dungeon.completionGp} GP and a small trophy.`,
          now,
        );
      }
      state.player.combat = null;
      return { ...result, dungeonComplete: true };
    }
    const nextMonster = dungeon.waves[combat.waveIndex].monsterId;
    combat.monsterId = nextMonster;
    combat.monsterHp = MONSTERS[nextMonster].maxHp;
    combat.monsterTimerMs = 0;
    discoverMonster(state, nextMonster);
    return null;
  }

  combat.monsterHp = monster.maxHp;
  combat.monsterTimerMs = 0;
  return null;
}

export function advanceCombat(
  state: GameState,
  elapsedMs: number,
  now: number,
  options: {
    log?: boolean;
    logLevels?: boolean;
    levels?: Map<SkillId, { from: number; to: number }>;
  } = {},
): CombatAdvance | null {
  const { log = false, logLevels = false, levels } = options;
  if (!state.player.combat) return null;

  const result: CombatAdvance = {
    kills: 0,
    damage: 0,
    xp: 0,
    loot: {},
    gp: 0,
    died: false,
    dungeonComplete: false,
  };

  let remaining = Math.max(0, elapsedMs);
  let guard = 0;

  // Advance in short steps so player and monster attacks interleave in the
  // right order, even when the caller is catching up on a long absence.
  while (remaining > 0 && guard < MAX_TICK_CYCLES) {
    guard += 1;
    const combat = state.player.combat;
    if (!combat) return result;
    const monster = MONSTERS[combat.monsterId];
    if (!monster) {
      return finishCombat(state, result, "Unknown monster.", now, log);
    }
    const stats = getPlayerCombatStats(state, combat.style);

    const step = Math.min(remaining, 500);
    remaining -= step;
    combat.playerTimerMs += step;
    combat.monsterTimerMs += step;
    combat.playerHp = Math.min(combat.playerHp, stats.maxHp);

    const prayer = state.player.prayer;
    if (prayer.active !== "none") {
      if (prayer.points > 0) {
        combat.prayerDrainMs += step;
        const drainTicks = Math.floor(combat.prayerDrainMs / PRAYER_DRAIN_MS);
        if (drainTicks > 0) {
          combat.prayerDrainMs -= drainTicks * PRAYER_DRAIN_MS;
          prayer.points = Math.max(0, prayer.points - drainTicks);
          if (prayer.points <= 0) {
            prayer.active = "none";
            if (log) {
              addLog(
                state,
                "combat",
                "Your prayer fades — you are out of prayer points.",
                now,
              );
            }
          }
        }
      } else {
        prayer.active = "none";
      }
    }

    if (combat.playerTimerMs >= stats.attackIntervalMs) {
      combat.playerTimerMs -= stats.attackIntervalMs;
      if (combat.style === "ranged" || combat.style === "magic") {
        const weaponId = state.player.equipment.weapon;
        const ammo = weaponId ? EQUIPMENT_STATS[weaponId]?.requiresAmmo : null;
        if (!ammo || (state.player.bank[ammo] ?? 0) < 1) {
          return finishCombat(
            state,
            result,
            `out of ${ammo ? ITEMS[ammo].name : "ammunition"}`,
            now,
            log,
          );
        }
        state.player.bank[ammo] -= 1;
        if (state.player.bank[ammo] <= 0) delete state.player.bank[ammo];
      }
      const hitChance = Math.min(
        0.95,
        Math.max(0.05, stats.attack / (stats.attack + monster.evasion)),
      );
      if (nextRandom(state) <= hitChance) {
        const damage = randomInt(state, 1, stats.maxHit);
        combat.monsterHp -= damage;
        combat.sessionDamage += damage;
        result.damage += damage;
        result.xp += grantCombatXp(state, combat, damage, now, logLevels, levels);

        if (combat.monsterHp <= 0) {
          const finished = handleMonsterKill(
            state,
            combat,
            monster,
            result,
            now,
            log,
            logLevels,
            levels,
          );
          if (finished) return finished;
          if (!state.player.combat) return result;
        }
      }
    }

    const current = state.player.combat;
    if (!current) return result;
    const currentMonster = MONSTERS[current.monsterId];

    if (current.monsterTimerMs >= currentMonster.intervalMs) {
      current.monsterTimerMs -= currentMonster.intervalMs;
      const hitChance = Math.min(
        0.95,
        Math.max(0.05, currentMonster.accuracy / (currentMonster.accuracy + stats.evasion)),
      );
      if (nextRandom(state) <= hitChance) {
        const raw = randomInt(state, 1, currentMonster.maxHit);
        const damage = Math.max(
          1,
          Math.round(raw * (1 - stats.damageReduction)),
        );
        current.playerHp -= damage;
        if (log) {
          addLog(
            state,
            "combat",
            `${currentMonster.name} hits you for ${damage} damage.`,
            now,
          );
        }
        if (current.playerHp <= 0) {
          result.died = true;
          return finishCombat(
            state,
            result,
            "You were defeated. You wake up in the village with your gear intact.",
            now,
            log,
          );
        }
        const threshold = (stats.maxHp * current.autoEatPercent) / 100;
        if (current.playerHp <= threshold) {
          eatFood(state, current, stats.maxHp, now, log);
        }
      }
    }
  }

  return result;
}

export function startCombat(
  state: GameState,
  areaId: AreaId,
  monsterId: MonsterId,
  style: CombatStyle,
  foodItem: ItemId | null,
  autoEatPercent: number,
  dungeonId: DungeonId | null = null,
  now = Date.now(),
): ActionResult {
  if (state.player.combat) {
    return { ok: false, state, reason: "You are already in combat." };
  }
  if (state.player.activities[0]) {
    return {
      ok: false,
      state,
      reason: "Focus slot 1 is busy. Stop it before starting combat.",
    };
  }
  const area = AREAS[areaId];
  if (!area) return { ok: false, state, reason: "Unknown area." };

  let targetMonster = monsterId;
  if (dungeonId) {
    const dungeon = area.dungeon;
    if (!dungeon) return { ok: false, state, reason: "That area has no dungeon." };
    targetMonster = dungeon.waves[0].monsterId;
  } else if (!area.monsters.includes(monsterId)) {
    return { ok: false, state, reason: "That monster is not in this area." };
  }

  const monster = MONSTERS[targetMonster];
  if (!monster) return { ok: false, state, reason: "Unknown monster." };

  const weaponId = state.player.equipment.weapon;
  const weaponStats = weaponId ? EQUIPMENT_STATS[weaponId] : null;
  if (style === "ranged" || style === "magic") {
    const expectedAmmo = style === "ranged" ? "arrow" : "arcane_rune";
    if (weaponStats?.requiresAmmo !== expectedAmmo) {
      return {
        ok: false,
        state,
        reason:
          style === "ranged"
            ? "Equip a bow before using ranged combat."
            : "Equip a staff before using magic.",
      };
    }
    if ((state.player.bank[expectedAmmo] ?? 0) < 1) {
      return {
        ok: false,
        state,
        reason: `Need ${ITEMS[expectedAmmo].name} for ${style} combat.`,
      };
    }
  }

  if (foodItem) {
    if ((ITEMS[foodItem]?.heal ?? 0) <= 0) {
      return { ok: false, state, reason: "That item cannot be eaten." };
    }
    if ((state.player.bank[foodItem] ?? 0) < 1) {
      return { ok: false, state, reason: "No food of that kind in the bank." };
    }
  }

  const stats = getPlayerCombatStats(state, style);
  const next = cloneState(state);
  discoverMonster(next, targetMonster);
  next.player.combat = {
    monsterId: targetMonster,
    areaId,
    dungeonId,
    waveIndex: 0,
    waveKills: 0,
    playerHp: stats.maxHp,
    monsterHp: monster.maxHp,
    playerTimerMs: 0,
    monsterTimerMs: 0,
    prayerDrainMs: 0,
    style,
    foodItem,
    autoEatPercent: Math.max(0, Math.min(100, autoEatPercent)),
    startedAt: now,
    sessionKills: 0,
    sessionDamage: 0,
    sessionXp: 0,
    sessionLoot: {},
  };
  addLog(
    next,
    "combat",
    dungeonId
      ? `Entered ${area.name}. First wave: ${monster.name}.`
      : `Combat started: ${monster.name} in ${area.name}.`,
    now,
  );
  return { ok: true, state: next };
}

export function stopCombat(state: GameState, now = Date.now()): GameState {
  if (!state.player.combat) return state;
  const next = cloneState(state);
  const monster = MONSTERS[next.player.combat?.monsterId ?? "rat"];
  next.player.combat = null;
  addLog(next, "combat", `Retreated from ${monster.name}.`, now);
  return next;
}

export function setCombatSettings(
  state: GameState,
  style: CombatStyle,
  foodItem: ItemId | null,
  autoEatPercent: number,
): ActionResult {
  if (!state.player.combat) {
    return { ok: false, state, reason: "No combat is running." };
  }
  if (foodItem && (ITEMS[foodItem]?.heal ?? 0) <= 0) {
    return { ok: false, state, reason: "That item cannot be eaten." };
  }
  const next = cloneState(state);
  const combat = next.player.combat;
  if (!combat) return { ok: false, state, reason: "No combat is running." };
  combat.style = style;
  combat.foodItem = foodItem;
  combat.autoEatPercent = Math.max(0, Math.min(100, autoEatPercent));
  return { ok: true, state: next };
}

export function setPrayer(
  state: GameState,
  prayerId: PrayerId,
  now = Date.now(),
): ActionResult {
  if (prayerId !== "none" && !PRAYERS.some((prayer) => prayer.id === prayerId)) {
    return { ok: false, state, reason: "Unknown prayer." };
  }
  if (prayerId !== "none" && state.player.prayer.points <= 0) {
    return {
      ok: false,
      state,
      reason: "No prayer points. Bury bones or meditate at the shrine.",
    };
  }

  const next = cloneState(state);
  next.player.prayer.active = prayerId;
  if (prayerId === "none") {
    addLog(next, "system", "Prayer ended.", now);
  } else {
    const prayer = PRAYERS.find((entry) => entry.id === prayerId);
    addLog(next, "system", `Prayer: ${prayer?.name ?? prayerId}.`, now);
  }
  return { ok: true, state: next };
}

export function assignSlayerTask(
  state: GameState,
  monsterId: MonsterId,
  now = Date.now(),
): ActionResult {
  if (state.player.slayerTask) {
    return {
      ok: false,
      state,
      reason: "Finish or abandon your current Slayer contract first.",
    };
  }
  const target = SLAYER_TARGETS.find((entry) => entry.monsterId === monsterId);
  if (!target) {
    return { ok: false, state, reason: "That creature is not a Slayer target." };
  }
  const slayerLevel = getSkillLevel(state, "slayer");
  if (slayerLevel < target.level) {
    return {
      ok: false,
      state,
      reason: `Requires Slayer level ${target.level}.`,
    };
  }
  const monster = MONSTERS[monsterId];
  if (!monster) return { ok: false, state, reason: "Unknown monster." };

  const total = Math.max(5, Math.min(30, 5 + Math.floor(slayerLevel / 4)));
  const rewardXp = Math.max(
    50,
    Math.round(total * (10 + monster.level * 3)),
  );
  const points = Math.max(1, 2 + Math.floor(monster.level / 10));

  const next = cloneState(state);
  next.player.slayerTask = {
    monsterId,
    remaining: total,
    total,
    rewardXp,
    points,
  };
  addLog(
    next,
    "system",
    `Slayer contract accepted: ${monster.name} ×${total}.`,
    now,
  );
  return { ok: true, state: next };
}

export function abandonSlayerTask(
  state: GameState,
  now = Date.now(),
): GameState {
  if (!state.player.slayerTask) return state;
  const next = cloneState(state);
  const monster = MONSTERS[next.player.slayerTask?.monsterId ?? "rat"];
  next.player.slayerTask = null;
  addLog(next, "system", `Abandoned the ${monster.name} contract.`, now);
  return next;
}

export function buySlayerReward(
  state: GameState,
  rewardId: SlayerRewardId,
  now = Date.now(),
): ActionResult {
  const reward = SLAYER_REWARDS.find((entry) => entry.id === rewardId);
  if (!reward) return { ok: false, state, reason: "Unknown Slayer reward." };
  if (state.player.slayerRewards.includes(rewardId)) {
    return { ok: false, state, reason: "You already own that reward." };
  }
  if (state.player.slayerPoints < reward.cost) {
    return {
      ok: false,
      state,
      reason: `Need ${reward.cost - state.player.slayerPoints} more Slayer points.`,
    };
  }

  const next = cloneState(state);
  next.player.slayerPoints -= reward.cost;
  next.player.slayerRewards.push(rewardId);
  addItem(next, reward.itemId, 1);
  addLog(next, "upgrade", `Redeemed ${reward.name}.`, now);
  return { ok: true, state: next };
}

export function learnCultivationNode(
  state: GameState,
  nodeId: CultivationNodeId,
  now = Date.now(),
): ActionResult {
  const node = CULTIVATION_NODES.find((entry) => entry.id === nodeId);
  if (!node) return { ok: false, state, reason: "Unknown cultivation insight." };
  if (state.player.cultivation.unlocked.includes(nodeId)) {
    return { ok: false, state, reason: "That insight is already learned." };
  }
  const level = getSkillLevel(state, "cultivation");
  if (level < node.level) {
    return {
      ok: false,
      state,
      reason: `Requires Cultivation level ${node.level}.`,
    };
  }
  const currentInsight =
    node.branch === "breath"
      ? state.player.cultivation.breathInsight
      : state.player.cultivation.alchemyInsight;
  if (currentInsight < node.cost) {
    return {
      ok: false,
      state,
      reason: `Need ${node.cost - currentInsight} more ${
        node.branch === "breath" ? "Breath" : "Inner Alchemy"
      } insight.`,
    };
  }

  const next = cloneState(state);
  if (node.branch === "breath") {
    next.player.cultivation.breathInsight -= node.cost;
  } else {
    next.player.cultivation.alchemyInsight -= node.cost;
  }
  next.player.cultivation.unlocked.push(nodeId);
  addLog(next, "upgrade", `Cultivation insight learned: ${node.name}.`, now);
  return { ok: true, state: next };
}

export function getFirstActiveActivity(state: GameState): ActivityState | null {
  return (
    state.player.activities.find(
      (activity): activity is ActivityState => activity !== null,
    ) ?? null
  );
}

export function getActivityForSkill(
  state: GameState,
  skillId: SkillId,
): ActivityState | null {
  return (
    state.player.activities.find(
      (activity): activity is ActivityState =>
        activity !== null && activity.skillId === skillId,
    ) ?? null
  );
}

export function getActivityAction(activity: ActivityState | null): ActionDef | null {
  return activity ? ACTIONS[activity.actionId] ?? null : null;
}

export function getActivityDuration(state: GameState): number {
  const action = getActivityAction(getFirstActiveActivity(state));
  return action ? getActionDuration(state, action) : 0;
}

type CycleOptions = {
  logLevels?: boolean;
  logDrops?: boolean;
};

type CycleResult =
  | {
      ok: true;
      xp: number;
      items: Partial<Record<ItemId, number>>;
      gp: number;
      insight: number;
      levels: { from: number; to: number };
    }
  | { ok: false; missing: ItemId };

function addItem(state: GameState, itemId: ItemId, quantity: number): void {
  if (quantity <= 0) return;
  state.player.bank[itemId] = (state.player.bank[itemId] ?? 0) + quantity;
  state.player.stats.itemsGained += quantity;
  if (!state.player.collection.items.includes(itemId)) {
    state.player.collection.items.push(itemId);
  }
}

function discoverMonster(state: GameState, monsterId: MonsterId): void {
  if (!state.player.collection.monsters.includes(monsterId)) {
    state.player.collection.monsters.push(monsterId);
  }
}

export function getMasteryXp(state: GameState, actionId: ActionId): number {
  return state.player.mastery[actionId] ?? 0;
}

export function getMasteryLevel(state: GameState, actionId: ActionId): number {
  return levelForXp(getMasteryXp(state, actionId));
}

export function getMasteryXpMultiplier(
  state: GameState,
  actionId: ActionId,
): number {
  const level = getMasteryLevel(state, actionId);
  return 1 + Math.max(0, level - 1) * 0.002;
}

export function getMasteryPoolXp(state: GameState, skillId: SkillId): number {
  return state.player.masteryPool[skillId] ?? 0;
}

function grantMastery(
  state: GameState,
  action: ActionDef,
  at: number,
  logLevels: boolean,
): number {
  const beforeXp = getMasteryXp(state, action.id);
  const beforeLevel = levelForXp(beforeXp);
  const pool = getMasteryPoolBonuses(
    state.player.masteryPool[action.skillId] ?? 0,
  );
  const branch = getCultivationBranchForSkill(action.skillId);
  const cultivation = branch ? getCultivationBonuses(state, branch) : null;
  const gain = Math.max(
    1,
    Math.round(
      action.xp *
        1.5 *
        pool.masteryMultiplier *
        (cultivation?.mastery ?? 1),
    ),
  );
  const afterXp = Math.min(XP_TABLE[MAX_LEVEL], beforeXp + gain);
  state.player.mastery[action.id] = afterXp;
  state.player.masteryPool[action.skillId] =
    (state.player.masteryPool[action.skillId] ?? 0) + gain;
  const afterLevel = levelForXp(afterXp);
  if (logLevels && afterLevel > beforeLevel) {
    for (let level = beforeLevel + 1; level <= afterLevel; level += 1) {
      addLog(state, "mastery", `${action.name} mastery reached level ${level}.`, at);
    }
  }
  return gain;
}

function grantXp(
  state: GameState,
  skillId: SkillId,
  amount: number,
  at: number,
  logLevels: boolean,
): { from: number; to: number; gained: number } {
  const skill = state.player.skills[skillId];
  if (!skill) return { from: 1, to: 1, gained: 0 };

  const beforeXp = skill.xp;
  const beforeLevel = levelForXp(beforeXp);
  const cap = XP_TABLE[MAX_LEVEL];
  const afterXp = Math.min(cap, beforeXp + Math.max(0, amount));
  const afterLevel = levelForXp(afterXp);

  skill.xp = afterXp;
  const gained = afterXp - beforeXp;
  state.player.stats.totalXp += gained;

  if (logLevels && afterLevel > beforeLevel) {
    for (let level = beforeLevel + 1; level <= afterLevel; level += 1) {
      addLog(state, "level", `${SKILLS[skillId].name} reached level ${level}.`, at);
    }
  }

  return { from: beforeLevel, to: afterLevel, gained };
}

function mergeLevels(
  levels: Map<SkillId, { from: number; to: number }>,
  skillId: SkillId,
  from: number,
  to: number,
): void {
  if (to <= from) return;
  const existing = levels.get(skillId);
  if (existing) {
    existing.to = Math.max(existing.to, to);
  } else {
    levels.set(skillId, { from, to });
  }
}

function consumeInputs(
  state: GameState,
  action: ActionDef,
): { ok: true } | { ok: false; missing: ItemId } {
  for (const input of action.inputs) {
    if ((state.player.bank[input.itemId] ?? 0) < input.quantity) {
      return { ok: false, missing: input.itemId };
    }
  }

  const branch = getCultivationBranchForSkill(action.skillId);
  const inputSave = branch
    ? getCultivationBonuses(state, branch).inputSave
    : 0;

  for (const input of action.inputs) {
    if (inputSave > 0 && nextRandom(state) < inputSave) continue;
    state.player.bank[input.itemId] -= input.quantity;
    if (state.player.bank[input.itemId] <= 0) {
      delete state.player.bank[input.itemId];
    }
  }

  return { ok: true };
}

function missingInputMessage(action: ActionDef, missing: ItemId): string {
  const input = action.inputs.find((entry) => entry.itemId === missing);
  return `out of ${ITEMS[missing].name}${input ? ` (${input.quantity} per action)` : ""}`;
}

function completeCycle(
  state: GameState,
  action: ActionDef,
  at: number,
  options: CycleOptions = {},
  slot?: number,
): CycleResult {
  const { logLevels = true, logDrops = true } = options;
  const consumed = consumeInputs(state, action);
  if (!consumed.ok) return consumed;

  const activity =
    slot !== undefined ? state.player.activities[slot] : null;
  const masteryMultiplier = getMasteryXpMultiplier(state, action.id);
  const pool = getMasteryPoolBonuses(
    state.player.masteryPool[action.skillId] ?? 0,
  );
  const branch = getCultivationBranchForSkill(action.skillId);
  const cultivation = branch ? getCultivationBonuses(state, branch) : null;
  const xpAmount = Math.max(
    1,
    Math.round(
      action.xp *
        masteryMultiplier *
        pool.xpMultiplier *
        (cultivation?.xp ?? 1),
    ),
  );
  const xpResult = grantXp(state, action.skillId, xpAmount, at, logLevels);
  const items: Partial<Record<ItemId, number>> = {};
  let gp = 0;
  let insight = 0;

  if (action.gp > 0) {
    gp = action.gp;
    state.player.gp += gp;
    state.player.stats.gpEarned += gp;
  }

  if (action.prayerPoints > 0) {
    const maxPoints = getPrayerMaxPoints(state);
    state.player.prayer.points = Math.min(
      maxPoints,
      state.player.prayer.points + action.prayerPoints,
    );
  }

  if (action.insightBranch && action.insight > 0) {
    insight = action.insight;
    if (action.insightBranch === "breath") {
      state.player.cultivation.breathInsight += insight;
    } else {
      state.player.cultivation.alchemyInsight += insight;
    }
  }

  for (const output of action.outputs) {
    const doubled =
      cultivation &&
      cultivation.double > 0 &&
      nextRandom(state) < cultivation.double
        ? 2
        : 1;
    const quantity = output.quantity * doubled;
    addItem(state, output.itemId, quantity);
    items[output.itemId] = (items[output.itemId] ?? 0) + quantity;
  }

  for (const drop of action.drops) {
    if (
      nextRandom(state) <=
      Math.min(1, drop.chance * pool.dropMultiplier * (cultivation?.drop ?? 1))
    ) {
      const quantity = drop.quantity ?? 1;
      addItem(state, drop.itemId, quantity);
      items[drop.itemId] = (items[drop.itemId] ?? 0) + quantity;
      if (logDrops) {
        addLog(
          state,
          "loot",
          `Found a rare drop: ${ITEMS[drop.itemId].name} ×${quantity}.`,
          at,
        );
      }
    }
  }

  state.player.stats.actionsCompleted += 1;
  if (activity) {
    activity.sessionXp += xpResult.gained;
    activity.sessionItems += Object.values(items).reduce(
      (sum, quantity) => sum + (quantity ?? 0),
      0,
    );
    activity.sessionCycles += 1;
  }

  grantMastery(state, action, at, logLevels);

  return {
    ok: true,
    xp: xpResult.gained,
    items,
    gp,
    insight,
    levels: xpResult,
  };
}

function canStartAction(state: GameState, action: ActionDef): string | null {
  if (getSkillLevel(state, action.skillId) < action.level) {
    return `Requires ${SKILLS[action.skillId].name} level ${action.level}.`;
  }
  for (const input of action.inputs) {
    const have = state.player.bank[input.itemId] ?? 0;
    if (have < input.quantity) {
      return `Need ${input.quantity - have} more ${ITEMS[input.itemId].name}.`;
    }
  }
  return null;
}

function stopSlotInternal(
  state: GameState,
  slot: number,
  now: number,
  reason?: string,
): void {
  const activity = state.player.activities[slot];
  const action = getActivityAction(activity);
  state.player.activities[slot] = null;
  if (action) {
    addLog(
      state,
      "system",
      `Stopped ${action.name.toLowerCase()}${reason ? ` — ${reason}` : ""}.`,
      now,
    );
  }
}

function advanceQueueOrStop(
  state: GameState,
  slot: number,
  now: number,
  reason: string | undefined,
  log: boolean,
): boolean {
  const activity = state.player.activities[slot];
  if (!activity) return false;
  const previous = ACTIONS[activity.actionId];
  const queue = [...activity.queue];

  while (queue.length > 0) {
    const nextId = queue.shift();
    if (!nextId) continue;
    const next = ACTIONS[nextId];
    if (!next) continue;
    const blocked = canStartAction(state, next);
    if (blocked) {
      if (log) addLog(state, "system", `Queue skipped ${next.name} — ${blocked}`, now);
      continue;
    }

    activity.actionId = next.id;
    activity.skillId = next.skillId;
    activity.progressMs = 0;
    activity.startedAt = now;
    activity.sessionXp = 0;
    activity.sessionItems = 0;
    activity.sessionCycles = 0;
    activity.queue = queue;
    if (log) addLog(state, "system", `Queue: started ${next.name}.`, now);
    return true;
  }

  state.player.activities[slot] = null;
  if (log) {
    addLog(
      state,
      "system",
      `Stopped ${previous.name.toLowerCase()}${reason ? ` — ${reason}` : ""}.`,
      now,
    );
  }
  return false;
}

function advanceActivitySlot(
  state: GameState,
  slot: number,
  elapsedMs: number,
  now: number,
): void {
  const activity = state.player.activities[slot];
  if (!activity) return;
  let action = ACTIONS[activity.actionId];
  if (!action) {
    state.player.activities[slot] = null;
    return;
  }

  const efficiency = getSlotEfficiency(slot);
  activity.progressMs += elapsedMs * efficiency;

  let guard = 0;
  while (guard < MAX_TICK_CYCLES) {
    guard += 1;
    const duration = getActionDuration(state, action);
    if (activity.progressMs < duration) break;

    const result = completeCycle(state, action, now, {}, slot);
    if (!result.ok) {
      advanceQueueOrStop(
        state,
        slot,
        now,
        missingInputMessage(action, result.missing),
        true,
      );
      return;
    }

    activity.progressMs -= duration;

    if (!activity.repeat) {
      advanceQueueOrStop(state, slot, now, "one cycle complete", true);
      return;
    }

    action = ACTIONS[activity.actionId];
    if (!action) {
      state.player.activities[slot] = null;
      return;
    }
  }

  if (activity.progressMs > getActionDuration(state, action)) {
    activity.progressMs = getActionDuration(state, action);
  }
}

export function tick(state: GameState, elapsedMs: number, now = Date.now()): GameState {
  const elapsed = Math.max(0, Math.min(OFFLINE_CAP_MS, elapsedMs));
  if (elapsed === 0) return state;

  const next = cloneState(state);
  next.player.stats.playtimeMs += elapsed;

  for (let slot = 0; slot < next.player.activities.length; slot += 1) {
    advanceActivitySlot(next, slot, elapsed, now);
  }

  advanceCombat(next, elapsed, now, { log: true, logLevels: true });
  advancePens(next, elapsed, now, { log: true, logLevels: true });
  return next;
}

export function startActivity(
  state: GameState,
  actionId: ActionId,
  slot?: number,
  now = Date.now(),
): ActionResult {
  const action = ACTIONS[actionId];
  if (!action) {
    return { ok: false, state, reason: "Unknown action." };
  }

  const blocked = canStartAction(state, action);
  if (blocked) {
    return { ok: false, state, reason: blocked };
  }

  const slotCount = getSlotCount(state);
  let target = slot;
  if (target !== undefined) {
    if (target < 0 || target >= slotCount) {
      return {
        ok: false,
        state,
        reason: target === 1 ? "Second focus slot unlocks at total level 50." : "Invalid slot.",
      };
    }
    if (state.player.activities[target] || isSlotOccupied(state, target)) {
      return {
        ok: false,
        state,
        reason:
          target === 0 && state.player.combat
            ? "Focus slot 1 is busy with combat."
            : "That focus slot is already busy.",
      };
    }
  } else {
    target = [...state.player.activities.keys()]
      .slice(0, slotCount)
      .find((index) => !isSlotOccupied(state, index));
    if (target === undefined) {
      return { ok: false, state, reason: "Both focus slots are busy." };
    }
  }

  const next = cloneState(state);
  next.player.activities[target] = {
    skillId: action.skillId,
    actionId,
    progressMs: 0,
    startedAt: now,
    sessionXp: 0,
    sessionItems: 0,
    sessionCycles: 0,
    repeat: true,
    queue: [],
  };

  addLog(next, "system", `Started ${action.name.toLowerCase()} in slot ${target + 1}.`, now);
  return { ok: true, state: next };
}

export function stopActivity(
  state: GameState,
  slot?: number,
  now = Date.now(),
): GameState {
  if (slot === undefined) {
    const next = cloneState(state);
    for (let index = 0; index < next.player.activities.length; index += 1) {
      if (next.player.activities[index]) stopSlotInternal(next, index, now);
    }
    return next;
  }

  if (!state.player.activities[slot]) return state;
  const next = cloneState(state);
  stopSlotInternal(next, slot, now);
  return next;
}

export function setRepeat(
  state: GameState,
  slot: number,
  repeat: boolean,
): ActionResult {
  if (!state.player.activities[slot]) {
    return { ok: false, state, reason: "That focus slot is empty." };
  }
  const next = cloneState(state);
  const activity = next.player.activities[slot];
  if (!activity) return { ok: false, state, reason: "That focus slot is empty." };
  activity.repeat = repeat;
  return { ok: true, state: next };
}

export function queueAction(
  state: GameState,
  slot: number,
  actionId: ActionId,
  now = Date.now(),
): ActionResult {
  const activity = state.player.activities[slot];
  if (!activity) {
    return { ok: false, state, reason: "Start an activity before queuing another." };
  }
  const action = ACTIONS[actionId];
  if (!action) return { ok: false, state, reason: "Unknown action." };
  if (getSkillLevel(state, action.skillId) < action.level) {
    return {
      ok: false,
      state,
      reason: `Requires ${SKILLS[action.skillId].name} level ${action.level}.`,
    };
  }
  if (activity.queue.length >= MAX_QUEUE) {
    return { ok: false, state, reason: `Queue is limited to ${MAX_QUEUE} actions.` };
  }

  const next = cloneState(state);
  next.player.activities[slot]?.queue.push(actionId);
  addLog(next, "system", `Queued ${action.name} in slot ${slot + 1}.`, now);
  return { ok: true, state: next };
}

export function clearQueue(state: GameState, slot: number): GameState {
  if (!state.player.activities[slot]) return state;
  const next = cloneState(state);
  const activity = next.player.activities[slot];
  if (activity) activity.queue = [];
  return next;
}

export function removeQueuedAction(
  state: GameState,
  slot: number,
  index: number,
): GameState {
  if (!state.player.activities[slot]) return state;
  const next = cloneState(state);
  const activity = next.player.activities[slot];
  if (activity && index >= 0 && index < activity.queue.length) {
    activity.queue.splice(index, 1);
  }
  return next;
}

// ---------------------------------------------------------------------------
// Passive: farming and ranching
// ---------------------------------------------------------------------------

export function getReadyCropCount(state: GameState, now = Date.now()): number {
  return state.player.farms.filter(
    (plot) => plot.cropId && plot.readyAt <= now,
  ).length;
}

export function getNewlyReadyCrops(
  state: GameState,
  from: number,
  now: number,
): number {
  return state.player.farms.filter(
    (plot) => plot.cropId && plot.readyAt > from && plot.readyAt <= now,
  ).length;
}

export function plantCrop(
  state: GameState,
  plotIndex: number,
  cropId: CropId,
  now = Date.now(),
): ActionResult {
  const crop = CROPS[cropId];
  const plot = state.player.farms[plotIndex];
  if (!crop) return { ok: false, state, reason: "Unknown crop." };
  if (!plot) return { ok: false, state, reason: "That plot does not exist." };
  if (plot.cropId) return { ok: false, state, reason: "That plot is already in use." };
  if (getSkillLevel(state, "farming") < crop.level) {
    return {
      ok: false,
      state,
      reason: `Requires Farming level ${crop.level}.`,
    };
  }
  if ((state.player.bank[crop.seedItem] ?? 0) < 1) {
    return {
      ok: false,
      state,
      reason: `Need a ${ITEMS[crop.seedItem].name}.`,
    };
  }

  const next = cloneState(state);
  next.player.bank[crop.seedItem] -= 1;
  if (next.player.bank[crop.seedItem] <= 0) delete next.player.bank[crop.seedItem];
  next.player.farms[plotIndex] = {
    cropId,
    plantedAt: now,
    readyAt: now + crop.growthMs,
  };
  addLog(next, "passive", `Planted ${crop.name} in plot ${plotIndex + 1}.`, now);
  return { ok: true, state: next };
}

export function harvestPlot(
  state: GameState,
  plotIndex: number,
  now = Date.now(),
): ActionResult {
  const plot = state.player.farms[plotIndex];
  if (!plot || !plot.cropId) {
    return { ok: false, state, reason: "That plot is empty." };
  }
  if (plot.readyAt > now) {
    return { ok: false, state, reason: "That crop is still growing." };
  }
  const crop = CROPS[plot.cropId];
  const next = cloneState(state);
  addItem(next, crop.produceItem, crop.yieldQty);
  addItem(next, crop.seedItem, crop.seedReturn);
  const xp = grantXp(next, "farming", crop.xp, now, true);
  next.player.stats.actionsCompleted += 1;
  next.player.farms[plotIndex] = { cropId: null, plantedAt: 0, readyAt: 0 };
  addLog(
    next,
    "passive",
    `Harvested ${crop.name} ×${crop.yieldQty} and recovered ${crop.seedReturn} seed${
      crop.seedReturn === 1 ? "" : "s"
    } for ${xp.gained} Farming XP.`,
    now,
  );
  return { ok: true, state: next };
}

export function harvestAll(state: GameState, now = Date.now()): ActionResult {
  const next = cloneState(state);
  let harvested = 0;
  let xpGained = 0;
  const items: Partial<Record<ItemId, number>> = {};

  for (let index = 0; index < next.player.farms.length; index += 1) {
    const plot = next.player.farms[index];
    if (!plot.cropId || plot.readyAt > now) continue;
    const crop = CROPS[plot.cropId];
    addItem(next, crop.produceItem, crop.yieldQty);
    addItem(next, crop.seedItem, crop.seedReturn);
    const xp = grantXp(next, "farming", crop.xp, now, true);
    xpGained += xp.gained;
    items[crop.produceItem] = (items[crop.produceItem] ?? 0) + crop.yieldQty;
    next.player.stats.actionsCompleted += 1;
    next.player.farms[index] = { cropId: null, plantedAt: 0, readyAt: 0 };
    harvested += 1;
  }

  if (harvested === 0) {
    return { ok: false, state, reason: "No crops are ready." };
  }

  addLog(
    next,
    "passive",
    `Harvested ${harvested} plot${harvested === 1 ? "" : "s"} for ${xpGained} Farming XP.`,
    now,
  );
  return { ok: true, state: next };
}

export function buySeed(
  state: GameState,
  cropId: CropId,
  quantity: number,
  now = Date.now(),
): ActionResult {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, state, reason: "Unknown seed." };
  if (getSkillLevel(state, "farming") < crop.level) {
    return { ok: false, state, reason: `Requires Farming level ${crop.level}.` };
  }
  const amount = Math.max(1, Math.floor(quantity));
  const cost = crop.seedCost * amount;
  if (state.player.gp < cost) {
    return { ok: false, state, reason: `Need ${cost - state.player.gp} more GP.` };
  }

  const next = cloneState(state);
  next.player.gp -= cost;
  addItem(next, crop.seedItem, amount);
  addLog(
    next,
    "system",
    `Bought ${ITEMS[crop.seedItem].name} ×${amount} for ${cost} GP.`,
    now,
  );
  return { ok: true, state: next };
}

export function buyAnimal(
  state: GameState,
  penIndex: number,
  animalId: AnimalId,
  now = Date.now(),
): ActionResult {
  const animal = ANIMALS[animalId];
  const pen = state.player.pens[penIndex];
  if (!animal) return { ok: false, state, reason: "Unknown animal." };
  if (!pen) return { ok: false, state, reason: "That pen does not exist." };
  if (pen.animalId) return { ok: false, state, reason: "That pen is already occupied." };
  if (getSkillLevel(state, "ranching") < animal.level) {
    return { ok: false, state, reason: `Requires Ranching level ${animal.level}.` };
  }
  if (state.player.gp < animal.costGp) {
    return {
      ok: false,
      state,
      reason: `Need ${animal.costGp - state.player.gp} more GP.`,
    };
  }

  const next = cloneState(state);
  next.player.gp -= animal.costGp;
  next.player.pens[penIndex] = { animalId, progressMs: 0 };
  addItem(next, animal.feedItem, ANIMAL_START_FEED);
  addLog(
    next,
    "passive",
    `Bought a ${animal.name} for pen ${penIndex + 1} and filled the trough with ${ANIMAL_START_FEED} feed.`,
    now,
  );
  return { ok: true, state: next };
}

export function buyFeed(
  state: GameState,
  quantity = 10,
  now = Date.now(),
): ActionResult {
  const amount = Math.max(1, Math.floor(quantity));
  const cost = amount * FEED_COST_PER_UNIT;
  if (state.player.gp < cost) {
    return { ok: false, state, reason: `Need ${cost - state.player.gp} more GP.` };
  }
  const next = cloneState(state);
  next.player.gp -= cost;
  addItem(next, "wheat", amount);
  addLog(next, "system", `Bought Wheat ×${amount} for ${cost} GP.`, now);
  return { ok: true, state: next };
}

type PenOptions = {
  log?: boolean;
  logLevels?: boolean;
  levels?: Map<SkillId, { from: number; to: number }>;
};

type PenResult = {
  items: Partial<Record<ItemId, number>>;
  xp: number;
  paused: boolean;
};

export function advancePens(
  state: GameState,
  elapsedMs: number,
  now: number,
  options: PenOptions = {},
): PenResult {
  const { log = false, logLevels = false, levels } = options;
  const items: Partial<Record<ItemId, number>> = {};
  let xp = 0;
  let paused = false;

  for (const pen of state.player.pens) {
    if (!pen.animalId) continue;
    const animal = ANIMALS[pen.animalId];
    pen.progressMs += elapsedMs;
    let produced = 0;

    while (pen.progressMs >= animal.cycleMs) {
      const feed = state.player.bank[animal.feedItem] ?? 0;
      if (feed < animal.feedPerCycle) {
        pen.progressMs = animal.cycleMs;
        paused = true;
        break;
      }
      state.player.bank[animal.feedItem] = feed - animal.feedPerCycle;
      if (state.player.bank[animal.feedItem] <= 0) {
        delete state.player.bank[animal.feedItem];
      }
      addItem(state, animal.productItem, animal.productQty);
      const xpResult = grantXp(state, "ranching", animal.xp, now, logLevels);
      xp += xpResult.gained;
      if (levels) {
        mergeLevels(levels, "ranching", xpResult.from, xpResult.to);
      }
      produced += 1;
      pen.progressMs -= animal.cycleMs;
    }

    if (produced > 0) {
      items[animal.productItem] =
        (items[animal.productItem] ?? 0) + animal.productQty * produced;
      if (log) {
        addLog(
          state,
          "passive",
          `${animal.name} produced ${ITEMS[animal.productItem].name} ×${
            animal.productQty * produced
          }.`,
          now,
        );
      }
    }
  }

  return { items, xp, paused };
}

// ---------------------------------------------------------------------------
// Offline simulation
// ---------------------------------------------------------------------------

function simulateSlotOffline(
  state: GameState,
  slot: number,
  elapsedMs: number,
  now: number,
  levels: Map<SkillId, { from: number; to: number }>,
): OfflineActionReport[] {
  let activity = state.player.activities[slot];
  if (!activity) return [];

  const reports: OfflineActionReport[] = [];
  let action = ACTIONS[activity.actionId];
  if (!action) {
    state.player.activities[slot] = null;
    return reports;
  }

  const efficiency = getSlotEfficiency(slot);
  let budget = activity.progressMs + elapsedMs * efficiency;
  let current: OfflineActionReport = {
    slot,
    skillId: action.skillId,
    actionName: action.name,
    cycles: 0,
    xpGained: 0,
    itemsGained: {},
    gpGained: 0,
    insightGained: 0,
  };

  const pushCurrent = (stoppedReason?: string) => {
    if (current.cycles === 0 && !stoppedReason) return;
    reports.push({
      ...current,
      itemsGained: { ...current.itemsGained },
      stoppedReason,
    });
  };

  while (true) {
    const duration = getOfflineActionDuration(state, action);
    if (budget < duration) break;

    const result = completeCycle(state, action, now, {
      logLevels: false,
      logDrops: false,
    }, slot);

    if (!result.ok) {
      const reason = missingInputMessage(action, result.missing);
      const advanced = advanceQueueOrStop(state, slot, now, reason, false);
      pushCurrent(reason);
      if (!advanced) return reports;
      activity = state.player.activities[slot];
      if (!activity) return reports;
      action = ACTIONS[activity.actionId];
      current = {
        slot,
        skillId: action.skillId,
        actionName: action.name,
        cycles: 0,
        xpGained: 0,
        itemsGained: {},
        gpGained: 0,
        insightGained: 0,
      };
      continue;
    }

    budget -= duration;
    current.cycles += 1;
    current.xpGained += result.xp;
    current.gpGained += result.gp;
    current.insightGained += result.insight;
    for (const [itemId, quantity] of Object.entries(result.items) as [
      ItemId,
      number,
    ][]) {
      current.itemsGained[itemId] = (current.itemsGained[itemId] ?? 0) + quantity;
    }
    mergeLevels(levels, action.skillId, result.levels.from, result.levels.to);

    if (!activity.repeat) {
      const advanced = advanceQueueOrStop(state, slot, now, "one cycle complete", false);
      pushCurrent("one cycle complete");
      if (!advanced) return reports;
      activity = state.player.activities[slot];
      if (!activity) return reports;
      action = ACTIONS[activity.actionId];
      current = {
        slot,
        skillId: action.skillId,
        actionName: action.name,
        cycles: 0,
        xpGained: 0,
        itemsGained: {},
        gpGained: 0,
        insightGained: 0,
      };
    }
  }

  if (state.player.activities[slot]) {
    activity = state.player.activities[slot];
    if (activity) activity.progressMs = Math.max(0, budget);
  }
  pushCurrent();
  return reports;
}

export function simulateOffline(
  state: GameState,
  elapsedMs: number,
  now = Date.now(),
  capMs = OFFLINE_CAP_MS,
): { state: GameState; report: OfflineReport | null } {
  const previousSavedAt = state.lastSavedAt;
  const next = cloneState(state);
  next.lastSavedAt = now;

  const rawElapsed = Math.max(0, elapsedMs);
  if (rawElapsed < 1000) {
    return { state: next, report: null };
  }

  const effectiveMs = Math.min(rawElapsed, capMs);
  const capped = rawElapsed > capMs;
  const levels = new Map<SkillId, { from: number; to: number }>();
  const actions: OfflineActionReport[] = [];

  for (let slot = 0; slot < next.player.activities.length; slot += 1) {
    actions.push(...simulateSlotOffline(next, slot, effectiveMs, now, levels));
  }

  const combatMonsterName = next.player.combat
    ? MONSTERS[next.player.combat.monsterId]?.name ?? "Combat"
    : "";
  const combatAdvance = next.player.combat
    ? advanceCombat(next, effectiveMs, now, {
        log: false,
        logLevels: false,
        levels,
      })
    : null;

  const ranch = advancePens(next, effectiveMs, now, {
    log: false,
    logLevels: false,
    levels,
  });
  const readyCrops = getNewlyReadyCrops(next, previousSavedAt, now);

  const ranchItems = Object.entries(ranch.items).filter(
    ([, quantity]) => (quantity ?? 0) > 0,
  );
  const combatReport: OfflineCombatReport | null = combatAdvance
    ? {
        monsterName: combatMonsterName,
        kills: combatAdvance.kills,
        damageDealt: combatAdvance.damage,
        xpGained: combatAdvance.xp,
        loot: combatAdvance.loot,
        gpGained: combatAdvance.gp,
        died: combatAdvance.died,
        dungeonComplete: combatAdvance.dungeonComplete,
        stoppedReason: combatAdvance.stoppedReason,
      }
    : null;
  const hasReport =
    actions.length > 0 ||
    ranchItems.length > 0 ||
    ranch.xp > 0 ||
    readyCrops > 0 ||
    ranch.paused ||
    Boolean(
      combatReport &&
        (combatReport.kills > 0 ||
          combatReport.damageDealt > 0 ||
          combatReport.xpGained > 0 ||
          combatReport.gpGained > 0 ||
          combatReport.died ||
          combatReport.dungeonComplete),
    );

  if (!hasReport) {
    return { state: next, report: null };
  }

  for (const entry of actions) {
    addLog(
      next,
      "offline",
      `While you were away, slot ${entry.slot + 1} ${SKILLS[entry.skillId].name} · ${
        entry.actionName
      } completed ${entry.cycles} cycles for ${entry.xpGained.toLocaleString("en-US")} XP.`,
      now,
    );
  }
  if (ranchItems.length > 0) {
    addLog(
      next,
      "offline",
      `Ranching produced ${ranchItems
        .map(([itemId, quantity]) => `${ITEMS[itemId as ItemId].name} ×${quantity}`)
        .join(", ")}.`,
      now,
    );
  }
  if (readyCrops > 0) {
    addLog(
      next,
      "offline",
      `${readyCrops} crop${readyCrops === 1 ? " is" : "s are"} ready to harvest.`,
      now,
    );
  }
  if (ranch.paused) {
    addLog(next, "offline", "Ranching paused — the feed trough is empty.", now);
  }
  if (combatReport) {
    if (combatReport.died) {
      addLog(
        next,
        "offline",
        "You were defeated while away. You wake up in the village with your gear intact.",
        now,
      );
    }
    if (combatReport.dungeonComplete) {
      addLog(next, "offline", "The Rat Warren was cleared while you were away.", now);
    }
    if (combatReport.kills > 0) {
      addLog(
        next,
        "offline",
        `Combat: ${combatReport.kills} kill${
          combatReport.kills === 1 ? "" : "s"
        }, ${combatReport.damageDealt.toLocaleString("en-US")} damage, ${combatReport.gpGained.toLocaleString(
          "en-US",
        )} GP.`,
        now,
      );
    }
  }

  for (const [skillId, level] of levels) {
    for (let l = level.from + 1; l <= level.to; l += 1) {
      addLog(next, "level", `${SKILLS[skillId].name} reached level ${l}.`, now);
    }
  }

  return {
    state: next,
    report: {
      elapsedMs: rawElapsed,
      effectiveMs,
      capped,
      actions,
      levels: [...levels.entries()].map(([skillId, level]) => ({
        skillId,
        ...level,
      })),
      readyCrops,
      ranchItems: ranch.items,
      ranchXp: ranch.xp,
      ranchPaused: ranch.paused,
      combat: combatReport,
    },
  };
}

// ---------------------------------------------------------------------------
// Upgrades, bank, and derived stats
// ---------------------------------------------------------------------------

export type UpgradeStatus = {
  owned: boolean;
  levelOk: boolean;
  requiresOk: boolean;
  gpOk: boolean;
  materialsOk: boolean;
  canBuy: boolean;
  reasons: string[];
  missingMaterials: { itemId: ItemId; needed: number; have: number }[];
};

export function getUpgradeStatus(state: GameState, id: UpgradeId): UpgradeStatus {
  const upgrade = UPGRADES[id];
  const owned = state.player.unlockedUpgrades.includes(id);
  const levelOk = getSkillLevel(state, upgrade.skillId) >= upgrade.level;
  const requiresOk =
    !upgrade.requires ||
    state.player.unlockedUpgrades.includes(upgrade.requires);
  const gpOk = state.player.gp >= upgrade.costGp;
  const missingMaterials = upgrade.materials
    .map((material) => ({
      itemId: material.itemId,
      needed: material.quantity,
      have: state.player.bank[material.itemId] ?? 0,
    }))
    .filter((material) => material.have < material.needed);
  const materialsOk = missingMaterials.length === 0;
  const reasons: string[] = [];

  if (owned) reasons.push("Already owned");
  if (!levelOk) {
    reasons.push(`${SKILLS[upgrade.skillId].name} ${upgrade.level}`);
  }
  if (!requiresOk && upgrade.requires) {
    reasons.push(`Requires ${UPGRADES[upgrade.requires].name}`);
  }
  if (!gpOk) {
    reasons.push(
      `Needs ${(upgrade.costGp - state.player.gp).toLocaleString("en-US")} more GP`,
    );
  }
  for (const missing of missingMaterials) {
    reasons.push(
      `Needs ${missing.needed - missing.have} more ${ITEMS[missing.itemId].name}`,
    );
  }

  return {
    owned,
    levelOk,
    requiresOk,
    gpOk,
    materialsOk,
    canBuy: !owned && levelOk && requiresOk && gpOk && materialsOk,
    reasons,
    missingMaterials,
  };
}

export function buyUpgrade(
  state: GameState,
  id: UpgradeId,
  now = Date.now(),
): ActionResult {
  const upgrade = UPGRADES[id];
  if (!upgrade) {
    return { ok: false, state, reason: "Unknown upgrade." };
  }

  const status = getUpgradeStatus(state, id);
  if (!status.canBuy) {
    return {
      ok: false,
      state,
      reason: status.reasons[0] ?? "Cannot buy this upgrade yet.",
    };
  }

  const next = cloneState(state);
  next.player.gp -= upgrade.costGp;
  for (const material of upgrade.materials) {
    next.player.bank[material.itemId] -= material.quantity;
    if (next.player.bank[material.itemId] <= 0) {
      delete next.player.bank[material.itemId];
    }
  }
  next.player.unlockedUpgrades.push(id);
  next.player.equippedTools[upgrade.skillId] = id;

  addLog(
    next,
    "upgrade",
    `Crafted and equipped ${upgrade.name}. Action time reduced by ${Math.round(
      (1 - upgrade.intervalMultiplier) * 100,
    )}%.`,
    now,
  );

  return { ok: true, state: next };
}

export function sellItem(
  state: GameState,
  itemId: ItemId,
  quantity: number,
  now = Date.now(),
): ActionResult {
  const item = ITEMS[itemId];
  const have = state.player.bank[itemId] ?? 0;
  const amount = Math.max(0, Math.floor(quantity));

  if (!item) return { ok: false, state, reason: "Unknown item." };
  if (amount <= 0 || have <= 0) {
    return { ok: false, state, reason: "Nothing to sell." };
  }

  const sold = Math.min(amount, have);
  const value = sold * item.value;
  const next = cloneState(state);
  next.player.bank[itemId] = have - sold;
  if (next.player.bank[itemId] <= 0) {
    delete next.player.bank[itemId];
  }
  next.player.gp += value;
  next.player.stats.gpEarned += value;

  addLog(
    next,
    "sell",
    `Sold ${item.name} ×${sold} for ${value.toLocaleString("en-US")} GP.`,
    now,
  );

  return { ok: true, state: next };
}

export function getBankSlotsUsed(state: GameState): number {
  return Object.values(state.player.bank).filter((quantity) => quantity > 0).length;
}

export function getBankValue(state: GameState): number {
  return (Object.entries(state.player.bank) as [ItemId, number][]).reduce(
    (total, [itemId, quantity]) => total + (ITEMS[itemId]?.value ?? 0) * quantity,
    0,
  );
}

export function getXpPerHour(state: GameState, action: ActionDef): number {
  const duration = getActionDuration(state, action);
  const pool = getMasteryPoolBonuses(
    state.player.masteryPool[action.skillId] ?? 0,
  );
  const branch = getCultivationBranchForSkill(action.skillId);
  const cultivation = branch ? getCultivationBonuses(state, branch) : null;
  return (
    (3_600_000 / duration) *
    action.xp *
    getMasteryXpMultiplier(state, action.id) *
    pool.xpMultiplier *
    (cultivation?.xp ?? 1)
  );
}

export function getItemsPerHour(state: GameState, action: ActionDef): number {
  const duration = getActionDuration(state, action);
  const outputCount = action.outputs.reduce(
    (sum, output) => sum + output.quantity,
    0,
  );
  return (3_600_000 / duration) * outputCount;
}

export function getNextUpgrade(
  state: GameState,
  skillId: SkillId,
): UpgradeId | null {
  const ladder = UPGRADES_BY_SKILL[skillId] ?? [];
  return (
    ladder.find((id) => !state.player.unlockedUpgrades.includes(id)) ?? null
  );
}

export function getBankCapacity(): number {
  return BANK_SLOTS;
}

export function getTimeToLevel(
  state: GameState,
  skillId: SkillId,
): number | null {
  const level = getSkillLevel(state, skillId);
  if (level >= MAX_LEVEL) return null;

  let slot = -1;
  let action: ActionDef | null = null;
  for (let index = 0; index < state.player.activities.length; index += 1) {
    const activity = state.player.activities[index];
    if (activity?.skillId === skillId) {
      slot = index;
      action = ACTIONS[activity.actionId];
      break;
    }
  }
  if (!action || slot < 0) return null;

  const xpPerHour = getXpPerHour(state, action) * getSlotEfficiency(slot);
  if (xpPerHour <= 0) return null;
  const xpNeeded = XP_TABLE[level + 1] - getSkillXp(state, skillId);
  return (Math.max(0, xpNeeded) / xpPerHour) * 3_600_000;
}
