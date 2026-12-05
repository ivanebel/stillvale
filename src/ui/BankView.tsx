import { Coins, Package, Search } from "lucide-react";
import { useMemo, useState } from "react";
import {
  ITEM_CATEGORY_LABELS,
  ITEMS,
  ITEM_USES,
  SKILLS,
  type ItemCategory,
} from "../engine/content";
import {
  getBankCapacity,
  getBankSlotsUsed,
  getBankValue,
} from "../engine/engine";
import { formatNumber } from "../engine/formulas";
import type { ItemId } from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { ItemIcon } from "./components/ItemIcon";
import { ProgressBar } from "./components/ProgressBar";

type Filter = "all" | "resource" | "crafted" | "food" | "gear" | "misc";

const FILTERS: { id: Filter; label: string; categories?: ItemCategory[] }[] = [
  { id: "all", label: "All" },
  { id: "resource", label: "Resources", categories: ["log", "ore", "material", "seed"] },
  { id: "crafted", label: "Crafted", categories: ["bar", "plank"] },
  { id: "food", label: "Food", categories: ["food"] },
  { id: "gear", label: "Gear", categories: ["gear"] },
  { id: "misc", label: "Misc", categories: ["trinket"] },
];

export function BankView() {
  const state = useGameStore((store) => store.state);
  const sell = useGameStore((store) => store.sell);
  const sellAll = useGameStore((store) => store.sellAll);
  const setView = useGameStore((store) => store.setView);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const slots = getBankSlotsUsed(state);
  const capacity = getBankCapacity();
  const value = getBankValue(state);
  const types = Object.keys(state.player.bank).length;

  const rows = useMemo(() => {
    const activeFilter = FILTERS.find((entry) => entry.id === filter);
    const entries = (Object.entries(state.player.bank) as [ItemId, number][])
      .filter(([, quantity]) => quantity > 0)
      .map(([itemId, quantity]) => ({ item: ITEMS[itemId], quantity }))
      .filter((row) => Boolean(row.item));

    return entries
      .filter((row) =>
        activeFilter?.categories
          ? activeFilter.categories.includes(row.item.category)
          : true,
      )
      .filter((row) => {
        const search = query.trim().toLowerCase();
        return search.length === 0 || row.item.name.toLowerCase().includes(search);
      })
      .sort((a, b) => b.item.value * b.quantity - a.item.value * a.quantity);
  }, [state.player.bank, filter, query]);

  return (
    <main className="main-panel panel">
      <div className="bank-hero">
        <div className="skill-emblem skill-emblem--amber" aria-hidden="true">
          <Package size={30} strokeWidth={1.6} />
        </div>
        <div className="skill-hero-main">
          <p className="eyebrow">Storehouse</p>
          <div className="bank-title-row">
            <h2>Bank</h2>
            <span className="bank-value">
              <Coins size={14} />
              {formatNumber(value)} GP value
            </span>
          </div>
          <p className="skill-description">
            Everything you gather and craft ends up here. Sell surplus for gold, or hold it for
            tools and the next link in the production chain.
          </p>
          <div className="bank-capacity-row">
            <span>
              {slots} / {capacity} slots used
            </span>
            <span>
              {types} item{types === 1 ? " type" : " types"} discovered
            </span>
          </div>
          <ProgressBar value={slots} max={capacity} variant="gold" label="Bank slots used" />
        </div>
      </div>

      <div className="bank-toolbar">
        <div className="tabs" role="tablist" aria-label="Bank filters">
          {FILTERS.map((entry) => (
            <button
              key={entry.id}
              className={`tab${filter === entry.id ? " is-active" : ""}`}
              onClick={() => setFilter(entry.id)}
              role="tab"
              aria-selected={filter === entry.id}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <label className="search-box">
          <Search size={14} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the bank"
            aria-label="Search the bank"
          />
        </label>
      </div>

      <div className="skill-content">
        {rows.length === 0 ? (
          <div className="empty-bank">
            <div className="empty-bank-icon">
              <Package size={28} />
            </div>
            <h3>{query || filter !== "all" ? "Nothing matches that" : "The storehouse is empty"}</h3>
            <p>
              {query || filter !== "all"
                ? "Try a different search or filter."
                : "Gather a little, craft a little, and the bank will start to fill. Nothing here can be lost."}
            </p>
            {!query && filter === "all" ? (
              <button className="btn btn--primary" onClick={() => setView("woodcutting")}>
                Go to Woodcutting
              </button>
            ) : null}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table bank-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="num">Qty</th>
                  <th className="num">Unit</th>
                  <th className="num">Value</th>
                  <th className="col-control" aria-label="Sell actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map(({ item, quantity }) => {
                  const uses = ITEM_USES[item.id] ?? [];
                  const usesLabel = uses
                    .slice(0, 2)
                    .map((use) => `${SKILLS[use.skillId].name} · ${use.label}`)
                    .join(", ");
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="action-cell">
                          <ItemIcon itemId={item.id} size="md" />
                          <div className="action-copy">
                            <div className="action-name-row">
                              <strong>{item.name}</strong>
                              <span className="pill pill--muted">
                                {ITEM_CATEGORY_LABELS[item.category]}
                              </span>
                              {item.heal ? (
                                <span className="pill pill--live-soft">+{item.heal} HP</span>
                              ) : null}
                            </div>
                            <span className="action-desc">{item.description}</span>
                            {uses.length > 0 ? (
                              <span
                                className="action-drops"
                                title={uses
                                  .map(
                                    (use) =>
                                      `${SKILLS[use.skillId].name} · ${use.label}`,
                                  )
                                  .join("\n")}
                              >
                                Used in: {usesLabel}
                                {uses.length > 2 ? ` +${uses.length - 2} more` : ""}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="num">
                        <span className="qty-badge">{formatNumber(quantity)}</span>
                      </td>
                      <td className="num">{formatNumber(item.value)} GP</td>
                      <td className="num strong">{formatNumber(item.value * quantity)} GP</td>
                      <td className="col-control">
                        <div className="sell-actions">
                          <button
                            className="btn btn--ghost btn--sm"
                            onClick={() => sell(item.id, 1)}
                            title={`Sell one ${item.name}`}
                          >
                            Sell 1
                          </button>
                          <button
                            className="btn btn--ghost btn--sm"
                            onClick={() => sellAll(item.id)}
                            title={`Sell all ${item.name}`}
                          >
                            Sell all
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="footnote">
          <Coins size={13} />
          <span>
            The bank is a workshop shelf, not a puzzle. Materials for upgrades are consumed when
            you craft the upgrade, and surplus is always safe to sell.
          </span>
        </div>
      </div>
    </main>
  );
}
