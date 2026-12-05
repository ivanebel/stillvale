export type SkillId =
  | "woodcutting"
  | "mining"
  | "fishing"
  | "hunting"
  | "foraging"
  | "thieving"
  | "woodworking"
  | "smithing"
  | "crafting"
  | "cooking"
  | "alchemy"
  | "runecrafting"
  | "farming"
  | "ranching"
  | "attack"
  | "strength"
  | "defence"
  | "hitpoints"
  | "ranged"
  | "magic"
  | "prayer"
  | "slayer"
  | "cultivation";

export type CombatSkillId =
  | "attack"
  | "strength"
  | "defence"
  | "hitpoints"
  | "ranged"
  | "magic";
export type CombatStyle =
  | "accurate"
  | "aggressive"
  | "defensive"
  | "ranged"
  | "magic";
export type EquipmentSlot = "weapon" | "body" | "ring";
export type MonsterId =
  | "rat"
  | "chicken"
  | "cow"
  | "goblin"
  | "goblin_chief"
  | "bog_lurker"
  | "fen_witch"
  | "drowned_knight"
  | "ash_golem"
  | "cinder_wyrm"
  | "ember_knight";
export type AreaId =
  | "old_meadow"
  | "rat_warren"
  | "whispering_fen"
  | "emberfall";
export type DungeonId = "rat_warren" | "sunken_chapel" | "emberdeep";
export type PrayerId =
  | "none"
  | "accuracy"
  | "strength"
  | "defence"
  | "protection";
export type SlayerRewardId = "slayer_signet";
export type CultivationBranch = "breath" | "alchemy";
export type CultivationNodeId =
  | "breath_quiet_ear"
  | "breath_soft_step"
  | "breath_long_breath"
  | "breath_clear_mind"
  | "breath_patience"
  | "breath_deep_roots"
  | "alchemy_steady_hand"
  | "alchemy_waste_not"
  | "alchemy_refined_eye"
  | "alchemy_inner_furnace"
  | "alchemy_endurance"
  | "alchemy_masterwork";

export type ItemId =
  // Woodcutting
  | "branch"
  | "oak_log"
  | "willow_log"
  | "maple_log"
  | "yew_log"
  | "elder_log"
  | "silverwood_log"
  | "bird_nest"
  | "resin"
  // Mining
  | "stone"
  | "copper_ore"
  | "iron_ore"
  | "coal"
  | "silver_ore"
  | "gold_ore"
  | "mithril_ore"
  | "runite_ore"
  // Smithing
  | "bronze_bar"
  | "iron_bar"
  | "steel_bar"
  | "silver_bar"
  | "gold_bar"
  | "mithril_bar"
  | "runite_bar"
  // Woodworking
  | "oak_plank"
  | "willow_plank"
  | "maple_plank"
  | "yew_plank"
  | "silverwood_plank"
  // Fishing
  | "raw_minnow"
  | "raw_trout"
  | "raw_pike"
  | "raw_salmon"
  | "raw_bass"
  | "raw_moonfish"
  | "raw_silverfin"
  | "seaweed"
  | "pearl"
  // Cooking
  | "cooked_minnow"
  | "cooked_trout"
  | "cooked_pike"
  | "cooked_salmon"
  | "cooked_bass"
  | "cooked_moonfish"
  | "cooked_silverfin"
  | "fish_stew"
  // Woodworking gear
  | "oak_bow"
  | "willow_bow"
  | "maple_staff"
  | "yew_longbow"
  | "silverwood_staff"
  | "oak_furniture"
  | "maple_furniture"
  // Smithing gear
  | "bronze_dagger"
  | "iron_sword"
  | "silver_ring"
  | "gold_ring"
  | "steel_platebody"
  | "mithril_sword"
  | "runite_sword"
  // Farming
  | "potato_seed"
  | "wheat_seed"
  | "carrot_seed"
  | "pumpkin_seed"
  | "potato"
  | "wheat"
  | "carrot"
  | "pumpkin"
  // Ranching
  | "egg"
  | "milk"
  | "wool"
  // Cooking with farm produce
  | "bread"
  | "vegetable_stew"
  | "omelette"
  | "pumpkin_pie"
  // Combat
  | "bones"
  | "feather"
  | "cowhide"
  | "raw_beef"
  | "cooked_beef"
  | "goblin_ear"
  // Smithing armor
  | "bronze_platebody"
  | "iron_platebody"
  | "mithril_platebody"
  | "runite_platebody"
  // Hunting
  | "rabbit_hide"
  | "raw_rabbit"
  | "fox_pelt"
  | "boar_hide"
  | "raw_boar"
  | "stag_antler"
  | "shadow_pelt"
  // Foraging
  | "herb"
  | "berry"
  | "mushroom"
  | "fiber"
  | "moonbloom"
  // Crafting
  | "leather"
  | "cloth"
  | "bowstring"
  | "arrowshaft"
  | "arrow"
  | "leather_body"
  // Alchemy
  | "healing_potion"
  | "greater_healing_potion"
  | "moon_tonic"
  | "arcane_rune"
  // Runecrafting
  | "rune_essence"
  | "air_rune"
  | "water_rune"
  | "earth_rune"
  | "fire_rune"
  | "nature_rune"
  | "cosmic_rune"
  // Prayer
  | "big_bones"
  | "dragon_bones"
  // Phase 6 trinkets and rewards
  | "fen_lantern"
  | "ember_core"
  | "slayer_signet";

export type ActionId =
  // Woodcutting
  | "fallen_branches"
  | "oak_tree"
  | "willow_tree"
  | "maple_tree"
  | "yew_tree"
  | "elder_tree"
  | "silverwood_tree"
  // Mining
  | "stone_outcrop"
  | "copper_vein"
  | "iron_vein"
  | "coal_seam"
  | "silver_vein"
  | "gold_vein"
  | "mithril_vein"
  | "runite_vein"
  | "mine_rune_essence"
  // Fishing
  | "shallow_pool"
  | "river_bend"
  | "lake_edge"
  | "cold_stream"
  | "deep_water"
  | "moonlit_pool"
  | "silver_current"
  // Woodworking
  | "saw_oak_planks"
  | "saw_willow_planks"
  | "saw_maple_planks"
  | "saw_yew_planks"
  | "saw_silverwood_planks"
  | "oak_bow"
  | "willow_bow"
  | "oak_furniture"
  | "maple_staff"
  | "maple_furniture"
  | "yew_longbow"
  | "silverwood_staff"
  // Smithing
  | "smelt_bronze"
  | "smelt_iron"
  | "smelt_steel"
  | "smelt_silver"
  | "smelt_gold"
  | "smelt_mithril"
  | "smelt_runite"
  | "bronze_dagger"
  | "iron_sword"
  | "silver_ring"
  | "steel_platebody"
  | "gold_ring"
  | "mithril_sword"
  | "runite_sword"
  // Cooking
  | "cook_minnow"
  | "cook_trout"
  | "fish_stew"
  | "cook_pike"
  | "cook_salmon"
  | "cook_bass"
  | "cook_moonfish"
  | "cook_silverfin"
  | "bake_bread"
  | "cook_vegetable_stew"
  | "cook_omelette"
  | "bake_pumpkin_pie"
  | "cook_beef"
  // Smithing armor
  | "bronze_platebody"
  | "iron_platebody"
  | "mithril_platebody"
  | "runite_platebody"
  // Hunting
  | "snare_rabbit"
  | "trap_fox"
  | "track_boar"
  | "hunt_stag"
  | "shadow_cat"
  // Foraging
  | "gather_herbs"
  | "berry_bushes"
  | "mushroom_patch"
  | "wild_flax"
  | "moonbloom_patch"
  // Crafting
  | "tan_cowhide"
  | "tan_rabbit_hide"
  | "weave_cloth"
  | "spin_bowstring"
  | "fletch_arrows"
  | "craft_leather_body"
  // Woodworking support
  | "carve_arrowshafts"
  // Alchemy
  | "brew_healing_potion"
  | "brew_greater_healing"
  | "brew_moon_tonic"
  | "enchant_runes"
  // Runecrafting
  | "craft_air_runes"
  | "craft_water_runes"
  | "craft_earth_runes"
  | "craft_fire_runes"
  | "craft_nature_runes"
  | "craft_cosmic_runes"
  | "craft_arcane_runes"
  // Thieving
  | "pick_market_pockets"
  | "pick_locked_stalls"
  | "pick_manor_windows"
  | "pick_guild_vault"
  | "pick_silent_ledger"
  // Prayer
  | "meditate"
  | "bury_bones"
  | "offer_big_bones"
  | "offer_dragon_bones"
  // Cultivation
  | "breath_practice"
  | "inner_alchemy_practice";

export type UpgradeId =
  // Woodcutting
  | "bronze_axe"
  | "iron_axe"
  | "steel_axe"
  | "mithril_axe"
  | "runite_axe"
  // Mining
  | "bronze_pickaxe"
  | "iron_pickaxe"
  | "steel_pickaxe"
  | "mithril_pickaxe"
  | "runite_pickaxe"
  // Fishing
  | "oak_rod"
  | "willow_rod"
  | "maple_rod"
  | "yew_rod"
  | "silverwood_rod"
  // Woodworking
  | "oak_workbench"
  | "willow_workbench"
  | "maple_workbench"
  | "yew_workbench"
  | "silverwood_workbench"
  // Smithing
  | "bronze_anvil"
  | "iron_anvil"
  | "steel_anvil"
  | "mithril_anvil"
  | "runite_anvil"
  // Cooking
  | "campfire"
  | "stone_hearth"
  | "brick_oven"
  | "iron_stove"
  | "runite_stove"
  // Runecrafting
  | "air_altar"
  | "water_altar"
  | "earth_altar"
  | "fire_altar"
  | "cosmic_altar"
  // Thieving
  | "cloth_gloves"
  | "lockpicks"
  | "silent_boots"
  | "shadow_cloak"
  // Prayer
  | "small_shrine"
  | "stone_shrine"
  | "moon_shrine"
  // Cultivation
  | "straw_mat"
  | "incense_burner"
  | "jade_cushion"
  | "inner_cauldron";

export type CropId = "potato" | "wheat" | "carrot" | "pumpkin";
export type AnimalId = "chicken" | "cow" | "sheep";

export type SkillState = {
  xp: number;
};

export type ActivityState = {
  skillId: SkillId;
  actionId: ActionId;
  progressMs: number;
  startedAt: number;
  sessionXp: number;
  sessionItems: number;
  sessionCycles: number;
  repeat: boolean;
  queue: ActionId[];
};

export type FarmPlot = {
  cropId: CropId | null;
  plantedAt: number;
  readyAt: number;
};

export type Pen = {
  animalId: AnimalId | null;
  progressMs: number;
};

export type EquipmentState = {
  weapon: ItemId | null;
  body: ItemId | null;
  ring: ItemId | null;
};

export type CollectionState = {
  items: ItemId[];
  monsters: MonsterId[];
};

export type PrayerState = {
  points: number;
  active: PrayerId;
};

export type CultivationState = {
  breathInsight: number;
  alchemyInsight: number;
  unlocked: CultivationNodeId[];
};

export type SlayerTask = {
  monsterId: MonsterId;
  remaining: number;
  total: number;
  rewardXp: number;
  points: number;
};

export type CombatState = {
  monsterId: MonsterId;
  areaId: AreaId;
  dungeonId: DungeonId | null;
  waveIndex: number;
  waveKills: number;
  playerHp: number;
  monsterHp: number;
  playerTimerMs: number;
  monsterTimerMs: number;
  prayerDrainMs: number;
  style: CombatStyle;
  foodItem: ItemId | null;
  autoEatPercent: number;
  startedAt: number;
  sessionKills: number;
  sessionDamage: number;
  sessionXp: number;
  sessionLoot: Partial<Record<ItemId, number>>;
};

export type LogKind =
  | "system"
  | "loot"
  | "level"
  | "upgrade"
  | "sell"
  | "offline"
  | "passive"
  | "combat"
  | "mastery";

export type LogEntry = {
  id: number;
  at: number;
  kind: LogKind;
  message: string;
};

export type GameStats = {
  actionsCompleted: number;
  itemsGained: number;
  gpEarned: number;
  totalXp: number;
  playtimeMs: number;
};

export type PlayerState = {
  gp: number;
  skills: Record<SkillId, SkillState>;
  bank: Record<string, number>;
  unlockedUpgrades: UpgradeId[];
  equippedTools: Partial<Record<SkillId, UpgradeId>>;
  activities: (ActivityState | null)[];
  farms: FarmPlot[];
  pens: Pen[];
  equipment: EquipmentState;
  combat: CombatState | null;
  prayer: PrayerState;
  cultivation: CultivationState;
  slayerTask: SlayerTask | null;
  slayerPoints: number;
  slayerRewards: SlayerRewardId[];
  mastery: Partial<Record<ActionId, number>>;
  masteryPool: Partial<Record<SkillId, number>>;
  collection: CollectionState;
  stats: GameStats;
  log: LogEntry[];
  nextLogId: number;
};

export type GameState = {
  version: 7;
  seed: number;
  rngState: number;
  createdAt: number;
  lastSavedAt: number;
  player: PlayerState;
};

export type OfflineActionReport = {
  slot: number;
  skillId: SkillId;
  actionName: string;
  cycles: number;
  xpGained: number;
  itemsGained: Partial<Record<ItemId, number>>;
  gpGained: number;
  insightGained: number;
  stoppedReason?: string;
};

export type OfflineReport = {
  elapsedMs: number;
  effectiveMs: number;
  capped: boolean;
  actions: OfflineActionReport[];
  levels: { skillId: SkillId; from: number; to: number }[];
  readyCrops: number;
  ranchItems: Partial<Record<ItemId, number>>;
  ranchXp: number;
  ranchPaused: boolean;
  combat: OfflineCombatReport | null;
};

export type OfflineCombatReport = {
  monsterName: string;
  kills: number;
  damageDealt: number;
  xpGained: number;
  loot: Partial<Record<ItemId, number>>;
  gpGained: number;
  died: boolean;
  dungeonComplete: boolean;
  stoppedReason?: string;
};

export type ActionResult =
  | { ok: true; state: GameState }
  | { ok: false; state: GameState; reason: string };
