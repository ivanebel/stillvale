import { useEffect, useRef, useState, type CSSProperties } from "react";
import { getSkillPixelScene } from "../../content/pixelScenes";
import type { SkillId } from "../../engine/types";

export function PixelActionScene({
  skillId,
  sessionCycles,
}: {
  skillId: SkillId;
  sessionCycles: number;
}) {
  const sceneId = getSkillPixelScene(skillId);
  const [impact, setImpact] = useState(false);
  const previousCycles = useRef(sessionCycles);

  useEffect(() => {
    if (sessionCycles > previousCycles.current) {
      setImpact(true);
    }
    previousCycles.current = sessionCycles;
  }, [sessionCycles]);

  useEffect(() => {
    if (!impact) return;
    const timer = window.setTimeout(() => setImpact(false), 180);
    return () => window.clearTimeout(timer);
  }, [impact]);

  if (!sceneId) return null;

  return (
    <span
      className={`pixel-scene${impact ? " is-impact" : ""}`}
      style={
        {
          "--pixel-scene": `url(${import.meta.env.BASE_URL}pixel/${sceneId}.png)`,
        } as CSSProperties
      }
      aria-hidden="true"
    />
  );
}
