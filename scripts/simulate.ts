import { ACTIONS, ITEMS, SKILLS, UPGRADES } from "../src/engine/content";
import {
  createInitialGame,
  getSkillLevel,
  getSkillXp,
  simulateOffline,
  startActivity,
} from "../src/engine/engine";
import { formatActionTime, formatNumber, xpForLevel } from "../src/engine/formulas";
import type { ActionId, ItemId, SkillId, UpgradeId } from "../src/engine/types";

function arg(name: string, fallback: string): string {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

const actionId = arg("action", "oak_tree") as ActionId;
const hours = Math.max(0.01, Number(arg("hours", "24")) || 24);
const toolArg = arg("tool", "none");
const fromArg = Number(arg("from", "0"));
const stock = Math.max(0, Math.floor(Number(arg("stock", "100000")) || 0));

const action = ACTIONS[actionId];
if (!action) {
  console.error(`Unknown action: ${actionId}`);
  console.error(`Available actions: ${Object.keys(ACTIONS).join(", ")}`);
  process.exit(1);
}

const tool = toolArg === "none" ? null : (toolArg as UpgradeId);
if (tool && !UPGRADES[tool]) {
  console.error(`Unknown tool: ${toolArg}`);
  console.error(`Available tools: ${Object.keys(UPGRADES).join(", ")}`);
  process.exit(1);
}
if (tool && UPGRADES[tool].skillId !== action.skillId) {
  console.error(
    `${UPGRADES[tool].name} is for ${SKILLS[UPGRADES[tool].skillId].name}, not ${SKILLS[action.skillId].name}.`,
  );
  process.exit(1);
}

const skillId: SkillId = action.skillId;
const skill = SKILLS[skillId];
const startLevel = Math.max(
  action.level,
  Math.min(99, fromArg || action.level),
  tool ? UPGRADES[tool].level : 1,
);

let state = createInitialGame(0, 123456789);
state.player.skills[skillId].xp = xpForLevel(startLevel);
for (const input of action.inputs) {
  state.player.bank[input.itemId] = stock;
}
if (tool) {
  state.player.unlockedUpgrades = [tool];
  state.player.equippedTools[skillId] = tool;
}

const started = startActivity(state, actionId, 0, 0);
if (!started.ok) {
  console.error(started.reason);
  process.exit(1);
}
state = started.state;

const elapsedMs = hours * 60 * 60 * 1000;
const { state: after, report } = simulateOffline(
  state,
  elapsedMs,
  elapsedMs,
  elapsedMs,
);

if (!report) {
  console.error("Simulation produced no report.");
  process.exit(1);
}

const beforeLevel = getSkillLevel(state, skillId);
const afterLevel = getSkillLevel(after, skillId);
const actionReport = report.actions[0];
if (!actionReport) {
  console.error("Simulation produced no action report.");
  process.exit(1);
}
const xpPerHour = actionReport.xpGained / hours;
const itemsPerHour =
  (Object.values(actionReport.itemsGained) as number[]).reduce(
    (sum, quantity) => sum + quantity,
    0,
  ) / hours;

console.log("");
console.log("Stillvale — balance simulation");
console.log("────────────────────────────────────────");
console.log(`Skill        ${skill.name}`);
console.log(`Action       ${action.name} (level ${action.level})`);
console.log(`Start level  ${beforeLevel}`);
console.log(`Upgrade      ${tool ? UPGRADES[tool].name : "None"}`);
console.log(
  `Duration     ${formatActionTime(
    Math.round(action.durationMs * (tool ? UPGRADES[tool].intervalMultiplier : 1)),
  )}`,
);
console.log(`XP/action    ${formatNumber(action.xp)}`);
if (action.inputs.length > 0) {
  console.log(
    `Inputs       ${action.inputs
      .map((input) => `${ITEMS[input.itemId].name} ×${input.quantity}`)
      .join(", ")}`,
  );
}
console.log(`Simulating   ${hours}h`);
console.log("────────────────────────────────────────");
console.log(`Cycles       ${formatNumber(actionReport.cycles)}`);
console.log(`XP gained    ${formatNumber(actionReport.xpGained)} (${formatNumber(xpPerHour)}/h)`);
console.log(
  `Items        ${formatNumber(itemsPerHour * hours)} (${formatNumber(itemsPerHour)}/h)`,
);
console.log(`End level    ${afterLevel} (${formatNumber(getSkillXp(after, skillId))} XP)`);
console.log(
  `Levels       ${beforeLevel} → ${afterLevel} (+${Math.max(0, afterLevel - beforeLevel)})`,
);
if (actionReport.stoppedReason) {
  console.log(`Stopped      ${actionReport.stoppedReason}`);
}
console.log("────────────────────────────────────────");
for (const [itemId, quantity] of Object.entries(actionReport.itemsGained) as [
  ItemId,
  number,
][]) {
  if (quantity > 0) {
    console.log(`  ${ITEMS[itemId].name.padEnd(20)} ×${formatNumber(quantity)}`);
  }
}
console.log("");
