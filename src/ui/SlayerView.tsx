import {
  Coins,
  Lock,
  MapPin,
  Skull,
  Sparkles,
  Swords,
  Target,
  Trophy,
} from "lucide-react";
import type { CSSProperties } from "react";
import {
  getMonsterArea,
  ITEMS,
  MONSTERS,
  SKILLS,
  SLAYER_REWARDS,
  SLAYER_TARGETS,
} from "../engine/content";
import { getSkillLevel, getSkillXp } from "../engine/engine";
import { formatNumber, getLevelProgress } from "../engine/formulas";
import { useGameStore } from "../store/gameStore";
import { GlyphIcon, ItemIcon } from "./components/ItemIcon";
import { ProgressBar } from "./components/ProgressBar";

export function SlayerView() {
  const state = useGameStore((store) => store.state);
  const assignSlayerTask = useGameStore((store) => store.assignSlayerTask);
  const abandonSlayerTask = useGameStore((store) => store.abandonSlayerTask);
  const buySlayerReward = useGameStore((store) => store.buySlayerReward);
  const setView = useGameStore((store) => store.setView);

  const skill = SKILLS.slayer;
  const level = getSkillLevel(state, "slayer");
  const xp = getSkillXp(state, "slayer");
  const progress = getLevelProgress(xp);
  const task = state.player.slayerTask;
  const taskMonster = task ? MONSTERS[task.monsterId] : null;
  const taskArea = task ? getMonsterArea(task.monsterId) : null;
  const unlocked = SLAYER_TARGETS.filter((target) => target.level <= level);
  const reward = SLAYER_REWARDS[0];
  const rewardOwned = state.player.slayerRewards.includes(reward.id);

  return (
    <main className="main-panel panel">
      <div className="skill-hero">
        <div
          className="skill-emblem"
          aria-hidden="true"
          style={{ "--tint": skill.tint } as CSSProperties}
        >
          <Skull size={30} strokeWidth={1.6} />
        </div>
        <div className="skill-hero-main">
          <div className="skill-title-row">
            <div>
              <p className="eyebrow">Combat skill</p>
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
            label="Slayer level progress"
          />
        </div>
      </div>

      <div className="skill-toolbar">
        <div className="toolbar-note">
          <Target size={14} />
          <span>
            {task
              ? `Contract active · ${task.remaining} remaining`
              : `${unlocked.length} targets unlocked`}
          </span>
        </div>
      </div>

      <div className="skill-content">
        <div className="meta-grid">
          <div className="meta-box">
            <span className="meta-label">Slayer points</span>
            <strong>{formatNumber(state.player.slayerPoints)}</strong>
            <span className="meta-sub">Earned from completed contracts</span>
          </div>
          <div className="meta-box">
            <span className="meta-label">Current contract</span>
            <strong>{taskMonster ? taskMonster.name : "None"}</strong>
            <span className="meta-sub">
              {task
                ? `${task.remaining} / ${task.total} remaining`
                : "Accept a contract below"}
            </span>
          </div>
          <div className="meta-box">
            <span className="meta-label">Targets unlocked</span>
            <strong>
              {unlocked.length} <small>/ {SLAYER_TARGETS.length}</small>
            </strong>
            <span className="meta-sub">New targets open with Slayer levels</span>
          </div>
          <div className="meta-box">
            <span className="meta-label">Contract bonus</span>
            <strong>+20% combat XP</strong>
            <span className="meta-sub">While fighting your assigned target</span>
          </div>
        </div>

        {task && taskMonster ? (
          <article className="slayer-task">
            <div className="slayer-task-head">
              <GlyphIcon glyph={taskMonster.icon} tint={taskMonster.tint} size="lg" />
              <div>
                <p className="eyebrow">Current contract</p>
                <h3>
                  {taskMonster.name} <span>×{task.total}</span>
                </h3>
                <span>
                  {taskArea ? `${taskArea.name} · ` : ""}
                  {formatNumber(task.rewardXp)} bonus XP · {task.points} Slayer points
                </span>
              </div>
              <Skull size={20} className="slayer-task-mark" />
            </div>
            <div className="slayer-task-progress">
              <div>
                <span>Progress</span>
                <strong>
                  {task.total - task.remaining} / {task.total}
                </strong>
              </div>
              <ProgressBar
                value={task.total - task.remaining}
                max={task.total}
                variant="gold"
                label="Slayer contract progress"
              />
            </div>
            <div className="slayer-task-actions">
              <button className="btn btn--primary btn--sm" onClick={() => setView("attack")}>
                <Swords size={12} />
                Go to combat
              </button>
              <button className="btn btn--ghost btn--sm" onClick={abandonSlayerTask}>
                Abandon contract
              </button>
            </div>
          </article>
        ) : (
          <article className="slayer-task is-empty">
            <div className="slayer-task-head">
              <div className="skill-emblem skill-emblem--amber">
                <Skull size={22} />
              </div>
              <div>
                <p className="eyebrow">No active contract</p>
                <h3>The master is waiting</h3>
                <span>Pick a target below. Every kill counts toward the contract.</span>
              </div>
            </div>
          </article>
        )}

        <div className="section-head section-head--spaced">
          <div>
            <p className="eyebrow">Slayer master</p>
            <h3>Available contracts</h3>
          </div>
          <span className="muted-label">Higher Slayer levels unlock tougher targets</span>
        </div>

        <div className="monster-grid">
          {SLAYER_TARGETS.map((target) => {
            const monster = MONSTERS[target.monsterId];
            const area = getMonsterArea(target.monsterId);
            const locked = level < target.level;
            const active = task?.monsterId === target.monsterId;
            return (
              <article
                key={target.monsterId}
                className={`monster-card${locked ? " is-locked" : ""}`}
              >
                <div className="monster-card-head">
                  <GlyphIcon glyph={monster.icon} tint={monster.tint} size="md" />
                  <div>
                    <strong>{monster.name}</strong>
                    <span>
                      Level {monster.level}
                      {area ? ` · ${area.name}` : ""}
                    </span>
                  </div>
                  {locked ? (
                    <span className="pill pill--locked">
                      <Lock size={10} /> Slayer {target.level}
                    </span>
                  ) : active ? (
                    <span className="pill pill--live">Active</span>
                  ) : null}
                </div>
                <div className="monster-facts">
                  <span>{monster.maxHp} HP</span>
                  <span>{monster.maxHit} max hit</span>
                  <span>{monster.evasion} evasion</span>
                </div>
                <button
                  className="btn btn--primary btn--block btn--sm"
                  onClick={() => assignSlayerTask(target.monsterId)}
                  disabled={locked || Boolean(task)}
                >
                  {locked
                    ? `Requires Slayer ${target.level}`
                    : active
                      ? "Contract in progress"
                      : "Accept contract"}
                </button>
              </article>
            );
          })}
        </div>

        <div className="section-head section-head--spaced">
          <div>
            <p className="eyebrow">Rewards</p>
            <h3>Slayer rewards</h3>
          </div>
          <span className="muted-label">{formatNumber(state.player.slayerPoints)} points available</span>
        </div>

        <article className="slayer-reward">
          <GlyphIcon glyph="💍" tint="#c96a5a" size="lg" />
          <div className="slayer-reward-copy">
            <div>
              <strong>{reward.name}</strong>
              <span>{reward.description}</span>
            </div>
            <div className="slayer-reward-meta">
              <span>
                <Coins size={12} /> {reward.cost} Slayer points
              </span>
              <span>
                <ItemIcon itemId={reward.itemId} size="sm" />{" "}
                {ITEMS[reward.itemId].name}
              </span>
            </div>
          </div>
          <button
            className="btn btn--primary btn--sm"
            onClick={() => buySlayerReward(reward.id)}
            disabled={
              rewardOwned || state.player.slayerPoints < reward.cost
            }
          >
            {rewardOwned ? (
              <>
                <Trophy size={12} /> Owned
              </>
            ) : (
              <>
                <Sparkles size={12} /> Redeem
              </>
            )}
          </button>
        </article>

        <p className="muted-copy slayer-note">
          <MapPin size={12} /> Contracts work anywhere the target appears. Combat
          keeps running while you are offline, and kills still count.
        </p>
      </div>
    </main>
  );
}
