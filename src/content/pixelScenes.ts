import type { SkillId } from "../engine/types";

export type PixelSceneId = "tree" | "rock" | "anvil";

export const SKILL_PIXEL_SCENES: Partial<Record<SkillId, PixelSceneId>> = {
  woodcutting: "tree",
  mining: "rock",
  smithing: "anvil",
};

export function getSkillPixelScene(
  skillId: SkillId,
): PixelSceneId | null {
  return SKILL_PIXEL_SCENES[skillId] ?? null;
}
