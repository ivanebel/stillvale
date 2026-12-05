import {
  ACTIONS,
  ANIMALS,
  AREAS,
  CROPS,
  CULTIVATION_NODES,
  EQUIPMENT_STATS,
  FARM_PLOTS,
  ITEMS,
  MONSTERS,
  RANCH_PENS,
  SKILL_ORDER,
  SLAYER_REWARDS,
  UPGRADES,
  UPGRADES_BY_SKILL,
  UPGRADE_LIST,
} from "./content";
import {
  createInitialGame,
  getPrayerMaxPoints,
  simulateOffline,
} from "./engine";
import { MAX_LEVEL, XP_TABLE } from "./formulas";
import type {
  ActivityState,
  CombatState,
  CultivationNodeId,
  CultivationState,
  EquipmentSlot,
  FarmPlot,
  GameState,
  ItemId,
  LogEntry,
  MonsterId,
  OfflineReport,
  Pen,
  PrayerId,
  PrayerState,
  SkillId,
  SlayerRewardId,
  SlayerTask,
  UpgradeId,
} from "./types";

export const SAVE_KEY = "stillvale.save.v7";
export const BACKUP_KEYS = [`${SAVE_KEY}.bak1`, `${SAVE_KEY}.bak2`] as const;
export const LEGACY_SAVE_KEYS = [
  "stillvale.save.v6",
  "stillvale.save.v5",
  "stillvale.save.v4",
  "stillvale.save.v3",
  "stillvale.save.v2",
  "stillvale.save.v1",
] as const;
export const LEGACY_BACKUP_KEYS = LEGACY_SAVE_KEYS.flatMap((key) => [
  `${key}.bak1`,
  `${key}.bak2`,
]);

export type LoadSource = "primary" | "backup" | "legacy" | "new";

export type LoadResult = {
  state: GameState;
  report: OfflineReport | null;
  source: LoadSource;
};

const LOG_KINDS = new Set([
  "system",
  "loot",
  "level",
  "upgrade",
  "sell",
  "offline",
  "passive",
  "combat",
  "mastery",
]);

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable in private mode or when full.
    // The game remains playable; the player can export their save.
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore.
  }
}

export function serializeGame(state: GameState): string {
  return JSON.stringify(state);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function readActivity(value: unknown): ActivityState | null {
  if (!isRecord(value)) return null;
  const actionId = value.actionId;
  if (typeof actionId !== "string" || !(actionId in ACTIONS)) return null;
  const action = ACTIONS[actionId as keyof typeof ACTIONS];
  const queue: ActivityState["queue"] = [];
  if (Array.isArray(value.queue)) {
    for (const id of value.queue) {
      if (typeof id === "string" && id in ACTIONS) {
        queue.push(id as ActivityState["queue"][number]);
      }
    }
  }
  return {
    skillId: action.skillId,
    actionId: action.id,
    progressMs: Math.max(0, finiteNumber(value.progressMs, 0)),
    startedAt: finiteNumber(value.startedAt, Date.now()),
    sessionXp: Math.max(0, finiteNumber(value.sessionXp, 0)),
    sessionItems: Math.max(0, finiteNumber(value.sessionItems, 0)),
    sessionCycles: Math.max(0, finiteNumber(value.sessionCycles, 0)),
    repeat: value.repeat !== false,
    queue: queue.slice(0, 5),
  };
}

function readPrayer(value: unknown): PrayerState {
  if (!isRecord(value)) return { points: 0, active: "none" };
  const active: PrayerId =
    value.active === "accuracy" ||
    value.active === "strength" ||
    value.active === "defence" ||
    value.active === "protection"
      ? value.active
      : "none";
  return {
    points: Math.max(0, finiteNumber(value.points, 0)),
    active,
  };
}

function readSlayerTask(value: unknown): SlayerTask | null {
  if (!isRecord(value)) return null;
  const monsterId = value.monsterId;
  if (typeof monsterId !== "string" || !(monsterId in MONSTERS)) return null;
  const remaining = Math.max(0, Math.floor(finiteNumber(value.remaining, 0)));
  const total = Math.max(remaining, Math.floor(finiteNumber(value.total, remaining)));
  if (remaining <= 0) return null;
  return {
    monsterId: monsterId as MonsterId,
    remaining,
    total,
    rewardXp: Math.max(0, finiteNumber(value.rewardXp, 0)),
    points: Math.max(0, finiteNumber(value.points, 0)),
  };
}

function readCultivation(value: unknown): CultivationState {
  if (!isRecord(value)) {
    return { breathInsight: 0, alchemyInsight: 0, unlocked: [] };
  }
  const unlocked: CultivationNodeId[] = [];
  if (Array.isArray(value.unlocked)) {
    for (const nodeId of value.unlocked) {
      if (
        typeof nodeId === "string" &&
        CULTIVATION_NODES.some((node) => node.id === nodeId) &&
        !unlocked.includes(nodeId as CultivationNodeId)
      ) {
        unlocked.push(nodeId as CultivationNodeId);
      }
    }
  }
  return {
    breathInsight: Math.max(
      0,
      Math.floor(finiteNumber(value.breathInsight, 0)),
    ),
    alchemyInsight: Math.max(
      0,
      Math.floor(finiteNumber(value.alchemyInsight, 0)),
    ),
    unlocked,
  };
}

function readCombat(value: unknown): CombatState | null {  if (!isRecord(value)) return null;
  const monsterId = value.monsterId;
  const areaId = value.areaId;
  if (typeof monsterId !== "string" || !(monsterId in MONSTERS)) return null;
  if (typeof areaId !== "string" || !(areaId in AREAS)) return null;
  const style =
    value.style === "aggressive" ||
    value.style === "defensive" ||
    value.style === "ranged" ||
    value.style === "magic"
      ? value.style
      : "accurate";
  const foodItem =
    typeof value.foodItem === "string" &&
    value.foodItem in ITEMS &&
    (ITEMS[value.foodItem as keyof typeof ITEMS].heal ?? 0) > 0
      ? (value.foodItem as CombatState["foodItem"])
      : null;
  const dungeonId =
    typeof value.dungeonId === "string" &&
    value.dungeonId in AREAS &&
    Boolean(AREAS[value.dungeonId as keyof typeof AREAS].dungeon)
      ? (value.dungeonId as CombatState["dungeonId"])
      : null;
  return {
    monsterId: monsterId as CombatState["monsterId"],
    areaId: areaId as CombatState["areaId"],
    dungeonId,
    waveIndex: Math.max(0, Math.floor(finiteNumber(value.waveIndex, 0))),
    waveKills: Math.max(0, Math.floor(finiteNumber(value.waveKills, 0))),
    playerHp: Math.max(0, finiteNumber(value.playerHp, 1)),
    monsterHp: Math.max(0, finiteNumber(value.monsterHp, 1)),
    playerTimerMs: Math.max(0, finiteNumber(value.playerTimerMs, 0)),
    monsterTimerMs: Math.max(0, finiteNumber(value.monsterTimerMs, 0)),
    prayerDrainMs: Math.max(0, finiteNumber(value.prayerDrainMs, 0)),
    style,
    foodItem,
    autoEatPercent: Math.max(
      0,
      Math.min(100, finiteNumber(value.autoEatPercent, 50)),
    ),
    startedAt: finiteNumber(value.startedAt, Date.now()),
    sessionKills: Math.max(0, finiteNumber(value.sessionKills, 0)),
    sessionDamage: Math.max(0, finiteNumber(value.sessionDamage, 0)),
    sessionXp: Math.max(0, finiteNumber(value.sessionXp, 0)),
    sessionLoot: {},
  };
}

/**
 * Accepts v1–v7 saves.
 *
 * v1 → v2 added the six-skill roster and per-skill equipment.
 * v2 → v3 adds the activity slot array, farming plots, pens, and queues.
 * v3 → v4 adds combat, equipment, and the combat skill roster.
 * v4 → v5 adds mastery and the collection journal.
 * v5 → v6 adds thieving, runecrafting, prayer, slayer, and their state.
 * v6 → v7 adds cultivation and its insight branches.
 */
export function deserializeGame(json: string): GameState | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) return null;
  const version = parsed.version;
  if (
    version !== 1 &&
    version !== 2 &&
    version !== 3 &&
    version !== 4 &&
    version !== 5 &&
    version !== 6 &&
    version !== 7
  ) {
    return null;
  }
  if (!isRecord(parsed.player)) return null;

  const player = parsed.player;
  if (!isRecord(player.skills)) return null;

  const now = finiteNumber(parsed.lastSavedAt, Date.now());
  const seed = finiteNumber(parsed.seed, 1) || 1;
  const state = createInitialGame(now, seed);
  state.createdAt = finiteNumber(parsed.createdAt, now);
  state.lastSavedAt = now;
  state.rngState = finiteNumber(parsed.rngState, seed) || seed;
  state.player.gp = Math.max(0, Math.floor(finiteNumber(player.gp, 120)));

  for (const skillId of SKILL_ORDER) {
    const savedSkill = player.skills[skillId];
    if (!isRecord(savedSkill)) continue;
    state.player.skills[skillId].xp = Math.max(
      0,
      Math.min(XP_TABLE[MAX_LEVEL], finiteNumber(savedSkill.xp, 0)),
    );
  }

  state.player.bank = {};
  if (isRecord(player.bank)) {
    for (const [itemId, quantity] of Object.entries(player.bank)) {
      if (!(itemId in ITEMS)) continue;
      const amount = Math.floor(finiteNumber(quantity, 0));
      if (amount > 0) state.player.bank[itemId] = amount;
    }
  }

  const upgrades: UpgradeId[] = [];
  if (Array.isArray(player.unlockedUpgrades)) {
    for (const id of player.unlockedUpgrades) {
      if (
        typeof id === "string" &&
        id in UPGRADES &&
        !upgrades.includes(id as UpgradeId)
      ) {
        upgrades.push(id as UpgradeId);
      }
    }
  }
  state.player.unlockedUpgrades = UPGRADE_LIST.filter((upgrade) =>
    upgrades.includes(upgrade.id),
  ).map((upgrade) => upgrade.id);

  const equipped: Partial<Record<SkillId, UpgradeId>> = {};
  if (isRecord(player.equippedTools)) {
    for (const skillId of SKILL_ORDER) {
      const id = player.equippedTools[skillId];
      if (
        typeof id === "string" &&
        id in UPGRADES &&
        UPGRADES[id as UpgradeId].skillId === skillId &&
        state.player.unlockedUpgrades.includes(id as UpgradeId)
      ) {
        equipped[skillId] = id as UpgradeId;
      }
    }
  } else if (typeof player.equippedTool === "string") {
    // v1 compatibility: the old single equipped axe.
    const id = player.equippedTool;
    if (
      id in UPGRADES &&
      UPGRADES[id as UpgradeId].skillId === "woodcutting" &&
      state.player.unlockedUpgrades.includes(id as UpgradeId)
    ) {
      equipped.woodcutting = id as UpgradeId;
    }
  }

  for (const skillId of SKILL_ORDER) {
    if (equipped[skillId]) continue;
    const owned = UPGRADES_BY_SKILL[skillId].filter((id) =>
      state.player.unlockedUpgrades.includes(id),
    );
    if (owned.length > 0) equipped[skillId] = owned[owned.length - 1];
  }
  state.player.equippedTools = equipped;

  state.player.activities = [null, null];
  if (version >= 3 && Array.isArray(player.activities)) {
    for (let index = 0; index < state.player.activities.length; index += 1) {
      if (index < player.activities.length) {
        state.player.activities[index] = readActivity(player.activities[index]);
      }
    }
  } else if (isRecord(player.activity)) {
    // v1/v2 single-slot save.
    state.player.activities[0] = readActivity(player.activity);
  }

  state.player.farms = Array.from({ length: FARM_PLOTS }, (): FarmPlot => ({
    cropId: null,
    plantedAt: 0,
    readyAt: 0,
  }));
  if (Array.isArray(player.farms)) {
    for (let index = 0; index < state.player.farms.length; index += 1) {
      const saved = player.farms[index];
      if (!isRecord(saved)) continue;
      const cropId = saved.cropId;
      if (typeof cropId === "string" && cropId in CROPS) {
        state.player.farms[index] = {
          cropId: cropId as FarmPlot["cropId"],
          plantedAt: Math.max(0, finiteNumber(saved.plantedAt, 0)),
          readyAt: Math.max(0, finiteNumber(saved.readyAt, 0)),
        };
      }
    }
  }

  state.player.pens = Array.from({ length: RANCH_PENS }, (): Pen => ({
    animalId: null,
    progressMs: 0,
  }));
  if (Array.isArray(player.pens)) {
    for (let index = 0; index < state.player.pens.length; index += 1) {
      const saved = player.pens[index];
      if (!isRecord(saved)) continue;
      const animalId = saved.animalId;
      if (typeof animalId === "string" && animalId in ANIMALS) {
        state.player.pens[index] = {
          animalId: animalId as Pen["animalId"],
          progressMs: Math.max(0, finiteNumber(saved.progressMs, 0)),
        };
      }
    }
  }

  state.player.equipment = { weapon: null, body: null, ring: null };
  if (isRecord(player.equipment)) {
    for (const slot of ["weapon", "body", "ring"] as EquipmentSlot[]) {
      const itemId = player.equipment[slot];
      if (
        typeof itemId === "string" &&
        itemId in EQUIPMENT_STATS &&
        EQUIPMENT_STATS[itemId as keyof typeof EQUIPMENT_STATS]?.slot === slot
      ) {
        state.player.equipment[slot] = itemId as ItemId;
      }
    }
  }

  state.player.combat =
    version >= 4 && isRecord(player.combat)
      ? readCombat(player.combat)
      : null;

  const prayer = readPrayer(player.prayer);
  prayer.points = Math.min(getPrayerMaxPoints(state), prayer.points);
  if (prayer.points <= 0) prayer.active = "none";
  state.player.prayer = prayer;
  state.player.cultivation = readCultivation(player.cultivation);
  state.player.slayerTask = readSlayerTask(player.slayerTask);
  state.player.slayerPoints = Math.max(
    0,
    Math.floor(finiteNumber(player.slayerPoints, 0)),
  );
  const slayerRewards: SlayerRewardId[] = [];
  if (Array.isArray(player.slayerRewards)) {
    for (const rewardId of player.slayerRewards) {
      if (
        typeof rewardId === "string" &&
        SLAYER_REWARDS.some((reward) => reward.id === rewardId) &&
        !slayerRewards.includes(rewardId as SlayerRewardId)
      ) {
        slayerRewards.push(rewardId as SlayerRewardId);
      }
    }
  }
  state.player.slayerRewards = slayerRewards;

  state.player.mastery = {};
  if (isRecord(player.mastery)) {
    for (const [actionId, xp] of Object.entries(player.mastery)) {
      if (!(actionId in ACTIONS)) continue;
      state.player.mastery[actionId as keyof typeof ACTIONS] = Math.max(
        0,
        Math.min(XP_TABLE[MAX_LEVEL], finiteNumber(xp, 0)),
      );
    }
  }

  state.player.masteryPool = {};
  if (isRecord(player.masteryPool)) {
    for (const skillId of SKILL_ORDER) {
      const xp = player.masteryPool[skillId];
      if (typeof xp === "number" && Number.isFinite(xp)) {
        state.player.masteryPool[skillId] = Math.max(0, xp);
      }
    }
  }

  const collectionItems: ItemId[] = [];
  const collectionMonsters: MonsterId[] = [];
  if (version >= 5 && isRecord(player.collection)) {
    if (Array.isArray(player.collection.items)) {
      for (const itemId of player.collection.items) {
        if (typeof itemId === "string" && itemId in ITEMS && !collectionItems.includes(itemId as ItemId)) {
          collectionItems.push(itemId as ItemId);
        }
      }
    }
    if (Array.isArray(player.collection.monsters)) {
      for (const monsterId of player.collection.monsters) {
        if (
          typeof monsterId === "string" &&
          monsterId in MONSTERS &&
          !collectionMonsters.includes(monsterId as MonsterId)
        ) {
          collectionMonsters.push(monsterId as MonsterId);
        }
      }
    }
  }
  for (const itemId of Object.keys(state.player.bank) as ItemId[]) {
    if (!collectionItems.includes(itemId)) collectionItems.push(itemId);
  }
  for (const slot of ["weapon", "body", "ring"] as EquipmentSlot[]) {
    const itemId = state.player.equipment[slot];
    if (itemId && !collectionItems.includes(itemId)) collectionItems.push(itemId);
  }
  if (state.player.combat && !collectionMonsters.includes(state.player.combat.monsterId)) {
    collectionMonsters.push(state.player.combat.monsterId);
  }
  state.player.collection = {
    items: collectionItems,
    monsters: collectionMonsters,
  };

  const stats = isRecord(player.stats) ? player.stats : {};
  state.player.stats = {
    actionsCompleted: Math.max(0, finiteNumber(stats.actionsCompleted, 0)),
    itemsGained: Math.max(0, finiteNumber(stats.itemsGained, 0)),
    gpEarned: Math.max(0, finiteNumber(stats.gpEarned, 0)),
    totalXp: Math.max(0, finiteNumber(stats.totalXp, 0)),
    playtimeMs: Math.max(0, finiteNumber(stats.playtimeMs, 0)),
  };

  const logs: LogEntry[] = [];
  if (Array.isArray(player.log)) {
    for (const entry of player.log.slice(-250)) {
      if (!isRecord(entry)) continue;
      if (
        typeof entry.message !== "string" ||
        typeof entry.kind !== "string" ||
        !LOG_KINDS.has(entry.kind)
      ) {
        continue;
      }
      logs.push({
        id: finiteNumber(entry.id, logs.length + 1),
        at: finiteNumber(entry.at, now),
        kind: entry.kind as LogEntry["kind"],
        message: entry.message,
      });
    }
  }
  if (logs.length > 0) state.player.log = logs;
  state.player.nextLogId = Math.max(
    Math.floor(finiteNumber(player.nextLogId, 1)),
    ...state.player.log.map((entry) => entry.id + 1),
    1,
  );

  return state;
}

export function loadGame(now = Date.now()): LoadResult {
  const candidates: { source: LoadSource; raw: string | null }[] = [
    { source: "primary", raw: safeGet(SAVE_KEY) },
    { source: "backup", raw: safeGet(BACKUP_KEYS[0]) },
    { source: "backup", raw: safeGet(BACKUP_KEYS[1]) },
  ];
  for (const key of LEGACY_SAVE_KEYS) {
    candidates.push({ source: "legacy", raw: safeGet(key) });
  }
  for (const key of LEGACY_BACKUP_KEYS) {
    candidates.push({ source: "legacy", raw: safeGet(key) });
  }

  for (const candidate of candidates) {
    if (!candidate.raw) continue;
    const parsed = deserializeGame(candidate.raw);
    if (!parsed) continue;
    const elapsed = Math.max(0, now - parsed.lastSavedAt);
    const { state, report } = simulateOffline(parsed, elapsed, now);
    return { state, report, source: candidate.source };
  }

  return { state: createInitialGame(now), report: null, source: "new" };
}

export function saveGame(state: GameState, now = Date.now()): GameState {
  const next: GameState = { ...state, lastSavedAt: now };
  const existing = safeGet(SAVE_KEY);
  if (existing) {
    const backup1 = safeGet(BACKUP_KEYS[0]);
    if (backup1) safeSet(BACKUP_KEYS[1], backup1);
    safeSet(BACKUP_KEYS[0], existing);
  }
  safeSet(SAVE_KEY, serializeGame(next));
  return next;
}

export function importGame(json: string, now = Date.now()): LoadResult | null {
  const parsed = deserializeGame(json);
  if (!parsed) return null;
  const elapsed = Math.max(0, now - parsed.lastSavedAt);
  const { state, report } = simulateOffline(parsed, elapsed, now);
  return { state, report, source: "legacy" };
}

export function clearSave(): void {
  safeRemove(SAVE_KEY);
  for (const key of BACKUP_KEYS) safeRemove(key);
  for (const key of LEGACY_SAVE_KEYS) safeRemove(key);
  for (const key of LEGACY_BACKUP_KEYS) safeRemove(key);
}

export function hasSave(): boolean {
  return Boolean(
    safeGet(SAVE_KEY) ||
      LEGACY_SAVE_KEYS.some((key) => Boolean(safeGet(key))),
  );
}
