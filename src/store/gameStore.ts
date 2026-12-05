import { create } from "zustand";
import { ACTIONS } from "../engine/content";
import {
  abandonSlayerTask,
  assignSlayerTask as assignSlayerTaskState,
  buyAnimal,
  buyFeed,
  buySeed,
  buySlayerReward as buySlayerRewardState,
  buyUpgrade,
  clearQueue,
  createInitialGame,
  equipItem,
  harvestAll,
  harvestPlot,
  learnCultivationNode as learnCultivationNodeState,
  plantCrop,
  queueAction,
  removeQueuedAction,
  sellItem,
  setCombatSettings,
  setPrayer as setPrayerState,
  setRepeat,
  startActivity,
  startCombat,
  stopActivity,
  stopCombat,
  tick,
  unequipItem,
} from "../engine/engine";
import type {
  ActionId,
  AnimalId,
  AreaId,
  CombatStyle,
  CropId,
  CultivationNodeId,
  DungeonId,
  EquipmentSlot,
  GameState,
  ItemId,
  MonsterId,
  OfflineReport,
  PrayerId,
  SkillId,
  SlayerRewardId,
  UpgradeId,
} from "../engine/types";
import {
  clearSave,
  importGame,
  loadGame,
  saveGame,
  serializeGame,
} from "../engine/save";

export type View = SkillId | "home" | "bank" | "journal";

export type Toast = {
  id: number;
  message: string;
  tone: "info" | "error";
};

type GameStore = {
  state: GameState;
  view: View;
  offlineReport: OfflineReport | null;
  savedAt: number;
  dirty: boolean;
  saveFlash: boolean;
  toast: Toast | null;
  setView: (view: View) => void;
  start: (actionId: ActionId, slot?: number) => void;
  stop: (slot?: number) => void;
  setRepeat: (slot: number, repeat: boolean) => void;
  queue: (slot: number, actionId: ActionId) => void;
  clearQueue: (slot: number) => void;
  removeQueued: (slot: number, index: number) => void;
  buy: (upgradeId: UpgradeId) => void;
  sell: (itemId: ItemId, quantity: number) => void;
  sellAll: (itemId: ItemId) => void;
  plant: (plotIndex: number, cropId: CropId) => void;
  harvest: (plotIndex: number) => void;
  harvestAll: () => void;
  buySeed: (cropId: CropId, quantity: number) => void;
  buyAnimal: (penIndex: number, animalId: AnimalId) => void;
  buyFeed: (quantity?: number) => void;
  equip: (itemId: ItemId) => void;
  unequip: (slot: EquipmentSlot) => void;
  startCombat: (
    areaId: AreaId,
    monsterId: MonsterId,
    style: CombatStyle,
    foodItem: ItemId | null,
    autoEatPercent: number,
    dungeonId?: DungeonId | null,
  ) => void;
  stopCombat: () => void;
  updateCombatSettings: (
    style: CombatStyle,
    foodItem: ItemId | null,
    autoEatPercent: number,
  ) => void;
  setPrayer: (prayerId: PrayerId) => void;
  assignSlayerTask: (monsterId: MonsterId) => void;
  abandonSlayerTask: () => void;
  buySlayerReward: (rewardId: SlayerRewardId) => void;
  learnCultivationNode: (nodeId: CultivationNodeId) => void;
  tick: (elapsedMs: number) => void;
  saveNow: () => void;
  dismissOffline: () => void;
  dismissToast: () => void;
  exportSave: () => string;
  importSave: (json: string) => { ok: boolean; error?: string };
  reset: () => void;
};

const bootAt = Date.now();
const initialLoad = loadGame(bootAt);
const shouldPersist =
  Boolean(initialLoad.report) ||
  initialLoad.source === "legacy" ||
  initialLoad.source === "backup";
const initialState = shouldPersist
  ? saveGame(initialLoad.state, bootAt)
  : initialLoad.state;
let toastCounter = 0;

function showToast(
  set: (partial: Partial<GameStore>) => void,
  message: string,
  tone: Toast["tone"] = "info",
) {
  toastCounter += 1;
  const id = toastCounter;
  set({ toast: { id, message, tone } });
  window.setTimeout(() => {
    const current = useGameStore.getState().toast;
    if (current?.id === id) useGameStore.setState({ toast: null });
  }, 3200);
}

export const useGameStore = create<GameStore>()((set, get) => ({
  state: initialState,
  view: "home",
  offlineReport: initialLoad.report,
  savedAt: initialState.lastSavedAt,
  dirty: false,
  saveFlash: false,
  toast: null,

  setView: (view) => set({ view }),

  start: (actionId, slot) => {
    const result = startActivity(get().state, actionId, slot);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    const action = ACTIONS[actionId];
    set({
      state: result.state,
      view: get().view === "home" ? "home" : action?.skillId ?? "woodcutting",
      dirty: true,
    });
  },

  stop: (slot) => {
    set({ state: stopActivity(get().state, slot), dirty: true });
  },

  setRepeat: (slot, repeat) => {
    const result = setRepeat(get().state, slot, repeat);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  queue: (slot, actionId) => {
    const result = queueAction(get().state, slot, actionId);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  clearQueue: (slot) => {
    set({ state: clearQueue(get().state, slot), dirty: true });
  },

  removeQueued: (slot, index) => {
    set({ state: removeQueuedAction(get().state, slot, index), dirty: true });
  },

  buy: (upgradeId) => {
    const result = buyUpgrade(get().state, upgradeId);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
    showToast(set, "Upgrade equipped. The work should go a little faster now.", "info");
  },

  sell: (itemId, quantity) => {
    const result = sellItem(get().state, itemId, quantity);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  sellAll: (itemId) => {
    get().sell(itemId, get().state.player.bank[itemId] ?? 0);
  },

  plant: (plotIndex, cropId) => {
    const result = plantCrop(get().state, plotIndex, cropId);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  harvest: (plotIndex) => {
    const result = harvestPlot(get().state, plotIndex);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  harvestAll: () => {
    const result = harvestAll(get().state);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  buySeed: (cropId, quantity) => {
    const result = buySeed(get().state, cropId, quantity);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  buyAnimal: (penIndex, animalId) => {
    const result = buyAnimal(get().state, penIndex, animalId);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  buyFeed: (quantity = 10) => {
    const result = buyFeed(get().state, quantity);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  equip: (itemId) => {
    const result = equipItem(get().state, itemId);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  unequip: (slot) => {
    const result = unequipItem(get().state, slot);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  startCombat: (
    areaId,
    monsterId,
    style,
    foodItem,
    autoEatPercent,
    dungeonId = null,
  ) => {
    const result = startCombat(
      get().state,
      areaId,
      monsterId,
      style,
      foodItem,
      autoEatPercent,
      dungeonId,
    );
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, view: "attack", dirty: true });
  },

  stopCombat: () => {
    set({ state: stopCombat(get().state), dirty: true });
  },

  updateCombatSettings: (style, foodItem, autoEatPercent) => {
    const result = setCombatSettings(
      get().state,
      style,
      foodItem,
      autoEatPercent,
    );
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  setPrayer: (prayerId) => {
    const result = setPrayerState(get().state, prayerId);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  assignSlayerTask: (monsterId) => {
    const result = assignSlayerTaskState(get().state, monsterId);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
  },

  abandonSlayerTask: () => {
    set({ state: abandonSlayerTask(get().state), dirty: true });
  },

  buySlayerReward: (rewardId) => {
    const result = buySlayerRewardState(get().state, rewardId);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
    showToast(set, "Slayer reward redeemed.", "info");
  },

  learnCultivationNode: (nodeId) => {
    const result = learnCultivationNodeState(get().state, nodeId);
    if (!result.ok) {
      showToast(set, result.reason, "error");
      return;
    }
    set({ state: result.state, dirty: true });
    showToast(set, "Cultivation insight learned.", "info");
  },

  tick: (elapsedMs) => {
    set({ state: tick(get().state, elapsedMs), dirty: true });
  },

  saveNow: () => {
    const now = Date.now();
    const next = saveGame(get().state, now);
    set({ state: next, savedAt: now, dirty: false, saveFlash: true });
    window.setTimeout(() => {
      useGameStore.setState({ saveFlash: false });
    }, 1200);
  },

  dismissOffline: () => set({ offlineReport: null }),

  dismissToast: () => set({ toast: null }),

  exportSave: () => serializeGame(get().state),

  importSave: (json) => {
    const result = importGame(json, Date.now());
    if (!result) {
      return { ok: false, error: "That file is not a valid Stillvale save." };
    }
    set({
      state: result.state,
      view: "home",
      offlineReport: result.report,
      savedAt: result.state.lastSavedAt,
      dirty: true,
    });
    const saved = saveGame(result.state, Date.now());
    set({ state: saved, savedAt: saved.lastSavedAt, dirty: false });
    showToast(set, "Save imported.", "info");
    return { ok: true };
  },

  reset: () => {
    clearSave();
    const now = Date.now();
    const fresh = createInitialGame(now);
    const saved = saveGame(fresh, now);
    set({
      state: saved,
      view: "home",
      offlineReport: null,
      savedAt: now,
      dirty: false,
      toast: null,
    });
  },
}));
