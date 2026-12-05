import { describe, expect, it } from "vitest";
import { ACTIONS } from "../src/engine/content";
import {
  advanceCombat,
  advancePens,
  assignSlayerTask,
  buyAnimal,
  buySeed,
  buySlayerReward,
  buyUpgrade,
  createInitialGame,
  equipItem,
  getPlayerCombatStats,
  getPrayerMaxPoints,
  getMasteryLevel,
  getMasteryPoolXp,
  getMasteryXp,
  getReadyCropCount,
  getSkillLevel,
  getSkillXp,
  getSlotCount,
  getSlotEfficiency,
  getTotalLevel,
  getUpgradeStatus,
  getXpPerHour,
  harvestPlot,
  learnCultivationNode,
  plantCrop,
  queueAction,
  sellItem,
  setPrayer,
  setRepeat,
  simulateOffline,
  startActivity,
  startCombat,
  stopActivity,
  stopCombat,
  tick,
  unequipItem,
} from "../src/engine/engine";
import {
  getActionDuration,
  getCultivationBonuses,
  getLevelProgress,
  levelForXp,
  xpForLevel,
  XP_TABLE,
} from "../src/engine/formulas";
import { deserializeGame, serializeGame } from "../src/engine/save";
import type { ActionId, GameState, SkillId } from "../src/engine/types";

function started(actionId: ActionId, slot = 0, now = 1000): GameState {
  const state = createInitialGame(now, 12345);
  const result = startActivity(state, actionId, slot, now);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

function withLevel(state: GameState, skillId: SkillId, level: number): GameState {
  return {
    ...state,
    player: {
      ...state.player,
      skills: {
        ...state.player.skills,
        [skillId]: { xp: xpForLevel(level) },
      },
    },
  };
}

describe("XP curve", () => {
  it("matches the expected genre anchors", () => {
    expect(xpForLevel(2)).toBe(83);
    expect(xpForLevel(10)).toBe(1154);
    expect(xpForLevel(50)).toBe(101333);
    expect(xpForLevel(99)).toBe(13034431);
    expect(XP_TABLE).toHaveLength(100);
  });

  it("resolves levels from total XP", () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(82)).toBe(1);
    expect(levelForXp(83)).toBe(2);
    expect(levelForXp(1153)).toBe(9);
    expect(levelForXp(1154)).toBe(10);
    expect(levelForXp(13034431)).toBe(99);
  });

  it("reports progress within the current level", () => {
    const progress = getLevelProgress(83);
    expect(progress.level).toBe(2);
    expect(progress.intoLevel).toBe(0);
    expect(progress.needed).toBe(91);
    expect(progress.maxed).toBe(false);
  });

  it("counts every starting skill toward total level", () => {
    const state = createInitialGame(1000, 1);
    expect(getTotalLevel(state)).toBe(23);
    expect(getSlotCount(state)).toBe(1);
  });
});

describe("gathering actions", () => {
  it("starts an unlocked action", () => {
    const result = startActivity(createInitialGame(1000, 1), "oak_tree", 0, 1000);
    expect(result.ok).toBe(true);
    expect(result.state.player.activities[0]?.actionId).toBe("oak_tree");
  });

  it("rejects locked actions", () => {
    const result = startActivity(createInitialGame(1000, 1), "willow_tree", 0, 1000);
    expect(result.ok).toBe(false);
    expect(result.state.player.activities[0]).toBeNull();
  });

  it("awards XP and items for completed cycles", () => {
    let state = started("oak_tree");
    state = tick(state, 6000, 2000);

    expect(state.player.bank.oak_log).toBe(2);
    expect(getSkillXp(state, "woodcutting")).toBe(24);
    expect(state.player.activities[0]?.progressMs).toBe(0);
    expect(state.player.stats.actionsCompleted).toBe(2);
  });

  it("carries partial progress into the next cycle", () => {
    let state = started("oak_tree");
    state = tick(state, 3100, 2000);

    expect(state.player.bank.oak_log).toBe(1);
    expect(state.player.activities[0]?.progressMs).toBe(100);
  });

  it("runs mining independently of woodcutting", () => {
    let state = started("copper_vein");
    state = tick(state, 3200, 3000);

    expect(state.player.bank.copper_ore).toBe(1);
    expect(getSkillXp(state, "mining")).toBe(14);
    expect(getSkillXp(state, "woodcutting")).toBe(0);
  });
});

describe("artisan recipes", () => {
  it("consumes inputs and produces bars", () => {
    let state = createInitialGame(1000, 1);
    state = { ...state, player: { ...state.player, bank: { copper_ore: 4 } } };
    const result = startActivity(state, "smelt_bronze", 0, 1000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    state = tick(result.state, 8000, 2000);
    expect(state.player.bank.bronze_bar).toBe(2);
    expect(state.player.bank.copper_ore).toBeUndefined();
    expect(getSkillXp(state, "smithing")).toBe(24);
  });

  it("stops when the next cycle cannot be afforded", () => {
    let state = createInitialGame(1000, 1);
    state = { ...state, player: { ...state.player, bank: { copper_ore: 3 } } };
    const result = startActivity(state, "smelt_bronze", 0, 1000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    state = tick(result.state, 8000, 2000);
    expect(state.player.bank.bronze_bar).toBe(1);
    expect(state.player.bank.copper_ore).toBe(1);
    expect(state.player.activities[0]).toBeNull();
    expect(state.player.log.at(-1)?.message).toContain("Copper Ore");
  });

  it("refuses to start a recipe with no inputs", () => {
    const state = createInitialGame(1000, 1);
    const result = startActivity(state, "smelt_bronze", 0, 1000);
    expect(result.ok).toBe(false);
    expect(result.state.player.activities[0]).toBeNull();
  });

  it("runs the fishing-to-cooking chain", () => {
    let state = started("shallow_pool");
    state = tick(state, 3500, 2000);
    expect(state.player.bank.raw_minnow).toBe(1);
    state = stopActivity(state, 0, 3000);

    const cook = startActivity(state, "cook_minnow", 0, 3000);
    expect(cook.ok).toBe(true);
    if (!cook.ok) return;

    state = tick(cook.state, 2500, 4000);
    expect(state.player.bank.raw_minnow).toBeUndefined();
    expect(state.player.bank.cooked_minnow).toBe(1);
    expect(getSkillXp(state, "cooking")).toBe(6);
  });
});

describe("upgrades and economy", () => {
  it("buys and equips a woodcutting axe", () => {
    let state = withLevel(createInitialGame(1000, 1), "woodcutting", 5);
    state = {
      ...state,
      player: { ...state.player, gp: 1000, bank: { oak_log: 20 } },
    };

    const result = buyUpgrade(state, "bronze_axe", 2000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.player.equippedTools.woodcutting).toBe("bronze_axe");
    expect(result.state.player.gp).toBe(850);
    expect(result.state.player.bank.oak_log).toBeUndefined();
    expect(getActionDuration(result.state, ACTIONS.oak_tree)).toBe(2550);
  });

  it("buys a pickaxe with bars and speeds up mining", () => {
    let state = withLevel(createInitialGame(1000, 1), "mining", 5);
    state = {
      ...state,
      player: { ...state.player, gp: 1000, bank: { bronze_bar: 10 } },
    };

    const result = buyUpgrade(state, "bronze_pickaxe", 2000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.player.equippedTools.mining).toBe("bronze_pickaxe");
    expect(getActionDuration(result.state, ACTIONS.copper_vein)).toBe(2720);
  });

  it("does not allow skipping an upgrade tier", () => {
    let state = withLevel(createInitialGame(1000, 1), "mining", 20);
    state = {
      ...state,
      player: { ...state.player, gp: 5000, bank: { iron_bar: 30 } },
    };

    const status = getUpgradeStatus(state, "iron_pickaxe");
    expect(status.canBuy).toBe(false);
    expect(status.reasons.join(" ")).toContain("Bronze Pickaxe");
  });

  it("sells items for their full value", () => {
    let state = createInitialGame(1000, 1);
    state = { ...state, player: { ...state.player, bank: { oak_log: 10 } } };

    const result = sellItem(state, "oak_log", 4, 2000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.player.bank.oak_log).toBe(6);
    expect(result.state.player.gp).toBe(136);
    expect(result.state.player.stats.gpEarned).toBe(16);
  });
});

describe("focus slots and queues", () => {
  function twoSlotState(): GameState {
    return withLevel(createInitialGame(1000, 1), "woodcutting", 50);
  }

  it("unlocks the second slot at total level 50", () => {
    const state = twoSlotState();
    expect(getSlotCount(state)).toBe(2);
    expect(getSlotEfficiency(1)).toBe(0.75);
  });

  it("runs two different skills at once", () => {
    let state = twoSlotState();
    const first = startActivity(state, "oak_tree", 0, 1000);
    if (!first.ok) throw new Error(first.reason);
    state = first.state;
    const second = startActivity(state, "copper_vein", 1, 1000);
    if (!second.ok) throw new Error(second.reason);
    state = second.state;

    state = tick(state, 4400, 2000);
    expect(state.player.activities[0]?.actionId).toBe("oak_tree");
    expect(state.player.activities[1]?.actionId).toBe("copper_vein");
    expect(state.player.bank.oak_log).toBeGreaterThanOrEqual(1);
    expect(state.player.bank.copper_ore).toBe(1);
  });

  it("rejects a third action while both slots are busy", () => {
    let state = twoSlotState();
    const first = startActivity(state, "oak_tree", 0, 1000);
    if (!first.ok) throw new Error(first.reason);
    state = first.state;
    const second = startActivity(state, "copper_vein", 1, 1000);
    if (!second.ok) throw new Error(second.reason);
    state = second.state;

    const third = startActivity(state, "stone_outcrop", undefined, 1000);
    expect(third.ok).toBe(false);
    if (third.ok) return;
    expect(third.reason).toContain("Both focus slots");
  });

  it("stops only the selected slot", () => {
    let state = twoSlotState();
    const first = startActivity(state, "oak_tree", 0, 1000);
    if (!first.ok) throw new Error(first.reason);
    state = first.state;
    const second = startActivity(state, "copper_vein", 1, 1000);
    if (!second.ok) throw new Error(second.reason);
    state = second.state;

    state = stopActivity(state, 0, 2000);
    expect(state.player.activities[0]).toBeNull();
    expect(state.player.activities[1]?.actionId).toBe("copper_vein");
  });

  it("advances to the next queued action after a single-cycle action", () => {
    let state = withLevel(createInitialGame(1000, 1), "smithing", 5);
    state = { ...state, player: { ...state.player, bank: { copper_ore: 6 } } };
    const startedResult = startActivity(state, "smelt_bronze", 0, 1000);
    if (!startedResult.ok) throw new Error(startedResult.reason);
    state = startedResult.state;

    const repeat = setRepeat(state, 0, false);
    if (!repeat.ok) throw new Error(repeat.reason);
    state = repeat.state;
    const queued = queueAction(state, 0, "smelt_bronze", 1000);
    if (!queued.ok) throw new Error(queued.reason);
    state = queued.state;

    state = tick(state, 4000, 2000);
    expect(state.player.bank.bronze_bar).toBe(1);
    expect(state.player.bank.copper_ore).toBe(4);
    expect(state.player.activities[0]?.actionId).toBe("smelt_bronze");
    expect(state.player.activities[0]?.queue).toEqual([]);
  });
});

describe("farming and ranching", () => {
  it("buys seed, plants, and harvests a crop", () => {
    let state = createInitialGame(1000, 1);
    let result = buySeed(state, "potato", 1, 1000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    state = result.state;
    expect(state.player.bank.potato_seed).toBe(1);

    result = plantCrop(state, 0, "potato", 2000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    state = result.state;
    expect(state.player.farms[0].cropId).toBe("potato");
    expect(state.player.bank.potato_seed).toBeUndefined();

    const early = harvestPlot(state, 0, 3000);
    expect(early.ok).toBe(false);

    const harvest = harvestPlot(state, 0, 2000 + 5 * 60 * 1000);
    expect(harvest.ok).toBe(true);
    if (!harvest.ok) return;

    expect(harvest.state.player.bank.potato).toBe(3);
    expect(harvest.state.player.bank.potato_seed).toBe(1);
    expect(getSkillXp(harvest.state, "farming")).toBe(10);
    expect(getReadyCropCount(harvest.state, 999999)).toBe(0);
  });

  it("buys an animal and produces eggs from feed", () => {
    let state = createInitialGame(1000, 1);
    const result = buyAnimal(state, 0, "chicken", 2000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    state = result.state;

    expect(state.player.pens[0].animalId).toBe("chicken");
    expect(state.player.bank.wheat).toBe(5);

    const production = advancePens(state, 10 * 60 * 1000, 10 * 60 * 1000);
    expect(production.items.egg).toBe(2);
    expect(production.paused).toBe(false);
    expect(state.player.bank.egg).toBe(2);
    expect(state.player.bank.wheat).toBe(4);
    expect(getSkillXp(state, "ranching")).toBe(15);
  });

  it("pauses ranching when feed runs out", () => {
    let state = createInitialGame(1000, 1);
    state = {
      ...state,
      player: {
        ...state.player,
        pens: [{ animalId: "chicken", progressMs: 0 }, { animalId: null, progressMs: 0 }],
        bank: {},
      },
    };

    const result = advancePens(state, 10 * 60 * 1000, 10 * 60 * 1000);
    expect(result.items.egg).toBeUndefined();
    expect(result.paused).toBe(true);
    expect(state.player.bank.egg).toBeUndefined();
    expect(state.player.pens[0].progressMs).toBe(10 * 60 * 1000);
  });
});

describe("combat and equipment", () => {
  function combatReady(): GameState {
    let state = createInitialGame(0, 12345);
    for (const skillId of ["attack", "strength", "defence", "hitpoints"] as SkillId[]) {
      state = withLevel(state, skillId, 50);
    }
    state = {
      ...state,
      player: {
        ...state.player,
        bank: {
          runite_sword: 1,
          runite_platebody: 1,
          gold_ring: 1,
          cooked_beef: 10,
        },
      },
    };
    for (const itemId of ["runite_sword", "runite_platebody", "gold_ring"] as const) {
      const equipped = equipItem(state, itemId, 0);
      if (!equipped.ok) throw new Error(equipped.reason);
      state = equipped.state;
    }
    return state;
  }

  it("computes base combat stats", () => {
    const stats = getPlayerCombatStats(createInitialGame(0, 1));
    expect(stats.maxHp).toBe(20);
    expect(stats.attack).toBe(34);
    expect(stats.maxHit).toBe(2);
    expect(stats.evasion).toBe(13);
    expect(stats.damageReduction).toBe(0);
    expect(stats.attackIntervalMs).toBe(3000);
  });

  it("equips and unequips gear", () => {
    let state = createInitialGame(0, 1);
    state = { ...state, player: { ...state.player, bank: { bronze_dagger: 1, bronze_platebody: 1 } } };

    const weapon = equipItem(state, "bronze_dagger", 0);
    expect(weapon.ok).toBe(true);
    if (!weapon.ok) return;
    state = weapon.state;
    expect(state.player.equipment.weapon).toBe("bronze_dagger");
    expect(state.player.bank.bronze_dagger).toBeUndefined();
    expect(getPlayerCombatStats(state).attackIntervalMs).toBe(2200);
    expect(getPlayerCombatStats(state).maxHit).toBe(4);

    const armor = equipItem(state, "bronze_platebody", 0);
    expect(armor.ok).toBe(true);
    if (!armor.ok) return;
    state = armor.state;
    expect(state.player.equipment.body).toBe("bronze_platebody");
    expect(getPlayerCombatStats(state).evasion).toBe(17);

    const unequip = unequipItem(state, "weapon", 0);
    expect(unequip.ok).toBe(true);
    if (!unequip.ok) return;
    expect(unequip.state.player.bank.bronze_dagger).toBe(1);
    expect(unequip.state.player.equipment.weapon).toBeNull();
  });

  it("fights and kills monsters", () => {
    let state = combatReady();
    const started = startCombat(
      state,
      "old_meadow",
      "rat",
      "accurate",
      "cooked_beef",
      50,
      null,
      0,
    );
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    state = started.state;

    const result = advanceCombat(state, 60_000, 0, { log: false });
    expect(result).not.toBeNull();
    expect(result?.kills).toBeGreaterThan(0);
    expect(result?.damage).toBeGreaterThan(0);
    expect(getSkillXp(state, "attack")).toBeGreaterThan(0);
    expect(getSkillXp(state, "hitpoints")).toBeGreaterThan(0);
  });

  it("dies without food and keeps equipment", () => {
    let state = createInitialGame(0, 12345);
    state = { ...state, player: { ...state.player, bank: { bronze_dagger: 1 } } };
    const equip = equipItem(state, "bronze_dagger", 0);
    if (!equip.ok) throw new Error(equip.reason);
    state = equip.state;

    const started = startCombat(
      state,
      "old_meadow",
      "goblin",
      "accurate",
      null,
      50,
      null,
      0,
    );
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    state = started.state;

    const result = advanceCombat(state, 10 * 60_000, 0, { log: false });
    expect(result?.died).toBe(true);
    expect(state.player.combat).toBeNull();
    expect(state.player.equipment.weapon).toBe("bronze_dagger");
    expect(state.player.bank.bronze_dagger).toBeUndefined();
  });

  it("auto-eats food when health drops", () => {
    let state = createInitialGame(0, 12345);
    state = {
      ...state,
      player: { ...state.player, bank: { cooked_beef: 10 } },
    };
    const started = startCombat(
      state,
      "old_meadow",
      "goblin",
      "accurate",
      "cooked_beef",
      75,
      null,
      0,
    );
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    state = started.state;

    advanceCombat(state, 120_000, 0, { log: false });
    expect(state.player.bank.cooked_beef ?? 0).toBeLessThan(10);
  });

  it("clears the Rat Warren dungeon", () => {
    let state = combatReady();
    const started = startCombat(
      state,
      "rat_warren",
      "rat",
      "accurate",
      "cooked_beef",
      50,
      "rat_warren",
      0,
    );
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    state = started.state;

    const result = advanceCombat(state, 5 * 60_000, 0, { log: false });
    expect(result?.dungeonComplete).toBe(true);
    expect(state.player.combat).toBeNull();
    expect(state.player.bank.goblin_ear).toBeGreaterThanOrEqual(1);
  });

  it("can stop combat manually", () => {
    let state = createInitialGame(0, 1);
    const started = startCombat(state, "old_meadow", "rat", "accurate", null, 50, null, 0);
    if (!started.ok) throw new Error(started.reason);
    state = started.state;
    state = stopCombat(state, 0);
    expect(state.player.combat).toBeNull();
  });

  it("reports offline combat", () => {
    let state = combatReady();
    const started = startCombat(
      state,
      "old_meadow",
      "rat",
      "accurate",
      "cooked_beef",
      50,
      null,
      0,
    );
    if (!started.ok) throw new Error(started.reason);
    state = started.state;

    const now = 60_000;
    const { state: after, report } = simulateOffline(state, now, now);
    expect(report?.combat?.kills).toBeGreaterThan(0);
    expect(after.player.combat).not.toBeNull();
    expect(after.player.bank.bones ?? 0).toBeGreaterThanOrEqual(0);
  });
});

describe("mastery and collection", () => {
  it("grants per-action mastery XP and a small XP bonus", () => {
    let state = started("oak_tree", 0, 0);
    state = tick(state, 15_000, 15_000);
    expect(getMasteryXp(state, "oak_tree")).toBeGreaterThan(0);
    expect(getMasteryLevel(state, "oak_tree")).toBe(2);
    expect(getMasteryPoolXp(state, "woodcutting")).toBeGreaterThan(0);
    expect(getXpPerHour(state, ACTIONS.oak_tree)).toBeGreaterThan(
      (3_600_000 / 3000) * 12,
    );
  });

  it("applies mastery pool perks to speed and XP", () => {
    const base = started("oak_tree", 0, 0);
    const boosted = structuredClone(base);
    boosted.player.masteryPool.woodcutting = xpForLevel(25);

    expect(getActionDuration(boosted, ACTIONS.oak_tree)).toBeLessThan(
      getActionDuration(base, ACTIONS.oak_tree),
    );
    expect(getXpPerHour(boosted, ACTIONS.oak_tree)).toBeGreaterThan(
      getXpPerHour(base, ACTIONS.oak_tree),
    );
  });

  it("records items and monsters in the collection", () => {
    let state = started("oak_tree", 0, 0);
    state = tick(state, 3000, 3000);
    expect(state.player.collection.items).toContain("oak_log");

    state = stopActivity(state, 0, 4000);
    const combat = startCombat(
      state,
      "old_meadow",
      "rat",
      "accurate",
      null,
      50,
      null,
      4000,
    );
    expect(combat.ok).toBe(true);
    if (!combat.ok) return;
    expect(combat.state.player.collection.monsters).toContain("rat");
  });
});

describe("new gathering and artisan skills", () => {
  it("hunts, forages, crafts leather, and brews a potion", () => {
    let state = started("snare_rabbit");
    state = tick(state, 3500, 2000);
    expect(state.player.bank.rabbit_hide).toBe(1);
    expect(state.player.bank.raw_rabbit).toBe(1);
    state = stopActivity(state, 0, 3000);

    const forage = startActivity(state, "gather_herbs", 0, 3000);
    if (!forage.ok) throw new Error(forage.reason);
    state = tick(forage.state, 3000, 4000);
    expect(state.player.bank.herb).toBe(1);
    state = stopActivity(state, 0, 5000);

    state = {
      ...state,
      player: { ...state.player, bank: { ...state.player.bank, cowhide: 2, fiber: 3 } },
    };
    const tan = startActivity(state, "tan_cowhide", 0, 6000);
    if (!tan.ok) throw new Error(tan.reason);
    state = tick(tan.state, 3000, 7000);
    expect(state.player.bank.leather).toBe(1);
    state = stopActivity(state, 0, 8000);

    state = {
      ...state,
      player: {
        ...state.player,
        bank: { ...state.player.bank, herb: 2, berry: 1 },
      },
    };
    const brew = startActivity(state, "brew_healing_potion", 0, 9000);
    if (!brew.ok) throw new Error(brew.reason);
    state = tick(brew.state, 4000, 10000);
    expect(state.player.bank.healing_potion).toBe(1);
  });
});

describe("ranged and magic combat", () => {
  it("requires and consumes arrows for ranged combat", () => {
    let state = createInitialGame(0, 1);
    state = {
      ...state,
      player: { ...state.player, bank: { oak_bow: 1, arrow: 20 } },
    };
    const equipped = equipItem(state, "oak_bow", 0);
    if (!equipped.ok) throw new Error(equipped.reason);
    state = equipped.state;

    const started = startCombat(
      state,
      "old_meadow",
      "rat",
      "ranged",
      null,
      50,
      null,
      0,
    );
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    state = started.state;

    advanceCombat(state, 10_000, 0, { log: false });
    expect(state.player.bank.arrow ?? 0).toBeLessThan(20);
    expect(getSkillXp(state, "ranged")).toBeGreaterThan(0);
  });

  it("cannot start ranged combat without a bow or arrows", () => {
    let state = createInitialGame(0, 1);
    const noBow = startCombat(state, "old_meadow", "rat", "ranged", null, 50, null, 0);
    expect(noBow.ok).toBe(false);

    state = { ...state, player: { ...state.player, bank: { oak_bow: 1 } } };
    const equipped = equipItem(state, "oak_bow", 0);
    if (!equipped.ok) throw new Error(equipped.reason);
    const noArrows = startCombat(
      equipped.state,
      "old_meadow",
      "rat",
      "ranged",
      null,
      50,
      null,
      0,
    );
    expect(noArrows.ok).toBe(false);
  });

  it("requires and consumes runes for magic combat", () => {
    let state = createInitialGame(0, 1);
    state = {
      ...state,
      player: { ...state.player, bank: { maple_staff: 1, arcane_rune: 20 } },
    };
    const equipped = equipItem(state, "maple_staff", 0);
    if (!equipped.ok) throw new Error(equipped.reason);
    state = equipped.state;

    const started = startCombat(
      state,
      "old_meadow",
      "rat",
      "magic",
      null,
      50,
      null,
      0,
    );
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    state = started.state;

    advanceCombat(state, 10_000, 0, { log: false });
    expect(state.player.bank.arcane_rune ?? 0).toBeLessThan(20);
    expect(getSkillXp(state, "magic")).toBeGreaterThan(0);
  });
});

describe("Phase 6 skills and areas", () => {
  it("mines rune essence and carves air runes", () => {
    let state = withLevel(createInitialGame(0, 1), "mining", 20);
    let result = startActivity(state, "mine_rune_essence", 0, 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    state = tick(result.state, 5200, 1000);
    expect(state.player.bank.rune_essence).toBe(2);

    state = stopActivity(state, 0, 2000);
    state.player.bank.rune_essence = 5;
    result = startActivity(state, "craft_air_runes", 0, 2000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    state = tick(result.state, 3500, 3000);
    expect(state.player.bank.air_rune).toBe(8);
    expect(state.player.bank.rune_essence).toBe(4);
    expect(getSkillXp(state, "runecrafting")).toBe(14);
  });

  it("earns GP directly from thieving", () => {
    const state = started("pick_market_pockets");
    const next = tick(state, 3200, 2000);
    expect(next.player.gp).toBe(128);
    expect(next.player.stats.gpEarned).toBe(8);
    expect(getSkillXp(next, "thieving")).toBe(10);
  });

  it("buries bones, activates a prayer, and drains points in combat", () => {
    let state = createInitialGame(0, 1);
    state.player.bank.bones = 1;
    const bury = startActivity(state, "bury_bones", 0, 0);
    expect(bury.ok).toBe(true);
    if (!bury.ok) return;
    state = tick(bury.state, 2600, 1000);
    expect(state.player.prayer.points).toBe(2);
    expect(getPrayerMaxPoints(state)).toBe(12);

    state = stopActivity(state, 0, 2000);
    const baseAttack = getPlayerCombatStats(state).attack;
    const prayed = setPrayer(state, "accuracy", 2000);
    expect(prayed.ok).toBe(true);
    if (!prayed.ok) return;
    expect(getPlayerCombatStats(prayed.state).attack).toBeGreaterThan(baseAttack);

    const combat = startCombat(
      prayed.state,
      "old_meadow",
      "rat",
      "accurate",
      null,
      50,
      null,
      2000,
    );
    expect(combat.ok).toBe(true);
    if (!combat.ok) return;
    advanceCombat(combat.state, 9000, 3000, { log: false });
    expect(combat.state.player.prayer.points).toBeLessThan(2);
  });

  it("assigns and completes Slayer contracts, then redeems a reward", () => {
    let state = withLevel(
      withLevel(createInitialGame(0, 1), "attack", 50),
      "strength",
      50,
    );
    const assigned = assignSlayerTask(state, "rat", 0);
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) return;
    state = assigned.state;
    expect(state.player.slayerTask?.total).toBeGreaterThan(0);

    const combat = startCombat(
      state,
      "old_meadow",
      "rat",
      "accurate",
      null,
      50,
      null,
      0,
    );
    expect(combat.ok).toBe(true);
    if (!combat.ok) return;
    state = combat.state;
    advanceCombat(state, 30_000, 10_000, { log: false, logLevels: true });

    expect(state.player.slayerTask).toBeNull();
    expect(state.player.slayerPoints).toBeGreaterThan(0);
    expect(getSkillXp(state, "slayer")).toBeGreaterThan(0);

    state.player.slayerPoints = 60;
    const reward = buySlayerReward(state, "slayer_signet", 20_000);
    expect(reward.ok).toBe(true);
    if (!reward.ok) return;
    expect(reward.state.player.slayerPoints).toBe(10);
    expect(reward.state.player.bank.slayer_signet).toBe(1);
  });

  it("opens the fen and emberfall areas and their dungeons", () => {
    const state = createInitialGame(0, 1);
    const fen = startCombat(
      state,
      "whispering_fen",
      "bog_lurker",
      "accurate",
      null,
      50,
      null,
      0,
    );
    expect(fen.ok).toBe(true);

    const ember = startCombat(
      state,
      "emberfall",
      "ash_golem",
      "accurate",
      null,
      50,
      "emberdeep",
      0,
    );
    expect(ember.ok).toBe(true);
    if (!ember.ok) return;
    expect(ember.state.player.combat?.dungeonId).toBe("emberdeep");
  });
});

describe("cultivation", () => {
  it("trains both branches and spends branch insight", () => {
    const state = createInitialGame(0, 1);
    const breath = startActivity(state, "breath_practice", 0, 0);
    expect(breath.ok).toBe(true);
    if (!breath.ok) return;

    const trained = tick(breath.state, 18_000, 18_000);
    expect(trained.player.cultivation.breathInsight).toBe(3);
    expect(getSkillXp(trained, "cultivation")).toBe(72);

    const learned = learnCultivationNode(trained, "breath_quiet_ear", 20_000);
    expect(learned.ok).toBe(true);
    if (!learned.ok) return;
    expect(learned.state.player.cultivation.breathInsight).toBe(0);
    expect(learned.state.player.cultivation.unlocked).toContain(
      "breath_quiet_ear",
    );
    expect(getCultivationBonuses(learned.state, "breath").drop).toBeCloseTo(
      1.04,
    );

    const locked = startActivity(trained, "inner_alchemy_practice", 0, 20_000);
    expect(locked.ok).toBe(false);

    const high = withLevel(
      stopActivity(trained, 0, 20_000),
      "cultivation",
      10,
    );
    const alchemy = startActivity(high, "inner_alchemy_practice", 0, 20_000);
    expect(alchemy.ok).toBe(true);
    if (!alchemy.ok) return;
    const alchemyTrained = tick(alchemy.state, 7000, 30_000);
    expect(alchemyTrained.player.cultivation.alchemyInsight).toBe(1);
  });

  it("applies branch insights to gathering and artisan speed", () => {
    let state = withLevel(createInitialGame(0, 1), "cultivation", 20);
    state.player.cultivation.breathInsight = 8;
    state.player.cultivation.alchemyInsight = 3;

    const baseGather = getActionDuration(state, ACTIONS.oak_tree);
    const breath = learnCultivationNode(state, "breath_long_breath", 0);
    expect(breath.ok).toBe(true);
    if (!breath.ok) return;
    expect(getActionDuration(breath.state, ACTIONS.oak_tree)).toBeLessThan(
      baseGather,
    );

    const baseArtisan = getActionDuration(breath.state, ACTIONS.smelt_bronze);
    const alchemy = learnCultivationNode(
      breath.state,
      "alchemy_steady_hand",
      0,
    );
    expect(alchemy.ok).toBe(true);
    if (!alchemy.ok) return;
    expect(
      getActionDuration(alchemy.state, ACTIONS.smelt_bronze),
    ).toBeLessThan(baseArtisan);
  });

  it("aggregates double-output and input-saving effects", () => {
    const state = createInitialGame(0, 1);
    state.player.cultivation.unlocked = [
      "breath_soft_step",
      "alchemy_waste_not",
    ];
    expect(getCultivationBonuses(state, "breath").double).toBeCloseTo(0.03);
    expect(getCultivationBonuses(state, "alchemy").inputSave).toBeCloseTo(
      0.06,
    );
  });
});

describe("saving and migration", () => {
  it("round-trips a v7 game state", () => {
    let state = started("oak_tree");
    state = tick(state, 3000, 2000);
    const parsed = deserializeGame(serializeGame(state));

    expect(parsed).not.toBeNull();
    expect(parsed?.version).toBe(7);
    expect(parsed?.player.bank.oak_log).toBe(1);
    expect(parsed?.player.skills.woodcutting.xp).toBe(12);
    expect(parsed?.player.activities[0]?.actionId).toBe("oak_tree");
    expect(parsed?.player.activities[0]?.progressMs).toBe(0);
    expect(parsed?.player.mastery.oak_tree).toBeGreaterThan(0);
    expect(parsed?.player.collection.items).toContain("oak_log");
  });

  it("migrates a v1 save into the v7 format", () => {
    const state = withLevel(createInitialGame(1000, 1), "woodcutting", 5);
    state.player.unlockedUpgrades = ["bronze_axe"];
    const raw = JSON.parse(serializeGame(state)) as any;
    raw.version = 1;
    raw.player.skills = { woodcutting: { xp: xpForLevel(5) } };
    raw.player.equippedTool = "bronze_axe";
    delete raw.player.equippedTools;
    delete raw.player.activities;
    delete raw.player.farms;
    delete raw.player.pens;

    const migrated = deserializeGame(JSON.stringify(raw));
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(7);
    expect(migrated?.player.skills.farming.xp).toBe(0);
    expect(migrated?.player.activities[0]).toBeNull();
    expect(migrated?.player.farms).toHaveLength(3);
    expect(migrated?.player.pens).toHaveLength(2);
    expect(migrated?.player.equippedTools.woodcutting).toBe("bronze_axe");
  });

  it("migrates a v2 single-slot save into the v7 slot array", () => {
    const state = started("oak_tree");
    const raw = JSON.parse(serializeGame(state)) as any;
    raw.version = 2;
    raw.player.activity = raw.player.activities[0];
    delete raw.player.activities;
    delete raw.player.farms;
    delete raw.player.pens;

    const migrated = deserializeGame(JSON.stringify(raw));
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(7);
    expect(migrated?.player.activities[0]?.actionId).toBe("oak_tree");
    expect(migrated?.player.activities[1]).toBeNull();
    expect(migrated?.player.farms).toHaveLength(3);
  });

  it("migrates a v3 save and defaults combat fields", () => {
    const state = createInitialGame(1000, 1);
    const raw = JSON.parse(serializeGame(state)) as any;
    raw.version = 3;
    delete raw.player.equipment;
    delete raw.player.combat;
    delete raw.player.mastery;
    delete raw.player.masteryPool;
    delete raw.player.collection;
    raw.player.bank = { oak_log: 3 };
    raw.player.skills = Object.fromEntries(
      Object.entries(raw.player.skills).filter(
        ([id]) => !["attack", "strength", "defence", "hitpoints", "ranged", "magic"].includes(id),
      ),
    );

    const migrated = deserializeGame(JSON.stringify(raw));
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(7);
    expect(migrated?.player.equipment.weapon).toBeNull();
    expect(migrated?.player.combat).toBeNull();
    expect(migrated?.player.skills.attack.xp).toBe(0);
    expect(migrated?.player.mastery).toEqual({});
    expect(migrated?.player.collection.items).toContain("oak_log");
  });

  it("migrates a v4 save and defaults mastery fields", () => {
    const state = createInitialGame(1000, 1);
    const raw = JSON.parse(serializeGame(state)) as any;
    raw.version = 4;
    delete raw.player.mastery;
    delete raw.player.masteryPool;
    delete raw.player.collection;

    const migrated = deserializeGame(JSON.stringify(raw));
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(7);
    expect(migrated?.player.mastery).toEqual({});
    expect(migrated?.player.collection.items).toEqual([]);
  });

  it("migrates a v5 save and defaults prayer and Slayer fields", () => {
    const state = createInitialGame(1000, 1);
    state.player.prayer = { points: 8, active: "strength" };
    state.player.slayerTask = {
      monsterId: "rat",
      remaining: 3,
      total: 5,
      rewardXp: 100,
      points: 2,
    };
    state.player.slayerPoints = 7;
    state.player.slayerRewards = ["slayer_signet"];
    const raw = JSON.parse(serializeGame(state)) as any;
    raw.version = 5;
    delete raw.player.prayer;
    delete raw.player.slayerTask;
    delete raw.player.slayerPoints;
    delete raw.player.slayerRewards;

    const migrated = deserializeGame(JSON.stringify(raw));
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(7);
    expect(migrated?.player.prayer).toEqual({ points: 0, active: "none" });
    expect(migrated?.player.slayerTask).toBeNull();
    expect(migrated?.player.slayerPoints).toBe(0);
    expect(migrated?.player.slayerRewards).toEqual([]);
    expect(migrated?.player.cultivation).toEqual({
      breathInsight: 0,
      alchemyInsight: 0,
      unlocked: [],
    });
  });

  it("migrates a v6 save and defaults cultivation fields", () => {
    const state = createInitialGame(1000, 1);
    state.player.cultivation = {
      breathInsight: 4,
      alchemyInsight: 2,
      unlocked: ["breath_quiet_ear"],
    };
    const raw = JSON.parse(serializeGame(state)) as any;
    raw.version = 6;
    delete raw.player.cultivation;

    const migrated = deserializeGame(JSON.stringify(raw));
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(7);
    expect(migrated?.player.cultivation).toEqual({
      breathInsight: 0,
      alchemyInsight: 0,
      unlocked: [],
    });
  });

  it("rejects malformed saves", () => {
    expect(deserializeGame("not json")).toBeNull();
    expect(deserializeGame(JSON.stringify({ version: 99 }))).toBeNull();
  });
});

describe("offline progression", () => {
  it("simulates one hour of woodcutting", () => {
    const state = started("oak_tree", 0, 0);
    const now = 60 * 60 * 1000;
    const { state: next, report } = simulateOffline(state, now, now);

    expect(report).not.toBeNull();
    expect(report?.actions[0]?.cycles).toBeGreaterThanOrEqual(1200);
    expect(report?.actions[0]?.xpGained).toBeGreaterThan(14400);
    expect(next.player.bank.oak_log).toBeGreaterThanOrEqual(1200);
    expect(next.player.activities[0]?.progressMs).toBeLessThan(
      getActionDuration(next, ACTIONS.oak_tree),
    );
    expect(getSkillLevel(next, "woodcutting")).toBeGreaterThan(1);
  });

  it("caps offline progress at 24 hours", () => {
    const state = started("oak_tree", 0, 0);
    const now = 48 * 60 * 60 * 1000;
    const { state: next, report } = simulateOffline(state, now, now);

    expect(report?.capped).toBe(true);
    expect(report?.effectiveMs).toBe(24 * 60 * 60 * 1000);
    expect(report?.actions[0]?.cycles).toBeGreaterThanOrEqual(28800);
    expect(next.player.bank.oak_log).toBeGreaterThanOrEqual(28800);
  });

  it("reports cultivation insight from offline training", () => {
    const state = started("breath_practice", 0, 0);
    const now = 60 * 60 * 1000;
    const { state: next, report } = simulateOffline(state, now, now);

    expect(report).not.toBeNull();
    expect(report?.actions[0]?.insightGained).toBeGreaterThan(0);
    expect(next.player.cultivation.breathInsight).toBeGreaterThan(0);
  });

  it("stops an offline artisan action when materials run out", () => {
    let state = createInitialGame(0, 1);
    state = { ...state, player: { ...state.player, bank: { copper_ore: 5 } } };
    const result = startActivity(state, "smelt_bronze", 0, 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const now = 10 * 60 * 60 * 1000;
    const { state: next, report } = simulateOffline(result.state, now, now);

    expect(report?.actions[0]?.cycles).toBe(2);
    expect(report?.actions[0]?.stoppedReason).toContain("Copper Ore");
    expect(next.player.activities[0]).toBeNull();
    expect(next.player.bank.bronze_bar).toBe(2);
    expect(next.player.bank.copper_ore).toBe(1);
  });

  it("advances an offline queue after a single-cycle action", () => {
    let state = withLevel(createInitialGame(0, 1), "smithing", 5);
    state = { ...state, player: { ...state.player, bank: { copper_ore: 6 } } };
    const first = startActivity(state, "smelt_bronze", 0, 0);
    if (!first.ok) throw new Error(first.reason);
    state = first.state;
    const repeat = setRepeat(state, 0, false);
    if (!repeat.ok) throw new Error(repeat.reason);
    state = repeat.state;
    const queued = queueAction(state, 0, "smelt_bronze", 0);
    if (!queued.ok) throw new Error(queued.reason);
    state = queued.state;

    const now = 8000;
    const { state: next, report } = simulateOffline(state, now, now);
    expect(report?.actions).toHaveLength(2);
    expect(report?.actions[0]?.cycles).toBe(1);
    expect(report?.actions[1]?.cycles).toBe(1);
    expect(next.player.bank.bronze_bar).toBe(2);
    expect(next.player.bank.copper_ore).toBe(2);
    expect(next.player.activities[0]).toBeNull();
  });

  it("collects ranching products while away", () => {
    let state = createInitialGame(0, 1);
    state = {
      ...state,
      player: {
        ...state.player,
        pens: [{ animalId: "chicken", progressMs: 0 }, { animalId: null, progressMs: 0 }],
        bank: { wheat: 5 },
      },
    };
    const now = 30 * 60 * 1000;
    const { state: next, report } = simulateOffline(state, now, now);

    expect(report?.ranchItems.egg).toBe(6);
    expect(report?.ranchXp).toBe(45);
    expect(next.player.bank.egg).toBe(6);
    expect(next.player.bank.wheat).toBe(2);
  });

  it("reports crops that became ready while away", () => {
    let state = createInitialGame(0, 1);
    state = { ...state, player: { ...state.player, bank: { potato_seed: 1 } } };
    const plant = plantCrop(state, 0, "potato", 0);
    if (!plant.ok) throw new Error(plant.reason);
    state = plant.state;

    const now = 6 * 60 * 1000;
    const { report } = simulateOffline(state, now, now);
    expect(report?.readyCrops).toBe(1);
  });

  it("does nothing when no action is running and nothing is passive", () => {
    const state = createInitialGame(0, 1);
    const { report } = simulateOffline(state, 60 * 60 * 1000, 60 * 60 * 1000);
    expect(report).toBeNull();
  });
});
