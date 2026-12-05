import { Lock, ScrollText, Sparkles } from "lucide-react";
import { useState } from "react";
import {
  ITEM_CATEGORY_LABELS,
  ITEMS,
  MONSTERS,
  type ItemCategory,
} from "../engine/content";
import { formatNumber } from "../engine/formulas";
import type { ItemId, MonsterId } from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { GlyphIcon, ItemIcon } from "./components/ItemIcon";
import { ProgressBar } from "./components/ProgressBar";

type Tab = "items" | "monsters";

const ITEM_ORDER: ItemCategory[] = [
  "log",
  "ore",
  "bar",
  "plank",
  "seed",
  "food",
  "material",
  "gear",
  "trinket",
];

export function JournalView() {
  const state = useGameStore((store) => store.state);
  const [tab, setTab] = useState<Tab>("items");
  const knownItems = state.player.collection.items;
  const knownMonsters = state.player.collection.monsters;
  const allItems = (Object.keys(ITEMS) as ItemId[]).sort((a, b) => {
    const category =
      ITEM_ORDER.indexOf(ITEMS[a].category) - ITEM_ORDER.indexOf(ITEMS[b].category);
    return category !== 0 ? category : ITEMS[a].name.localeCompare(ITEMS[b].name);
  });
  const allMonsters = Object.keys(MONSTERS) as MonsterId[];
  const itemPercent = (knownItems.length / allItems.length) * 100;
  const monsterPercent = (knownMonsters.length / allMonsters.length) * 100;

  return (
    <main className="main-panel panel">
      <div className="skill-hero">
        <div className="skill-emblem skill-emblem--amber" aria-hidden="true">
          <ScrollText size={30} strokeWidth={1.6} />
        </div>
        <div className="skill-hero-main">
          <p className="eyebrow">The valley remembers</p>
          <div className="skill-title-row">
            <div>
              <h2>Journal</h2>
            </div>
            <span className="pill pill--live-soft">
              <Sparkles size={11} />
              {knownItems.length + knownMonsters.length} discoveries
            </span>
          </div>
          <p className="skill-description">
            Every item you find and every creature you meet is recorded here. Unknown entries
            stay as silhouettes until the valley shows them to you.
          </p>
          <div className="journal-progress">
            <div>
              <span>
                Items {knownItems.length} / {allItems.length}
              </span>
              <ProgressBar value={itemPercent} max={100} variant="xp" label="Item collection" />
            </div>
            <div>
              <span>
                Monsters {knownMonsters.length} / {allMonsters.length}
              </span>
              <ProgressBar
                value={monsterPercent}
                max={100}
                variant="activity"
                label="Monster collection"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="skill-toolbar">
        <div className="tabs" role="tablist" aria-label="Journal sections">
          <button
            className={`tab${tab === "items" ? " is-active" : ""}`}
            onClick={() => setTab("items")}
            role="tab"
            aria-selected={tab === "items"}
          >
            Items
            <span className="tab-count">{allItems.length}</span>
          </button>
          <button
            className={`tab${tab === "monsters" ? " is-active" : ""}`}
            onClick={() => setTab("monsters")}
            role="tab"
            aria-selected={tab === "monsters"}
          >
            Monsters
            <span className="tab-count">{allMonsters.length}</span>
          </button>
        </div>
        <div className="toolbar-note">
          <ScrollText size={14} />
          <span>Collection log · no time limits</span>
        </div>
      </div>

      <div className="skill-content">
        {tab === "items" ? (
          <div className="journal-grid">
            {allItems.map((itemId) => {
              const item = ITEMS[itemId];
              const known = knownItems.includes(itemId);
              const quantity = state.player.bank[itemId] ?? 0;
              return (
                <article
                  key={itemId}
                  className={`journal-card${known ? " is-known" : " is-unknown"}`}
                >
                  {known ? (
                    <>
                      <div className="journal-card-head">
                        <ItemIcon itemId={itemId} size="md" />
                        <div>
                          <strong>{item.name}</strong>
                          <span>{ITEM_CATEGORY_LABELS[item.category]}</span>
                        </div>
                        {quantity > 0 ? (
                          <span className="pill pill--muted">×{formatNumber(quantity)}</span>
                        ) : null}
                      </div>
                      <p>{item.description}</p>
                      <div className="journal-card-foot">
                        <span>{formatNumber(item.value)} GP</span>
                        {item.heal ? <span>+{item.heal} HP</span> : null}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="journal-card-head">
                        <span className="journal-unknown-icon">
                          <Lock size={14} />
                        </span>
                        <div>
                          <strong>Undiscovered</strong>
                          <span>{ITEM_CATEGORY_LABELS[item.category]}</span>
                        </div>
                      </div>
                      <p>A silhouette in the journal. Find it and the page will fill in.</p>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="journal-grid journal-grid--monsters">
            {allMonsters.map((monsterId) => {
              const monster = MONSTERS[monsterId];
              const known = knownMonsters.includes(monsterId);
              return (
                <article
                  key={monsterId}
                  className={`journal-card${known ? " is-known" : " is-unknown"}`}
                >
                  {known ? (
                    <>
                      <div className="journal-card-head">
                        <GlyphIcon glyph={monster.icon} tint={monster.tint} size="md" />
                        <div>
                          <strong>{monster.name}</strong>
                          <span>Level {monster.level}</span>
                        </div>
                        <span className="pill pill--muted">{monster.maxHp} HP</span>
                      </div>
                      <p>{monster.description}</p>
                      <div className="journal-monster-facts">
                        <span>{monster.maxHit} max hit</span>
                        <span>{monster.evasion} evasion</span>
                        <span>{monster.gpMin}–{monster.gpMax} GP</span>
                      </div>
                      <div className="monster-drop-list">
                        {monster.drops.map((drop) => (
                          <span key={drop.itemId} className="monster-drop">
                            <ItemIcon itemId={drop.itemId} size="sm" />
                            {ITEMS[drop.itemId].name}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="journal-card-head">
                        <span className="journal-unknown-icon">
                          <Lock size={14} />
                        </span>
                        <div>
                          <strong>Undiscovered</strong>
                          <span>Something with teeth</span>
                        </div>
                      </div>
                      <p>Meet it in battle and the journal will remember it.</p>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <div className="footnote">
          <ScrollText size={13} />
          <span>
            Items are recorded when they first enter your bank. Monsters are recorded when you
            start or win a fight against them.
          </span>
        </div>
      </div>
    </main>
  );
}
