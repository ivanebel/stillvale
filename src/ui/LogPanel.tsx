import {
  ArrowUpRight,
  Coins,
  Info,
  Moon,
  ScrollText,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatClock } from "../engine/formulas";
import type { LogEntry } from "../engine/types";
import { useGameStore } from "../store/gameStore";

type LogFilter = "all" | "loot" | "levels";

const FILTERS: [LogFilter, string][] = [
  ["all", "All"],
  ["loot", "Loot"],
  ["levels", "Levels"],
];

function matchesFilter(entry: LogEntry, filter: LogFilter): boolean {
  if (filter === "all") return true;
  if (filter === "levels") return entry.kind === "level";
  return entry.kind === "loot" || entry.kind === "sell" || entry.kind === "upgrade";
}

function LogIcon({ kind }: { kind: LogEntry["kind"] }) {
  if (kind === "level") return <TrendingUp size={13} />;
  if (kind === "loot") return <Sparkles size={13} />;
  if (kind === "sell") return <Coins size={13} />;
  if (kind === "upgrade") return <ArrowUpRight size={13} />;
  if (kind === "offline") return <Moon size={13} />;
  return <Info size={13} />;
}

export function LogPanel() {
  const log = useGameStore((store) => store.state.player.log);
  const [filter, setFilter] = useState<LogFilter>("all");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const filtered = log.filter((entry) => matchesFilter(entry, filter));

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
  }, [log.length, filter]);

  return (
    <section className="log-panel panel">
      <div className="log-head">
        <div className="log-title">
          <ScrollText size={15} />
          <h2>Journal</h2>
        </div>
        <div className="tabs tabs--small" role="tablist" aria-label="Log filters">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              className={`tab${filter === key ? " is-active" : ""}`}
              onClick={() => setFilter(key)}
              role="tab"
              aria-selected={filter === key}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="log-count">{filtered.length} entries</span>
      </div>
      <div className="log-list" ref={scrollRef} role="log" aria-live="polite">
        {filtered.length === 0 ? (
          <p className="log-empty">Nothing here yet. Start an action and the valley will start talking.</p>
        ) : (
          filtered.map((entry) => (
            <div key={entry.id} className={`log-row log-row--${entry.kind}`}>
              <span className="log-time">{formatClock(entry.at)}</span>
              <span className="log-icon">
                <LogIcon kind={entry.kind} />
              </span>
              <span className="log-message">{entry.message}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
