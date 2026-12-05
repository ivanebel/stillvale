import {
  Check,
  Church,
  Coins,
  HeartPulse,
  Lock,
  MapPin,
  Package,
  Play,
  Shield,
  Skull,
  Square,
  Sword,
  Swords,
  Zap,
} from "lucide-react";
import { useState, type CSSProperties } from "react";
import {
  AREAS,
  AREA_LIST,
  COMBAT_SKILL_IDS,
  EQUIPMENT_STATS,
  ITEMS,
  MONSTERS,
  PRAYERS,
  SKILLS,
  type EquipmentStats,
} from "../engine/content";
import {
  getCombatFoodOptions,
  getCombatMonster,
  getEquipmentBonuses,
  getPlayerCombatStats,
  getPrayerMaxPoints,
  getSkillLevel,
  getSkillXp,
} from "../engine/engine";
import {
  formatActionTime,
  formatNumber,
  formatPercent,
  getLevelProgress,
} from "../engine/formulas";
import type {
  AreaId,
  CombatState,
  CombatStyle,
  DungeonId,
  EquipmentSlot,
  ItemId,
  MonsterId,
  PrayerId,
} from "../engine/types";
import { useGameStore } from "../store/gameStore";
import { GlyphIcon, ItemIcon } from "./components/ItemIcon";
import { ProgressBar } from "./components/ProgressBar";
import { SKILL_ICONS } from "./skillIcons";

type Tab = "fight" | "equipment" | "prayer" | "skills";

const STYLE_LABELS: Record<CombatStyle, string> = {
  accurate: "Accurate · Attack XP",
  aggressive: "Aggressive · Strength XP",
  defensive: "Defensive · Defence XP",
  ranged: "Ranged · Ranged XP",
  magic: "Magic · Magic XP",
};

const EQUIP_SLOTS: { slot: EquipmentSlot; label: string }[] = [
  { slot: "weapon", label: "Weapon" },
  { slot: "body", label: "Body" },
  { slot: "ring", label: "Ring" },
];

export function CombatView() {
  const state = useGameStore((store) => store.state);
  const startCombat = useGameStore((store) => store.startCombat);
  const stopCombat = useGameStore((store) => store.stopCombat);
  const updateCombatSettings = useGameStore((store) => store.updateCombatSettings);
  const setPrayer = useGameStore((store) => store.setPrayer);
  const equip = useGameStore((store) => store.equip);
  const unequip = useGameStore((store) => store.unequip);
  const [tab, setTab] = useState<Tab>("fight");
  const [style, setStyle] = useState<CombatStyle>("accurate");
  const [autoEatPercent, setAutoEatPercent] = useState(50);
  const [foodChoice, setFoodChoice] = useState<ItemId | "">("");

  const combat = state.player.combat;
  const prayer = state.player.prayer;
  const slayerTask = state.player.slayerTask;
  const stats = getPlayerCombatStats(state, combat?.style ?? style);
  const foodOptions = getCombatFoodOptions(state);
  const headerTitle = combat ? AREAS[combat.areaId].name : "The Old Meadow";
  const selectedFood =
    foodChoice && foodOptions.includes(foodChoice) ? foodChoice : foodOptions[0] ?? "";
  const slotBusy = Boolean(state.player.activities[0]) || Boolean(combat);
  const weaponId = state.player.equipment.weapon;
  const weaponStats = weaponId ? EQUIPMENT_STATS[weaponId] : null;
  const styleAmmo =
    style === "ranged" ? "arrow" : style === "magic" ? "arcane_rune" : null;
  const ammoCount = styleAmmo ? state.player.bank[styleAmmo] ?? 0 : null;
  const styleReady =
    style === "ranged"
      ? weaponStats?.requiresAmmo === "arrow" && (ammoCount ?? 0) > 0
      : style === "magic"
        ? weaponStats?.requiresAmmo === "arcane_rune" && (ammoCount ?? 0) > 0
        : true;
  const styleHint =
    style === "ranged"
      ? weaponStats?.requiresAmmo !== "arrow"
        ? "Equip a bow in the Equipment tab."
        : (ammoCount ?? 0) < 1
          ? "No arrows in the bank. Fletch some in Crafting."
          : `Bow ready · ${ammoCount} arrows`
      : style === "magic"
        ? weaponStats?.requiresAmmo !== "arcane_rune"
          ? "Equip a staff in the Equipment tab."
          : (ammoCount ?? 0) < 1
            ? "No runes in the bank. Enchant some in Alchemy."
            : `Staff ready · ${ammoCount} runes`
        : "Melee ready.";

  return (
    <main className="main-panel panel">
      <div className="skill-hero combat-hero">
        <div className="skill-emblem" style={{ "--tint": "#d08073" } as CSSProperties}>
          <Swords size={30} strokeWidth={1.6} />
        </div>
        <div className="skill-hero-main">
          <div className="skill-title-row">
            <div>
              <p className="eyebrow">Combat</p>
              <h2>{headerTitle}</h2>
            </div>
            <div className="combat-skill-chips">
              {COMBAT_SKILL_IDS.map((id) => {
                const Icon = SKILL_ICONS[id];
                return (
                  <span key={id} className="combat-skill-chip">
                    <Icon size={12} />
                    {SKILLS[id].name}
                    <strong>{getSkillLevel(state, id)}</strong>
                  </span>
                );
              })}
            </div>
          </div>
          <p className="skill-description">
            Rats in the grain, chickens in the yard, and something with too many teeth under the
            old fence. Fight carefully, eat when you need to, and come home with your gear.
          </p>
          <div className="combat-stat-strip">
            <span>
              <HeartPulse size={12} /> {stats.maxHp} HP
            </span>
            <span>
              <Sword size={12} /> {stats.maxHit} max hit
            </span>
            <span>
              <Shield size={12} /> {stats.evasion} evasion
            </span>
            <span>
              <Zap size={12} /> {formatActionTime(stats.attackIntervalMs)} attack
            </span>
            <span>
              <Package size={12} /> {formatPercent(stats.damageReduction * 100, 0)} DR
            </span>
          </div>
        </div>
      </div>

      <div className="skill-toolbar">
        <div className="tabs" role="tablist" aria-label="Combat sections">
          <button
            className={`tab${tab === "fight" ? " is-active" : ""}`}
            onClick={() => setTab("fight")}
            role="tab"
            aria-selected={tab === "fight"}
          >
            Fight
          </button>
          <button
            className={`tab${tab === "equipment" ? " is-active" : ""}`}
            onClick={() => setTab("equipment")}
            role="tab"
            aria-selected={tab === "equipment"}
          >
            Equipment
          </button>
          <button
            className={`tab${tab === "prayer" ? " is-active" : ""}`}
            onClick={() => setTab("prayer")}
            role="tab"
            aria-selected={tab === "prayer"}
          >
            Prayer
            {prayer.active !== "none" ? <span className="tab-dot" /> : null}
          </button>
          <button
            className={`tab${tab === "skills" ? " is-active" : ""}`}
            onClick={() => setTab("skills")}
            role="tab"
            aria-selected={tab === "skills"}
          >
            Skills
          </button>
        </div>
        <div className="toolbar-note">
          <Swords size={14} />
          <span>{combat ? "Combat in progress" : "Ready when you are"}</span>
        </div>
      </div>

      <div className="skill-content">
        {tab === "fight" ? (
          combat ? (
            <BattleCard
              combat={combat}
              stats={stats}
              foodOptions={foodOptions}
              onStop={stopCombat}
              onSettings={updateCombatSettings}
            />
          ) : (
            <>
              <div className="combat-setup">
                <div className="combat-setup-group">
                  <label htmlFor="combat-style">Style</label>
                  <select
                    id="combat-style"
                    value={style}
                    onChange={(event) => setStyle(event.target.value as CombatStyle)}
                  >
                    {Object.entries(STYLE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="combat-setup-group">
                  <label htmlFor="combat-food">Auto-eat food</label>
                  <select
                    id="combat-food"
                    value={selectedFood}
                    onChange={(event) => setFoodChoice(event.target.value as ItemId)}
                  >
                    <option value="">No food</option>
                    {foodOptions.map((itemId) => (
                      <option key={itemId} value={itemId}>
                        {ITEMS[itemId].name} (+{ITEMS[itemId].heal} HP)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="combat-setup-group">
                  <label htmlFor="combat-eat">Eat below</label>
                  <select
                    id="combat-eat"
                    value={autoEatPercent}
                    onChange={(event) => setAutoEatPercent(Number(event.target.value))}
                  >
                    <option value={25}>25% HP</option>
                    <option value={50}>50% HP</option>
                    <option value={75}>75% HP</option>
                  </select>
                </div>
                <div className="combat-setup-note">
                  {slotBusy ? (
                    <>
                      <Lock size={12} /> Focus slot 1 is busy. Stop that activity before fighting.
                    </>
                  ) : !styleReady ? (
                    <>
                      <Lock size={12} /> {styleHint}
                    </>
                  ) : (
                    <>
                      <Check size={12} /> {styleHint} Combat uses focus slot 1.
                    </>
                  )}
                </div>
              </div>

              {slayerTask ? (
                <div className="combat-task">
                  <Skull size={14} />
                  <div>
                    <strong>Slayer contract: {MONSTERS[slayerTask.monsterId].name}</strong>
                    <span>
                      {slayerTask.remaining} of {slayerTask.total} remaining ·{" "}
                      {formatNumber(slayerTask.rewardXp)} bonus XP
                    </span>
                  </div>
                  <ProgressBar
                    value={slayerTask.total - slayerTask.remaining}
                    max={slayerTask.total}
                    variant="gold"
                    label="Slayer contract progress"
                  />
                </div>
              ) : null}

              {AREA_LIST.map((area, index) => (
                <div key={area.id}>
                  <div
                    className={`section-head${index > 0 ? " section-head--spaced" : ""}`}
                  >
                    <div>
                      <p className="eyebrow">{area.name}</p>
                      <h3>{index === 0 ? "Choose a fight" : `Fight in ${area.name}`}</h3>
                    </div>
                    <span className="muted-label">{area.description}</span>
                  </div>

                  <div className="monster-grid">
                    {area.monsters.map((monsterId) => (
                      <MonsterCard
                        key={monsterId}
                        monsterId={monsterId}
                        disabled={slotBusy || !styleReady}
                        onFight={() =>
                          startCombat(
                            area.id,
                            monsterId,
                            style,
                            selectedFood || null,
                            autoEatPercent,
                          )
                        }
                      />
                    ))}
                  </div>
                </div>
              ))}

              <div className="section-head section-head--spaced">
                <div>
                  <p className="eyebrow">Dungeons</p>
                  <h3>Deeper paths</h3>
                </div>
                <span className="muted-label">Multi-wave encounters · clear for a trophy</span>
              </div>
              <div className="dungeon-list">
                {AREA_LIST.filter((area) => area.dungeon).map((area) => (
                  <DungeonCard
                    key={area.id}
                    areaId={area.id}
                    disabled={slotBusy || !styleReady}
                    onEnter={() =>
                      startCombat(
                        area.id,
                        area.dungeon?.waves[0].monsterId ?? area.monsters[0],
                        style,
                        selectedFood || null,
                        autoEatPercent,
                        area.id as DungeonId,
                      )
                    }
                  />
                ))}
              </div>
            </>
          )
        ) : null}

        {tab === "equipment" ? (
          <EquipmentTab
            state={state}
            style={combat?.style ?? style}
            onEquip={equip}
            onUnequip={unequip}
          />
        ) : null}

        {tab === "prayer" ? (
          <PrayerTab state={state} onSetPrayer={setPrayer} />
        ) : null}

        {tab === "skills" ? <CombatSkillsTab /> : null}
      </div>
    </main>
  );
}

function BattleCard({
  combat,
  stats,
  foodOptions,
  onStop,
  onSettings,
}: {
  combat: CombatState;
  stats: ReturnType<typeof getPlayerCombatStats>;
  foodOptions: ItemId[];
  onStop: () => void;
  onSettings: (style: CombatStyle, food: ItemId | null, eat: number) => void;
}) {
  const monster = getCombatMonster(combat);
  if (!monster) return null;
  const area = AREAS[combat.areaId];
  const liveState = useGameStore.getState().state;
  const weaponId = liveState.player.equipment.weapon;
  const ammoId =
    combat.style === "ranged" || combat.style === "magic"
      ? weaponId
        ? EQUIPMENT_STATS[weaponId]?.requiresAmmo ?? null
        : null
      : null;
  const ammoLeft = ammoId ? liveState.player.bank[ammoId] ?? 0 : null;
  const playerPercent = Math.max(0, (combat.playerHp / stats.maxHp) * 100);
  const monsterPercent = Math.max(0, (combat.monsterHp / monster.maxHp) * 100);
  const dungeon = combat.dungeonId ? area.dungeon : null;
  const wave = dungeon ? dungeon.waves[combat.waveIndex] : null;

  return (
    <div className="battle-layout">
      <div className="battle-card">
        <div className="battle-card-head">
          <div className="battle-monster">
            <GlyphIcon glyph={monster.icon} tint={monster.tint} size="lg" />
            <div>
              <p className="eyebrow">
                {dungeon ? `${area.name} · wave ${combat.waveIndex + 1}` : area.name}
              </p>
              <h3>{monster.name}</h3>
              <span>
                Level {monster.level} · {monster.maxHit} max hit · {monster.evasion} evasion
              </span>
            </div>
          </div>
          <button className="btn btn--danger btn--sm" onClick={onStop}>
            <Square size={12} fill="currentColor" />
            Retreat
          </button>
        </div>

        <div className="battle-bars">
          <div>
            <div className="battle-bar-head">
              <span>You</span>
              <strong>
                {Math.ceil(combat.playerHp)} / {stats.maxHp}
              </strong>
            </div>
            <ProgressBar value={playerPercent} max={100} variant="xp" label="Your hitpoints" />
          </div>
          <div>
            <div className="battle-bar-head">
              <span>{monster.name}</span>
              <strong>
                {Math.max(0, Math.ceil(combat.monsterHp))} / {monster.maxHp}
              </strong>
            </div>
            <ProgressBar
              value={monsterPercent}
              max={100}
              variant="activity"
              label={`${monster.name} hitpoints`}
            />
          </div>
        </div>

        <div className="battle-stats">
          <div>
            <span>Kills</span>
            <strong>{formatNumber(combat.sessionKills)}</strong>
          </div>
          <div>
            <span>Damage</span>
            <strong>{formatNumber(combat.sessionDamage)}</strong>
          </div>
          <div>
            <span>Session XP</span>
            <strong>{formatNumber(combat.sessionXp)}</strong>
          </div>
          <div>
            <span>Food left</span>
            <strong>
              {combat.foodItem ? formatNumber(useGameStore.getState().state.player.bank[combat.foodItem] ?? 0) : "—"}
            </strong>
          </div>
        </div>

        {dungeon && wave ? (
          <div className="dungeon-progress">
            <span>
              Wave {combat.waveIndex + 1} / {dungeon.waves.length} · {combat.waveKills} /{" "}
              {wave.count} defeated
            </span>
            <ProgressBar
              value={combat.waveKills}
              max={wave.count}
              variant="gold"
              label="Dungeon wave progress"
            />
          </div>
        ) : null}

        {ammoId ? (
          <div className="battle-ammo">
            <ItemIcon itemId={ammoId} size="sm" />
            <span>
              {ITEMS[ammoId].name}: {formatNumber(ammoLeft ?? 0)}
            </span>
          </div>
        ) : null}

        {liveState.player.prayer.active !== "none" ? (
          <div className="battle-ammo">
            <Church size={12} />
            <span>
              {PRAYERS.find((entry) => entry.id === liveState.player.prayer.active)?.name ??
                "Prayer"}{" "}
              · {formatNumber(liveState.player.prayer.points)} points
            </span>
          </div>
        ) : null}

        <div className="battle-settings">
          <label>
            Style
            <select
              value={combat.style}
              onChange={(event) =>
                onSettings(
                  event.target.value as CombatStyle,
                  combat.foodItem,
                  combat.autoEatPercent,
                )
              }
            >
              {Object.entries(STYLE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Food
            <select
              value={combat.foodItem ?? ""}
              onChange={(event) =>
                onSettings(
                  combat.style,
                  (event.target.value || null) as ItemId | null,
                  combat.autoEatPercent,
                )
              }
            >
              <option value="">No food</option>
              {foodOptions.map((itemId) => (
                <option key={itemId} value={itemId}>
                  {ITEMS[itemId].name} (+{ITEMS[itemId].heal} HP)
                </option>
              ))}
            </select>
          </label>
          <label>
            Eat below
            <select
              value={combat.autoEatPercent}
              onChange={(event) =>
                onSettings(
                  combat.style,
                  combat.foodItem,
                  Number(event.target.value),
                )
              }
            >
              <option value={25}>25% HP</option>
              <option value={50}>50% HP</option>
              <option value={75}>75% HP</option>
            </select>
          </label>
        </div>

        <p className="muted-copy">
          Auto-eat happens after a hit when your health drops below the threshold. If you run out
          of food, retreat before you run out of health.
        </p>
      </div>

      <div className="battle-side">
        <div className="subpanel">
          <div className="subpanel-head">
            <h3>Drops</h3>
            <Package size={14} />
          </div>
          <div className="monster-drop-list">
            {monster.drops.length > 0 ? (
              monster.drops.map((drop) => (
                <span key={drop.itemId} className="monster-drop">
                  <ItemIcon itemId={drop.itemId} size="sm" />
                  {ITEMS[drop.itemId].name}
                  <small>{formatPercent(drop.chance * 100, 0)}</small>
                </span>
              ))
            ) : (
              <p className="muted-copy">No special drops.</p>
            )}
          </div>
          <div className="monster-gp">
            <Coins size={12} /> {monster.gpMin}–{monster.gpMax} GP per kill
          </div>
        </div>

        <div className="subpanel">
          <div className="subpanel-head">
            <h3>Combat log</h3>
            <Swords size={14} />
          </div>
          <p className="muted-copy">
            Attacks, food, loot, and deaths are written to the Journal below.
          </p>
        </div>
      </div>
    </div>
  );
}

function MonsterCard({
  monsterId,
  disabled,
  onFight,
}: {
  monsterId: MonsterId;
  disabled: boolean;
  onFight: () => void;
}) {
  const monster = MONSTERS[monsterId];
  return (
    <article className="monster-card">
      <div className="monster-card-head">
        <GlyphIcon glyph={monster.icon} tint={monster.tint} size="md" />
        <div>
          <strong>{monster.name}</strong>
          <span>Level {monster.level}</span>
        </div>
        <span className="pill pill--muted">{monster.maxHp} HP</span>
      </div>
      <p>{monster.description}</p>
      <div className="monster-facts">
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
      <button className="btn btn--primary btn--block" onClick={onFight} disabled={disabled}>
        <Play size={12} fill="currentColor" />
        Fight
      </button>
    </article>
  );
}

function DungeonCard({
  areaId,
  disabled,
  onEnter,
}: {
  areaId: AreaId;
  disabled: boolean;
  onEnter: () => void;
}) {
  const area = AREAS[areaId];
  const dungeon = area.dungeon;
  if (!dungeon) return null;
  return (
    <article className="dungeon-card">
      <div className="dungeon-card-head">
        <div className="skill-emblem skill-emblem--amber">
          <MapPin size={24} />
        </div>
        <div>
          <p className="eyebrow">Dungeon</p>
          <h3>{area.name}</h3>
          <p>{area.description}</p>
        </div>
        <span className="pill pill--locked">{dungeon.waves.length} waves</span>
      </div>
      <div className="dungeon-waves">
        {dungeon.waves.map((wave, index) => (
          <div key={`${wave.monsterId}-${index}`} className="dungeon-wave">
            <span>Wave {index + 1}</span>
            <GlyphIcon
              glyph={MONSTERS[wave.monsterId].icon}
              tint={MONSTERS[wave.monsterId].tint}
              size="sm"
            />
            <strong>{MONSTERS[wave.monsterId].name}</strong>
            <small>×{wave.count}</small>
          </div>
        ))}
      </div>
      <div className="dungeon-reward">
        <Coins size={13} /> Completion: {formatNumber(dungeon.completionGp)} GP
        {dungeon.completionItem ? (
          <>
            {" "}
            + <ItemIcon itemId={dungeon.completionItem} size="sm" />{" "}
            {ITEMS[dungeon.completionItem].name}
          </>
        ) : null}
      </div>
      <button className="btn btn--primary" onClick={onEnter} disabled={disabled}>
        <Swords size={13} />
        Enter {area.name}
      </button>
    </article>
  );
}

function PrayerTab({
  state,
  onSetPrayer,
}: {
  state: ReturnType<typeof useGameStore.getState>["state"];
  onSetPrayer: (prayerId: PrayerId) => void;
}) {
  const prayer = state.player.prayer;
  const max = getPrayerMaxPoints(state);
  const active = PRAYERS.find((entry) => entry.id === prayer.active);

  return (
    <div className="prayer-layout">
      <div className="meta-grid">
        <div className="meta-box">
          <span className="meta-label">Prayer points</span>
          <strong>
            {formatNumber(prayer.points)} <small>/ {formatNumber(max)}</small>
          </strong>
          <span className="meta-sub">Restored by Prayer offerings</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Active prayer</span>
          <strong>{active ? active.name : "None"}</strong>
          <span className="meta-sub">{active ? active.effect : "No blessing is active"}</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Drain</span>
          <strong>1 point / 8s</strong>
          <span className="meta-sub">Only while combat is running</span>
        </div>
        <div className="meta-box">
          <span className="meta-label">Offering</span>
          <strong>Bones to points</strong>
          <span className="meta-sub">Meditate if the larder is empty</span>
        </div>
      </div>

      <div className="section-head">
        <div>
          <p className="eyebrow">Blessings</p>
          <h3>Choose a prayer</h3>
        </div>
        <span className="muted-label">One prayer can be active at a time</span>
      </div>

      <div className="prayer-grid">
        {PRAYERS.map((entry) => {
          const isActive = prayer.active === entry.id;
          return (
            <article
              key={entry.id}
              className={`prayer-card${isActive ? " is-active" : ""}`}
            >
              <div className="prayer-card-head">
                <GlyphIcon glyph={entry.icon} tint={entry.tint} size="md" />
                <div>
                  <strong>{entry.name}</strong>
                  <span>{entry.effect}</span>
                </div>
              </div>
              <p>{entry.description}</p>
              <button
                className={`btn btn--sm ${isActive ? "btn--danger" : "btn--ghost"}`}
                onClick={() => onSetPrayer(isActive ? "none" : entry.id)}
                disabled={!isActive && prayer.points <= 0}
              >
                {isActive ? "End prayer" : "Activate"}
              </button>
            </article>
          );
        })}
      </div>

      <p className="muted-copy">
        Prayer points persist between fights. When they reach zero the active
        prayer ends automatically. Offer bones at the shrine to refill them.
      </p>
    </div>
  );
}

function EquipmentTab({
  state,
  style,
  onEquip,
  onUnequip,
}: {
  state: ReturnType<typeof useGameStore.getState>["state"];
  style: CombatStyle;
  onEquip: (itemId: ItemId) => void;
  onUnequip: (slot: EquipmentSlot) => void;
}) {
  const stats = getPlayerCombatStats(state, style);
  const bonuses = getEquipmentBonuses(state);
  const gear = (Object.entries(state.player.bank) as [ItemId, number][])
    .filter(([itemId, quantity]) => quantity > 0 && EQUIPMENT_STATS[itemId])
    .sort((a, b) => (ITEMS[b[0]]?.value ?? 0) - (ITEMS[a[0]]?.value ?? 0));

  return (
    <div className="equipment-layout">
      <div className="equipment-column">
        <div className="section-head">
          <div>
            <p className="eyebrow">Worn</p>
            <h3>Equipment</h3>
          </div>
          <span className="muted-label">Gear is kept safe here</span>
        </div>
        <div className="equip-slot-grid">
          {EQUIP_SLOTS.map(({ slot, label }) => {
            const itemId = state.player.equipment[slot];
            const item = itemId ? ITEMS[itemId] : null;
            const itemStats = itemId ? EQUIPMENT_STATS[itemId] ?? undefined : undefined;
            return (
              <article key={slot} className={`equip-slot${item ? " is-filled" : ""}`}>
                <div className="equip-slot-head">
                  <span>{label}</span>
                  {item ? (
                    <button className="text-btn" onClick={() => onUnequip(slot)}>
                      Unequip
                    </button>
                  ) : null}
                </div>
                {item ? (
                  <div className="equip-item">
                    <ItemIcon itemId={item.id} size="md" />
                    <div>
                      <strong>{item.name}</strong>
                      <span>{formatEquipmentStats(itemStats)}</span>
                    </div>
                  </div>
                ) : (
                  <div className="equip-empty">
                    <Lock size={14} />
                    <span>Empty</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className="subpanel equipment-stats">
          <div className="subpanel-head">
            <h3>Combat stats</h3>
            <Swords size={14} />
          </div>
          <dl className="mini-dl">
            <div><dt>Max HP</dt><dd>{stats.maxHp}</dd></div>
            <div><dt>Accuracy</dt><dd>{stats.attack}</dd></div>
            <div><dt>Max hit</dt><dd>{stats.maxHit}</dd></div>
            <div><dt>Evasion</dt><dd>{stats.evasion}</dd></div>
            <div><dt>Damage reduction</dt><dd>{formatPercent(stats.damageReduction * 100, 0)}</dd></div>
            <div><dt>Attack interval</dt><dd>{formatActionTime(stats.attackIntervalMs)}</dd></div>
            <div><dt>Gear attack</dt><dd>+{bonuses.attackBonus}</dd></div>
            <div><dt>Gear strength</dt><dd>+{bonuses.strengthBonus}</dd></div>
            <div><dt>Gear defence</dt><dd>+{bonuses.defenceBonus}</dd></div>
          </dl>
        </div>
      </div>

      <div className="equipment-column">
        <div className="section-head">
          <div>
            <p className="eyebrow">From the bank</p>
            <h3>Available gear</h3>
          </div>
          <span className="muted-label">{gear.length} pieces</span>
        </div>
        {gear.length > 0 ? (
          <div className="gear-list">
            {gear.map(([itemId, quantity]) => {
              const item = ITEMS[itemId];
              const itemStats = EQUIPMENT_STATS[itemId];
              return (
                <article key={itemId} className="gear-card">
                  <ItemIcon itemId={itemId} size="md" />
                  <div className="gear-card-copy">
                    <strong>{item.name}</strong>
                    <span>{formatEquipmentStats(itemStats)}</span>
                    <small>×{quantity} in bank</small>
                  </div>
                  <button className="btn btn--primary btn--sm" onClick={() => onEquip(itemId)}>
                    Equip
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-bank compact">
            <div className="empty-bank-icon">
              <Shield size={24} />
            </div>
            <h3>No gear yet</h3>
            <p>Forge a weapon or armor at the Smithing anvil.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function CombatSkillsTab() {
  const state = useGameStore((store) => store.state);
  const stats = getPlayerCombatStats(state);
  const rangedStats = getPlayerCombatStats(state, "ranged");
  const magicStats = getPlayerCombatStats(state, "magic");
  const effects: Record<string, string> = {
    attack: `Accuracy ${stats.attack}`,
    strength: `Max hit ${stats.maxHit}`,
    defence: `Evasion ${stats.evasion}`,
    hitpoints: `Max HP ${stats.maxHp}`,
    ranged: `Ranged acc. ${rangedStats.attack}`,
    magic: `Magic acc. ${magicStats.attack}`,
  };

  return (
    <div className="combat-skill-grid">
      {COMBAT_SKILL_IDS.map((skillId) => {
        const skill = SKILLS[skillId];
        const Icon = SKILL_ICONS[skillId];
        const xp = getSkillXp(state, skillId);
        const level = getSkillLevel(state, skillId);
        const progress = getLevelProgress(xp);
        return (
          <article key={skillId} className="combat-skill-card">
            <div className="combat-skill-card-head">
              <span className="nav-icon nav-icon--skill" style={{ "--tint": skill.tint } as CSSProperties}>
                <Icon size={18} />
              </span>
              <div>
                <strong>{skill.name}</strong>
                <span>Level {level}</span>
              </div>
              <span className="pill pill--live-soft">{effects[skillId]}</span>
            </div>
            <p>{skill.description}</p>
            <ProgressBar
              value={progress.intoLevel}
              max={progress.needed}
              variant="xp"
              label={`${skill.name} level progress`}
            />
            <div className="combat-skill-foot">
              <span>{formatNumber(progress.intoLevel)} / {formatNumber(progress.needed)} XP</span>
              <span>{formatNumber(xp)} total</span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function formatEquipmentStats(stats: EquipmentStats | undefined): string {
  if (!stats) return "";
  const parts: string[] = [];
  if (stats.attackBonus) parts.push(`+${stats.attackBonus} attack`);
  if (stats.strengthBonus) parts.push(`+${stats.strengthBonus} strength`);
  if (stats.defenceBonus) parts.push(`+${stats.defenceBonus} defence`);
  if (stats.damageReduction) parts.push(`${formatPercent(stats.damageReduction * 100, 0)} DR`);
  if (stats.speedMs) parts.push(`${formatActionTime(stats.speedMs)} speed`);
  if (stats.requiresAmmo) parts.push(`uses ${ITEMS[stats.requiresAmmo].name}`);
  return parts.join(" · ") || "No bonuses";
}
