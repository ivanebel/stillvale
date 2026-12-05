import { Coins, Egg, Lock, Package, Wheat } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { ANIMAL_LIST, ANIMALS, ITEMS, SKILLS } from "../engine/content";
import { getSkillLevel, getSkillXp } from "../engine/engine";
import {
  formatLongDuration,
  formatNumber,
  formatPercent,
  getLevelProgress,
} from "../engine/formulas";
import type { AnimalId, Pen } from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { GlyphIcon, ItemIcon } from "./components/ItemIcon";
import { ProgressBar } from "./components/ProgressBar";

export function RanchingView() {
  const state = useGameStore((store) => store.state);
  const buyFeed = useGameStore((store) => store.buyFeed);
  const [tab, setTab] = useState<"pens" | "animals">("pens");
  const skill = SKILLS.ranching;
  const xp = getSkillXp(state, "ranching");
  const level = getSkillLevel(state, "ranching");
  const progress = getLevelProgress(xp);
  const activePens = state.player.pens.filter((pen) => pen.animalId);
  const animals = activePens.length;
  const wheat = state.player.bank.wheat ?? 0;
  const paused = activePens.some((pen) => {
    if (!pen.animalId) return false;
    const animal = ANIMALS[pen.animalId];
    return (state.player.bank[animal.feedItem] ?? 0) < animal.feedPerCycle;
  });
  const activityLabel =
    animals === 0 ? "No animals yet" : paused ? "production paused" : "producing";

  return (
    <main className="main-panel panel">
      <div className="skill-hero">
        <div className="skill-emblem" style={{ "--tint": skill.tint } as CSSProperties}>
          <Egg size={30} strokeWidth={1.6} />
        </div>
        <div className="skill-hero-main">
          <div className="skill-title-row">
            <div>
              <p className="eyebrow">Passive skill</p>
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
            label="Ranching level progress"
          />
        </div>
      </div>

      <div className="skill-toolbar">
        <div className="tabs" role="tablist" aria-label="Ranching sections">
          <button
            className={`tab${tab === "pens" ? " is-active" : ""}`}
            onClick={() => setTab("pens")}
            role="tab"
            aria-selected={tab === "pens"}
          >
            Pens
            <span className="tab-count">{state.player.pens.length}</span>
          </button>
          <button
            className={`tab${tab === "animals" ? " is-active" : ""}`}
            onClick={() => setTab("animals")}
            role="tab"
            aria-selected={tab === "animals"}
          >
            Animals
          </button>
        </div>
        <div className="toolbar-note">
          <Wheat size={14} />
          <span>
            Feed: {formatNumber(wheat)} wheat · {activityLabel}
          </span>
        </div>
      </div>

      <div className="skill-content">
        <div className="meta-grid">
          <div className="meta-box">
            <span className="meta-label">Pens</span>
            <strong>{state.player.pens.length}</strong>
            <span className="meta-sub">Two quiet corners of the yard</span>
          </div>
          <div className="meta-box">
            <span className="meta-label">Animals</span>
            <strong>{animals}</strong>
            <span className="meta-sub">
              {animals === 0 ? "No animals yet" : paused ? "Needs feed" : "Working steadily"}
            </span>
          </div>
          <div className="meta-box">
            <span className="meta-label">Wheat feed</span>
            <strong>{formatNumber(wheat)}</strong>
            <span className="meta-sub">Farming grows it; animals eat it</span>
          </div>
          <div className="meta-box">
            <span className="meta-label">Passive</span>
            <strong>Auto-collect</strong>
            <span className="meta-sub">Products go straight to the bank</span>
          </div>
        </div>

        {tab === "pens" ? (
          <>
            <div className="section-head">
              <div>
                <p className="eyebrow">The yard</p>
                <h3>Pens</h3>
              </div>
              <button className="btn btn--ghost btn--sm" onClick={() => buyFeed(10)}>
                <Coins size={12} />
                Buy 10 feed · 60 GP
              </button>
            </div>

            <div className="pen-grid">
              {state.player.pens.map((pen, index) => (
                <PenCard key={index} index={index} pen={pen} level={level} />
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="section-head">
              <div>
                <p className="eyebrow">The yard</p>
                <h3>Animals</h3>
              </div>
              <span className="muted-label">Buy an animal, then place it in an empty pen</span>
            </div>
            <div className="animal-grid">
              {ANIMAL_LIST.map((animal) => (
                <AnimalCard key={animal.id} animalId={animal.id} level={level} />
              ))}
            </div>
          </>
        )}

        <div className="footnote">
          <Package size={13} />
          <span>
            Animals consume feed on each production cycle and add their products directly to the
            bank. If feed runs out, they wait at the trough — they are never lost.
          </span>
        </div>
      </div>
    </main>
  );
}

function PenCard({ index, pen, level }: { index: number; pen: Pen; level: number }) {
  const buyAnimal = useGameStore((store) => store.buyAnimal);
  const state = useGameStore((store) => store.state);
  const [choice, setChoice] = useState<AnimalId | "">("");

  if (!pen.animalId) {
    const options = ANIMAL_LIST.filter((animal) => animal.level <= level);
    const selected = choice || options[0]?.id || "";
    const animal = selected ? ANIMALS[selected as AnimalId] : null;
    const canAfford = animal ? state.player.gp >= animal.costGp : false;

    return (
      <article className="pen-card is-empty">
        <div className="pen-card-head">
          <span className="plot-number">Pen {index + 1}</span>
          <span className="pill pill--muted">Empty</span>
        </div>
        <div className="plot-empty-icon">
          <Egg size={22} />
        </div>
        {options.length > 0 ? (
          <>
            <select
              className="plot-select"
              value={selected}
              onChange={(event) => setChoice(event.target.value as AnimalId)}
              aria-label={`Animal for pen ${index + 1}`}
            >
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name} · {formatNumber(option.costGp)} GP
                </option>
              ))}
            </select>
            {animal ? (
              <p className="muted-copy">
                {animal.productQty} × {ITEMS[animal.productItem].name} every{" "}
                {formatLongDuration(animal.cycleMs)} · {animal.feedPerCycle} wheat per cycle
              </p>
            ) : null}
            <button
              className="btn btn--primary btn--block"
              onClick={() => selected && buyAnimal(index, selected as AnimalId)}
              disabled={!canAfford}
            >
              <Coins size={12} />
              {animal ? `Buy for ${formatNumber(animal.costGp)} GP` : "Buy animal"}
            </button>
            {!canAfford ? (
              <p className="muted-copy">Not enough gold yet.</p>
            ) : null}
          </>
        ) : (
          <p className="muted-copy">Reach Ranching level 1 to buy a chicken.</p>
        )}
      </article>
    );
  }

  const animal = ANIMALS[pen.animalId];
  const feed = state.player.bank[animal.feedItem] ?? 0;
  const canProduce = feed >= animal.feedPerCycle;
  const percent = Math.min(100, (pen.progressMs / animal.cycleMs) * 100);
  const remaining = Math.max(0, animal.cycleMs - pen.progressMs);

  return (
    <article className={`pen-card${canProduce ? " is-growing" : " is-paused"}`}>
      <div className="pen-card-head">
        <span className="plot-number">Pen {index + 1}</span>
        <span className={`pill${canProduce ? " pill--live" : " pill--locked"}`}>
          {canProduce ? "Producing" : "Needs feed"}
        </span>
      </div>
      <div className="plot-crop-head">
        <GlyphIcon glyph={animal.icon} tint={animal.tint} size="md" />
        <div>
          <strong>{animal.name}</strong>
          <span>
            {animal.productQty} × {ITEMS[animal.productItem].name} ·{" "}
            {formatLongDuration(animal.cycleMs)}
          </span>
        </div>
      </div>
      <ProgressBar
        value={percent}
        max={100}
        variant={canProduce ? "xp" : "subtle"}
        label={`${animal.name} production`}
      />
      <div className="plot-foot">
        <span>{canProduce ? `${formatLongDuration(remaining)} to next product` : "Waiting for feed"}</span>
        <span>{formatPercent(percent, 0)}</span>
      </div>
      <div className="pen-feed">
        <span>
          <ItemIcon itemId={animal.feedItem} size="sm" />
          {animal.feedPerCycle} wheat / cycle · {formatNumber(feed)} in bank
        </span>
      </div>
      <p className="muted-copy">
        Products collect automatically. Feed is taken from the bank each cycle.
      </p>
    </article>
  );
}

function AnimalCard({ animalId, level }: { animalId: AnimalId; level: number }) {
  const animal = ANIMALS[animalId];
  const locked = level < animal.level;
  return (
    <article className={`animal-card${locked ? " is-locked" : ""}`}>
      <div className="seed-card-head">
        <GlyphIcon glyph={animal.icon} tint={animal.tint} size="md" />
        <div>
          <strong>{animal.name}</strong>
          <span>Ranching level {animal.level}</span>
        </div>
        <span className={`pill${locked ? " pill--locked" : " pill--live-soft"}`}>
          {locked ? (
            <>
              <Lock size={10} /> Locked
            </>
          ) : (
            <>Ready</>
          )}
        </span>
      </div>
      <p>{animal.description}</p>
      <div className="seed-card-facts">
        <span>
          <ItemIcon itemId={animal.productItem} size="sm" />
          {animal.productQty} per {formatLongDuration(animal.cycleMs)}
        </span>
        <span>
          <ItemIcon itemId={animal.feedItem} size="sm" />
          {animal.feedPerCycle} feed / cycle
        </span>
        <span>
          <Coins size={12} />
          {formatNumber(animal.costGp)} GP
        </span>
      </div>
    </article>
  );
}
