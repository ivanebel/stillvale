import { Check, Lock, Package, Sprout, Wheat } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { CROP_LIST, CROPS, SKILLS } from "../engine/content";
import {
  getReadyCropCount,
  getSkillLevel,
  getSkillXp,
} from "../engine/engine";
import {
  formatLongDuration,
  formatNumber,
  formatPercent,
  getLevelProgress,
} from "../engine/formulas";
import type { CropId, FarmPlot } from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { GlyphIcon, ItemIcon } from "./components/ItemIcon";
import { ProgressBar } from "./components/ProgressBar";

export function FarmingView() {
  const state = useGameStore((store) => store.state);
  const harvestAll = useGameStore((store) => store.harvestAll);
  const buySeed = useGameStore((store) => store.buySeed);
  const [tab, setTab] = useState<"plots" | "seeds">("plots");
  const skill = SKILLS.farming;
  const xp = getSkillXp(state, "farming");
  const level = getSkillLevel(state, "farming");
  const progress = getLevelProgress(xp);
  const now = Date.now();
  const ready = getReadyCropCount(state, now);
  const seedCount = CROP_LIST.reduce(
    (total, crop) => total + (state.player.bank[crop.seedItem] ?? 0),
    0,
  );

  return (
    <main className="main-panel panel">
      <div className="skill-hero">
        <div className="skill-emblem" style={{ "--tint": skill.tint } as CSSProperties}>
          <Sprout size={30} strokeWidth={1.6} />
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
            label="Farming level progress"
          />
        </div>
      </div>

      <div className="skill-toolbar">
        <div className="tabs" role="tablist" aria-label="Farming sections">
          <button
            className={`tab${tab === "plots" ? " is-active" : ""}`}
            onClick={() => setTab("plots")}
            role="tab"
            aria-selected={tab === "plots"}
          >
            Plots
            <span className="tab-count">{state.player.farms.length}</span>
          </button>
          <button
            className={`tab${tab === "seeds" ? " is-active" : ""}`}
            onClick={() => setTab("seeds")}
            role="tab"
            aria-selected={tab === "seeds"}
          >
            Seed satchel
          </button>
        </div>
        <div className="toolbar-note">
          <Wheat size={14} />
          <span>Passive · grows while you are away</span>
        </div>
      </div>

      <div className="skill-content">
        <div className="meta-grid">
          <div className="meta-box">
            <span className="meta-label">Plots</span>
            <strong>{state.player.farms.length}</strong>
            <span className="meta-sub">Three little rectangles of possibility</span>
          </div>
          <div className="meta-box">
            <span className="meta-label">Ready to harvest</span>
            <strong>{ready}</strong>
            <span className="meta-sub">{ready > 0 ? "The valley is waiting" : "Nothing ready yet"}</span>
          </div>
          <div className="meta-box">
            <span className="meta-label">Seeds in bank</span>
            <strong>{formatNumber(seedCount)}</strong>
            <span className="meta-sub">Buy more below when you run low</span>
          </div>
          <div className="meta-box">
            <span className="meta-label">Passive</span>
            <strong>No focus slot</strong>
            <span className="meta-sub">Farming never blocks active skills</span>
          </div>
        </div>

        {tab === "plots" ? (
          <>
            <div className="section-head">
              <div>
                <p className="eyebrow">The field</p>
                <h3>Plots</h3>
              </div>
              <button
                className="btn btn--primary btn--sm"
                onClick={harvestAll}
                disabled={ready === 0}
              >
                <Check size={12} />
                Harvest all
              </button>
            </div>

            <div className="farm-grid">
              {state.player.farms.map((plot, index) => (
                <PlotCard key={index} index={index} plot={plot} now={now} level={level} />
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="section-head">
              <div>
                <p className="eyebrow">Seed satchel</p>
                <h3>Buy seeds</h3>
              </div>
              <span className="muted-label">Seeds are consumed when planted</span>
            </div>

            <div className="seed-grid">
              {CROP_LIST.map((crop) => {
                const locked = level < crop.level;
                const stock = state.player.bank[crop.seedItem] ?? 0;
                return (
                  <article key={crop.id} className={`seed-card${locked ? " is-locked" : ""}`}>
                    <div className="seed-card-head">
                      <GlyphIcon glyph={crop.icon} tint={crop.tint} size="md" />
                      <div>
                        <strong>{crop.name}</strong>
                        <span>
                          {formatLongDuration(crop.growthMs)} · yields {crop.yieldQty}
                        </span>
                      </div>
                      <span className={`pill${locked ? " pill--locked" : " pill--live-soft"}`}>
                        {locked ? (
                          <>
                            <Lock size={10} /> Lv {crop.level}
                          </>
                        ) : (
                          <>Stock {stock}</>
                        )}
                      </span>
                    </div>
                    <p>{crop.description}</p>
                    <div className="seed-card-facts">
                      <span>
                        <ItemIcon itemId={crop.seedItem} size="sm" />
                        {formatNumber(crop.seedCost)} GP / seed
                      </span>
                      <span>
                        <ItemIcon itemId={crop.produceItem} size="sm" />
                        {crop.yieldQty} + {crop.seedReturn} seed
                      </span>
                    </div>
                    <div className="seed-actions">
                      <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => buySeed(crop.id, 1)}
                        disabled={locked || state.player.gp < crop.seedCost}
                      >
                        Buy 1
                      </button>
                      <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => buySeed(crop.id, 5)}
                        disabled={locked || state.player.gp < crop.seedCost * 5}
                      >
                        Buy 5
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        <div className="footnote">
          <Package size={13} />
          <span>
            Planted crops grow on real time, even offline. Harvesting returns the produce plus a
            seed so a plot can keep going.
          </span>
        </div>
      </div>
    </main>
  );
}

function PlotCard({
  index,
  plot,
  now,
  level,
}: {
  index: number;
  plot: FarmPlot;
  now: number;
  level: number;
}) {
  const plant = useGameStore((store) => store.plant);
  const harvest = useGameStore((store) => store.harvest);
  const state = useGameStore((store) => store.state);
  const [choice, setChoice] = useState<CropId | "">("");

  const options = CROP_LIST.filter(
    (crop) => crop.level <= level && (state.player.bank[crop.seedItem] ?? 0) > 0,
  );

  if (!plot.cropId) {
    const selected = choice || options[0]?.id || "";
    return (
      <article className="plot-card is-empty">
        <div className="plot-card-head">
          <span className="plot-number">Plot {index + 1}</span>
          <span className="pill pill--muted">Empty</span>
        </div>
        <div className="plot-empty-icon">
          <Sprout size={22} />
        </div>
        {options.length > 0 ? (
          <>
            <select
              className="plot-select"
              value={selected}
              onChange={(event) => setChoice(event.target.value as CropId)}
              aria-label={`Seed for plot ${index + 1}`}
            >
              {options.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {crop.name} seed ({(state.player.bank[crop.seedItem] ?? 0) as number})
                </option>
              ))}
            </select>
            <button
              className="btn btn--primary btn--block"
              onClick={() => selected && plant(index, selected as CropId)}
            >
              Plant
            </button>
          </>
        ) : (
          <p className="muted-copy">No seeds in the satchel. Buy some below.</p>
        )}
      </article>
    );
  }

  const crop = CROPS[plot.cropId];
  const total = Math.max(1, plot.readyAt - plot.plantedAt);
  const elapsed = Math.max(0, now - plot.plantedAt);
  const percent = Math.min(100, (elapsed / total) * 100);
  const ready = plot.readyAt <= now;

  return (
    <article className={`plot-card${ready ? " is-ready" : " is-growing"}`}>
      <div className="plot-card-head">
        <span className="plot-number">Plot {index + 1}</span>
        <span className={`pill${ready ? " pill--live" : " pill--muted"}`}>
          {ready ? "Ready" : "Growing"}
        </span>
      </div>
      <div className="plot-crop-head">
        <GlyphIcon glyph={crop.icon} tint={crop.tint} size="md" />
        <div>
          <strong>{crop.name}</strong>
          <span>{ready ? `${crop.yieldQty} + ${crop.seedReturn} seed` : "In the ground"}</span>
        </div>
      </div>
      <ProgressBar value={percent} max={100} variant="xp" label={`${crop.name} growth`} />
      <div className="plot-foot">
        <span>{ready ? "Ready to harvest" : `${formatLongDuration(plot.readyAt - now)} left`}</span>
        <span>{formatPercent(percent, 0)}</span>
      </div>
      <button
        className="btn btn--primary btn--block"
        onClick={() => harvest(index)}
        disabled={!ready}
      >
        <Check size={12} />
        Harvest
      </button>
    </article>
  );
}
