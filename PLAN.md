# Stillvale — Project Plan

> Working title: **Stillvale**
> One-line pitch: *A calm, browser-based idle RPG where a quiet valley grows one skill at a time.*

### Locked decisions

- **Name/theme:** Stillvale, the quiet valley.
- **Level cap:** 99 (120 can be considered after 1.0).
- **Offline cap:** 24 hours.
- **Death penalty:** minimal — combat will stop and the player respawns, with no item loss by default.
- **Platform:** local-first browser game, deployable as a static site.

### Implementation status

- **Phase 1 — complete:** Woodcutting vertical slice, XP 1–99, bank/selling, axe ladder, save/load, offline catch-up, responsive dashboard.
- **Phase 2 — complete:** Woodcutting, Mining, Fishing, Woodworking, Smithing, and Cooking; 56 actions/recipes; 60 items; 30 upgrades; artisan inputs and auto-stop; v1→v2 save migration.
- **Phase 3 — complete:** Farming and Ranching, three farm plots, two pens, seeds/feed/animals, second focus slot at total level 50, per-slot repeat and queue controls, multi-slot offline reports, v2→v3 save migration.
- **Phase 4 — complete:** combat skills, combat styles, equipment, food/auto-eat, death without item loss, five monsters, the Old Meadow, the Rat Warren dungeon, offline combat, and v3→v4 save migration.
- **Phase 5 — complete:** Hunting, Foraging, Crafting, Alchemy, Ranged, and Magic; arrows/runes; per-action mastery with XP bonuses; collection journal for 107 items and 5 monsters; v4→v5 save migration.
- **Toolbar music:** compact lofi player beside **Save**, local CC0 playlist, play/pause, next, title, and equalizer; playlist documented in the README.
- **Phase 6 (first slice) — complete:** Runecrafting, Thieving, Prayer, Slayer, and Cultivation; Whispering Fen and Emberfall with two new dungeons; six new monsters; mastery pool perks at 10/25/50/75/99; Cultivation's Breath and Inner Alchemy insight branches; PWA install support with an offline shell and update prompt; a valley Home dashboard; the first pixel action scenes for Woodcutting, Mining, and Smithing; v6→v7 save migration; 64 tests.
- **Next:** optional cloud saves only if players ask, hardcore/challenge modes, localization, and further content passes.

---

## 1. What we are building

A single-player, local-first idle/incremental game inspired by **Melvor Idle** and **Melvor Idle 2**.

The player picks an activity, waits, gains XP and items, spends those items on tools and upgrades, and unlocks more activities. There is no final boss and no fail state. The long-term goal is completion: levels, mastery, collections, village projects, and whatever the player finds satisfying.

The visual style is deliberately **ERP-like**: dense panels, tables, sidebars, tabs, small icons, progress bars, and numbers everywhere. No 3D, no character animation, no sprite-heavy scenes. The game should feel like a well-organized dashboard that happens to be a fantasy world.

### Design pillars

1. **Always a next number.** XP bars, levels, mastery, collection slots, tool tiers, and project milestones.
2. **One decision at a time, then more plates to spin.** Start with one active skill slot; unlock additional slots later.
3. **Everything connects.** Every gathering skill feeds an artisan skill; every artisan skill feeds tools, food, potions, or combat.
4. **Respect the player's time.** Generous offline progress, no dailies, no FOMO, no punishment for leaving.
5. **Dense but calm.** Information-rich UI, low visual noise, smooth progress, no flashing casino effects.

### Non-goals for v1

- Multiplayer, trading, leaderboards, or accounts.
- A main story campaign or a mandatory endgame.
- Premium currency, ads, battle passes, or pay-to-win.
- High-fidelity art, animation, or sound design.
- Mobile-first design. Desktop-first; mobile should be usable, not optimal.

---

## 2. Research notes: what to borrow, what to change

### Melvor Idle

Public sources describe a game with:

- **28 skills** (9 combat, 19 non-combat) and roughly **1,540 individually levelled actions**.
- A single XP table shared by all skills, with level 99 at 13,034,431 XP and level 120 at 104,273,167 XP.
- **Mastery** as a second progression track attached to individual actions, plus a per-skill mastery pool with perks.
- **Offline progression** that simulates up to 24 hours of activity.
- **Bank slots** as a limited, purchasable resource.
- A combat triangle, equipment, food, prayer, slayer tasks, dungeons, and skillcapes.
- A loop built on cross-skill dependencies: logs feed firemaking/fletching, ore feeds smithing, fish feed cooking, herbs feed herblore.

### Melvor Idle 2

Public guides describe **25 skills** grouped into **gathering, artisan, and combat**, with a level cap of 99. Gathering produces raw materials, artisan skills turn them into bars, food, gear, and potions, and combat skills level while fighting. Tool upgrades and anvil upgrades are major early goals, and the bar economy gates the tool ladder.

### What we borrow

- The **action → XP + materials → upgrade → new action** loop.
- **Cross-skill material chains** as the main source of "one more thing".
- **Mastery per action** as a long-term goal that makes old content worth revisiting.
- **Offline progress** with a clear "welcome back" summary.
- **Dense, information-rich UI** with visible numbers and progress.

### What we intentionally change

- **No bank-full punishment.** Base capacity is generous, upgrades are cheap, and overflow goes to a mailbox instead of being lost.
- **No daily chores or limited-time events.** Everything is available whenever the player returns.
- **More generous multi-tasking.** Melvor is deliberately one-action-at-a-time for most of the game; we make extra slots an explicit, satisfying unlock.
- **Softer death.** Default death stops the activity and respawns the player; no item loss. A hardcore toggle can come later.
- **No required endgame.** Completion is optional and self-directed.
- **Original setting, names, text, and art.** Mechanics can be inspired by the genre; assets and content must be original or properly licensed.

### Sources consulted

- Melvor Idle Wiki — Skills: <https://wiki.melvoridle.com/w/Skills>
- Melvor Idle Wiki — Offline Progression: <https://wiki.melvoridle.com/w/Offline_Progression>
- Melvor Idle Wiki — Mastery: <https://wiki.melvoridle.com/w/Mastery>
- Melvor Idle 2 Skills Guide: <https://melvor2.com/guides/melvor-idle-2-skills-guide>
- Melvor Idle systems reference: <https://teemo.dev/game-design/melvor-idle/systems/skills-and-xp-reference>

---

## 3. Core loop

```
Choose an activity
      ↓
Wait for the action timer
      ↓
Gain XP + items + rare drops
      ↓
Level up → unlock new actions / tools / upgrades
      ↓
Spend materials and GP on the next tier
      ↓
Feed another skill (or combat)
      ↓
Repeat
```

The player should almost always have:

- one active action they are watching,
- one passive system quietly producing,
- and one medium-term goal they are saving toward.

---

## 4. Setting and tone

A low-fantasy frontier valley: an overgrown village, a worked-out mine, a silent forest, a river, a few empty farms. The player is not a chosen one. They are simply the person who showed up and started fixing things.

Tone:

- Quiet, warm, dry humor in item descriptions.
- No doom clock, no world-ending threat.
- "Restoration" is the thematic excuse for progression: repair the mill, clear the mine, rebuild the bridge, stock the pantry.
- The village visibly improves as projects complete (new icons, labels, and small UI art), giving a sense of place without a story campaign.

---

## 5. Skill roster

### 5.1 Launch roster (v1.0 target)

| Category | Skill | Mode | Produces | Consumes | Role |
|---|---|---|---|---|---|
| Gathering | Woodcutting | Active | Logs, resin, seeds, bird nests | — | Base of woodworking and firemaking |
| Gathering | Mining | Active | Ore, stone, coal, gems | — | Base of smithing and runecrafting |
| Gathering | Fishing | Active | Fish, seaweed, pearls | — | Base of cooking and alchemy |
| Gathering | Hunting | Active | Hides, meat, feathers, bones | — | Base of crafting, cooking, and combat supplies |
| Gathering | Foraging | Active | Herbs, berries, mushrooms, fiber | — | Base of alchemy and crafting |
| Artisan | Woodworking | Active | Planks, bows, staves, furniture | Logs, resin | Tools, ranged gear, village projects |
| Artisan | Smithing | Active | Bars, tools, weapons, armor | Ore, coal | Tool ladder and melee gear |
| Artisan | Crafting | Active | Leather armor, cloth, jewelry | Hides, fiber, gems | Gear and utility items |
| Artisan | Cooking | Active | Meals, buff food | Fish, meat, crops | Combat sustain and buffs |
| Artisan | Alchemy | Active | Potions, reagents | Herbs, mushrooms, fish | Skill boosts and combat buffs |
| Artisan | Runecrafting | Active | Runes, enchantments | Stone, gems, essence | Magic gear and enchantments |
| Passive | Farming | Passive plots | Crops, herbs | Seeds, water/time | Passive food and alchemy inputs |
| Passive | Ranching | Passive pens | Wool, milk, eggs, meat, fertilizer | Feed, time | Passive crafting and cooking inputs |
| Discipline | Cultivation | Active training | Insight, production buffs | Time, focus slot | Supports gathering and artisan skills |
| Combat | Attack | Active | — | — | Melee accuracy |
| Combat | Strength | Active | — | — | Melee max hit |
| Combat | Defence | Active | — | — | Evasion and armor access |
| Combat | Hitpoints | Passive/derived | — | — | Max HP |
| Combat | Ranged | Active | — | Arrows, bows | Ranged accuracy and damage |
| Combat | Magic | Active | — | Runes, staves | Magic accuracy and damage |

Optional later: Agility, Astrology, Summoning, Township/Village, Archaeology, and Cartography. These are excellent expansion material, but they should not block the current playable version.

### 5.2 MVP roster (first vertical slice)

Start with a deliberately small set that still proves the whole loop:

**Woodcutting → Woodworking → Mining → Smithing → Fishing → Cooking → Farming (passive)**

That gives:

- a gathering skill,
- an artisan skill that consumes its output,
- a second gathering/artisan chain,
- a food chain,
- a passive timer system,
- and a reason to use the bank, tools, and offline progress.

Combat comes immediately after the MVP, not before.

### 5.3 Skill anatomy

Each skill has:

- `id`, `name`, `category`, `description`, `icon`
- `maxLevel` (30 for MVP, 99 for 1.0; 120 is a possible post-1.0 extension)
- a list of actions
- a list of unlocks (tools, recipes, passives, bank upgrades)
- a mastery track (optional in MVP, required for 1.0)

Each action has:

- `id`, `skillId`, `name`, `description`
- `levelRequirement`
- `baseDurationMs`
- `baseXp`
- `inputs` and `outputs` (item id + quantity)
- `dropTable` (chance-based extra items)
- `tags` (e.g. `gathering`, `artisan`, `combat`, `afk`)
- `mastery` metadata (optional)

---

## 6. Progression systems

### 6.1 XP and levels

Use one shared XP curve for all skills, so players can compare progress and the code stays simple.

Placeholder formula:

```
xpToNextLevel(L) = floor(100 * L^1.8)
totalXpToLevel(99) ≈ 13.5M
```

This is close to the Melvor feel but easy to tune. The final curve should be validated with a simulation harness, not guessed.

Target pacing for the first balance pass:

| Milestone | Target active play time |
|---|---|
| Level 10 | 10–20 minutes |
| Level 30 | 2–3 hours |
| Level 50 | 8–12 hours |
| Level 75 | 25–35 hours |
| Level 99 | 45–70 hours per skill |

These are starting targets, not promises. The game is meant to be slow and calm, but every session should produce visible progress.

### 6.2 Tools and upgrades

Each gathering skill has a tool ladder:

- Axe for Woodcutting
- Pickaxe for Mining
- Rod for Fishing
- Knife for Hunting
- Sickle for Foraging

Each tier:

- requires a skill level,
- costs GP plus crafted bars/materials,
- reduces action time and/or increases yield,
- and unlocks the next tier's recipe.

Artisan skills get workshop upgrades instead of tools:

- Smithing: anvil tiers
- Woodworking: workbench tiers
- Cooking: stove tiers
- Alchemy: alembic tiers
- Crafting: toolbench tiers

Upgrades should be **visible goals**, not hidden math. Show the exact delta: `-0.4s per action`, `+1 log`, `+5% double chance`.

### 6.3 Mastery

Mastery is the long tail of the game. Each action has its own mastery level (1–99). Doing the action grants mastery XP to that action and to the skill's mastery pool.

Suggested MVP version:

- Mastery level 1–20 per action.
- Every mastery level: `+0.5%` yield or `-0.2%` interval, capped.
- Mastery pool thresholds at 10/25/50/75/100% grant small skill-wide perks.
- Mastery XP is shown as a separate purple bar.

Full version:

- 1–99 per action.
- Pool perks at several thresholds.
- Mastery unlocks cosmetic titles and a few build-defining perks.
- A "mastery pool" UI that shows which actions are close to the next level.

Mastery is optional for the first vertical slice but should be designed into the data model from day one.

### 6.4 Bank and inventory

- **Inventory** is the small active bag: tools, food, potions, and a few consumables.
- **Bank** is the large material storage.
- Base bank capacity: 80 slots. Upgrades: +20 at a time, scaling cost.
- Items stack by type.
- Overflow from offline progress goes to a **mailbox** and is claimed later. Nothing is ever silently destroyed.
- Search, filter by category, sort by name/value/quantity, and pin favorite items.
- A "used in" tooltip shows which recipes consume an item.

This is a deliberate quality-of-life improvement over the genre's traditional bank pressure. The goal is calm, not inventory Tetris.

### 6.5 GP and economy

Sources:

- Selling surplus items.
- Thieving/contracts (later).
- Combat drops.
- Village projects (small passive income, later).

Sinks:

- Tools and workshop upgrades.
- Bank slots.
- Additional activity slots.
- Seeds, feed, and consumables.
- Village restoration projects.
- Cosmetic village decorations (optional).

Rules:

- Every item must have at least one use: recipe input, tool upgrade, food, potion, project turn-in, or sale value.
- Avoid dead-end items. If an item is only sold, it should be a deliberate "cash crop".
- Use a buy/sell spread on vendors so players cannot trivially arbitrage.
- Balance GP/h with the simulation harness, not by hand.

### 6.6 Collection log and achievements

A calm game still needs visible completion:

- **Collection log:** every item, monster, and recipe discovered. Unknown entries show silhouettes.
- **Achievements:** "Chop 1,000 logs", "Bake your first bread", "Survive the old mine", "Reach level 50 in three skills".
- **Village projects:** optional multi-stage sinks that change the village UI and unlock small conveniences.
- **Titles:** cosmetic labels earned from mastery and achievements.

No achievement should require daily play or a limited-time event.

---

## 7. Multi-tasking: the "focus slots" system

### 7.1 Default

The player starts with **one active activity slot**. They can do one of:

- a gathering action,
- an artisan action,
- or combat.

Passive skills (Farming, Ranching) run independently and do not consume a slot.

### 7.2 Unlocking more slots

| Slot | Unlock | Cost | Efficiency |
|---|---|---|---|
| 1 | Start | Free | 100% |
| 2 | Total level 50 | 25,000 GP + a quest/project | 75% (upgradeable to 100%) |
| 3 | Total level 150 | 250,000 GP + a project | 60% (upgradeable to 100%) |
| 4 | Total level 300 (post-1.0) | 2,000,000 GP | 50% (upgradeable to 100%) |

Efficiency reduces XP and output for that slot, not action duration. This keeps extra slots valuable but prevents them from trivializing the game. Efficiency upgrades are a long-term GP/material sink.

### 7.3 Queue and repeat

Each slot supports:

- **Repeat last action** toggle.
- A queue of up to 5 actions.
- "Stop when out of inputs" and "stop when bank full" toggles.
- A clear "why did it stop?" message.

The goal is to make idling comfortable without making the game play itself completely.

### 7.4 Offline behavior

All slots and passive systems simulate while offline. The welcome-back summary shows:

- time away (capped),
- XP gained per skill,
- levels gained,
- items gained,
- passive harvests,
- combat results/deaths,
- any actions that stopped and why.

Default cap: **24 hours**. A later "Long Rest" upgrade can extend it to 48 or 72 hours. The cap exists to keep the game balanced and the simulation fast, not to punish the player.

---

## 8. Passive skills

Passive skills are the "set it and forget it" layer.

### 8.1 Farming

- The player has plots (start with 3, upgrade to 12+).
- Plant a seed, wait for a growth timer, harvest.
- Crops are used in Cooking, Alchemy, and Ranching feed.
- Some crops are "regrow" crops that can be harvested repeatedly.
- Water/fertilizer can speed growth or increase yield.
- Offline growth is simulated exactly: a crop planted 6 hours ago is ready when the player returns.

### 8.2 Ranching

- The player has pens (start with 1, upgrade to 6+).
- Each pen holds an animal type.
- Animals consume feed and produce resources on a timer: wool, milk, eggs, meat, fertilizer.
- Happy animals produce more; neglect reduces output but never kills the animal.
- No disease, no starvation death, no punishment for being away. The worst outcome is "production paused".

### 8.3 Why passive skills matter

They give the player a reason to log in, but they do not demand it. They also create a steady trickle of materials that feeds active crafting, which makes the world feel alive.

---

## 9. Combat

Combat is an active activity that uses one focus slot.

### 9.1 Core loop

1. Choose an area and a monster.
2. Choose a combat style: Accurate, Aggressive, Defensive, Ranged, or Magic.
3. Set auto-eat threshold and food type.
4. The character attacks automatically on an interval.
5. The monster attacks back.
6. On victory: XP, GP, drops, and a chance at a rare item.
7. On death: activity stops, player respawns in the village, no item loss by default.

### 9.2 Stats

Player:

- Max HP
- Accuracy rating
- Max hit
- Evasion rating
- Damage reduction
- Attack interval
- Crit chance (later)

Monster:

- HP
- Accuracy
- Max hit
- Evasion
- Attack interval
- Damage reduction (rare)
- Drop table

Simple formulas for the first pass:

```
hitChance = accuracy / (accuracy + evasion)
damage = randomInt(1, maxHit)
effectiveDamage = floor(damage * (1 - damageReduction))
```

Keep combat readable. The player should understand why they won or lost from the log.

### 9.3 Food and potions

- Food is consumed automatically when HP falls below the auto-eat threshold.
- Each food has a heal value and a consume time.
- Potions provide temporary buffs: accuracy, damage, skilling speed, extra yield.
- Cooking and Alchemy become directly useful, not just XP bars.

### 9.4 Death rules

Default:

- No item loss.
- Activity stops.
- Player returns to the village with full HP after a short timer.
- A log entry explains what happened.

Optional later:

- Hardcore mode: item loss, permadeath, separate save slot.
- "Adventurer's insurance" GP sink.

### 9.5 Dungeons and contracts

Post-MVP:

- **Dungeons:** a sequence of monsters ending in a boss. Clear once for a permanent unlock.
- **Contracts/Slayer:** optional tasks that direct combat toward specific monsters for bonus rewards.
- Neither is required for progression. They are content, not chores.

---

## 10. UI and UX

### 10.1 Desktop layout

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Stillvale   GP 12,480   Total Level 87   Combat 23   [Save] [Settings]       │
├──────────────┬───────────────────────────────────────────────┬───────────────┤
│ SKILLS       │  WOODCUTTING                                  │  ACTIVITY     │
│              │  Level 34  ████████████░░░░  12,480 / 18,200 XP│  Slot 1       │
│ Gathering    │                                               │  Oak Tree     │
│  Woodcutting │  [Actions] [Mastery] [Upgrades] [Stats]       │  ██████░░ 2.1s│
│  Mining      │                                               │  [Stop]       │
│  Fishing     │  Action        Lvl  XP    Time   Output      │               │
│  Hunting     │  Oak Tree      15   18    3.0s   Oak Log x1   │  Slot 2       │
│  Foraging    │  Willow Tree   30   42    4.5s   Willow Log x1│  Locked       │
│              │  Maple Tree    45   80    6.0s   Maple Log x1 │               │
│ Artisan      │                                               │  PASSIVE      │
│  Woodworking │  Selected: Oak Tree                           │  Farm 3/3     │
│  Smithing    │  Requires: Bronze Axe                         │  ├ Wheat 2h   │
│  ...         │  [Start]  [Queue]                             │  └ Herbs 4h   │
├──────────────┴───────────────────────────────────────────────┴───────────────┤
│ LOG  [All] [Loot] [Levels] [Combat]                                           │
│ 12:04  +18 XP Woodcutting   •  12:05  +1 Oak Log   •  12:06  Level 34!       │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 10.2 Visual language

- Dark slate background with warm parchment/amber accents.
- One accent color per category: green (gathering), amber (artisan), blue (passive), red (combat).
- 12–13px UI text, tabular numerals, tight row heights.
- Icons 16–24px; no large illustrations in the main workflow.
- Thin borders, subtle panel elevation, no heavy shadows.
- Progress bars are the main animation. No screen shake, no particle explosions.
- Optional "calm mode": reduced motion, softer colors, no level-up popups (log only).

### 10.3 Key screens

- **Skill panel:** actions table, selected action detail, mastery tab, upgrades tab, stats tab.
- **Bank:** searchable grid/list with categories, quantities, values, and "used in" tooltips.
- **Character:** equipment slots, combat stats, active buffs.
- **Activity:** current slots, queues, passive plots/pens, stop reasons.
- **Journal:** collection log, achievements, titles, village projects.
- **Settings:** save export/import, autosave interval, offline cap, theme, accessibility, reset.

### 10.4 Responsive behavior

- **≥1280px:** three-column layout as above.
- **900–1279px:** right panel collapses into a drawer.
- **<900px:** bottom tab bar; skill actions become cards; bank becomes a list.
- Desktop is the primary target. Mobile is "usable on a train", not "designed for thumbs first".

### 10.5 Accessibility

- Keyboard navigation for all panels.
- Visible focus rings.
- Color is never the only signal (icons + labels).
- Font-size scaling (90/100/115/130%).
- Reduced-motion mode.
- Screen-reader labels on progress bars and icon buttons.
- Contrast checked against WCAG AA.

---

## 11. Technical architecture

### 11.1 Recommended stack

| Layer | Choice | Why |
|---|---|---|
| Build | **Vite** | Fast dev server, simple static build |
| Language | **TypeScript** | Data-heavy game; types prevent content bugs |
| UI | **React** | Dense dashboard UI, large ecosystem, easy to hire/ask for help |
| State | **Zustand** or a small external store | Simple, selector-friendly, no boilerplate |
| Styling | **CSS variables + Tailwind** (or plain CSS modules) | Fast iteration; dense tables need custom CSS anyway |
| Validation | **Zod** | Validate content files at build/test time |
| Tests | **Vitest** + **Playwright** | Unit tests for engine, E2E for save/offline flows |
| Hosting | **Cloudflare Pages** (recommended) | Free static hosting, fast CDN, easy custom domain |
| Persistence | **localStorage** first, **IndexedDB** later | Local-first; no backend required |

Alternatives: Svelte or SolidJS if React re-renders become a problem. Do not use a game engine like Phaser; this is a DOM/UI game, not a sprite game.

### 11.2 Architecture rules

1. **The engine is pure TypeScript.** No React imports, no DOM access, no `window`.
2. **The UI sends commands and reads snapshots.** It never mutates game state directly.
3. **Content is data, not code.** Skills, actions, items, recipes, monsters, and upgrades live in typed data files.
4. **Derived stats are computed, never saved.** Save raw levels/XP/inventory; recompute modifiers on load.
5. **The simulation is deterministic.** Use a seeded RNG and save its state.
6. **Every save has a version and a migration path.**

### 11.3 Suggested folder structure

```
src/
  engine/
    state.ts            # GameState types + createGame()
    tick.ts             # fixed-step update loop
    actions.ts          # start/stop/queue activity logic
    skills.ts           # XP, levels, unlocks
    mastery.ts
    inventory.ts
    economy.ts
    combat.ts
    passives.ts
    modifiers.ts        # aggregated buffs/debuffs
    offline.ts          # catch-up simulation
    save.ts             # serialize/deserialize/migrate
    rng.ts              # seeded RNG streams
    formulas.ts         # XP curve, hit chance, etc.
    selectors.ts        # derived views for UI
  content/
    skills/
    actions/
    items/
    recipes/
    monsters/
    upgrades/
    achievements/
    index.ts            # validated content registry
  ui/
    App.tsx
    layout/
    panels/
      SkillPanel.tsx
      BankPanel.tsx
      ActivityPanel.tsx
      CharacterPanel.tsx
      JournalPanel.tsx
      SettingsPanel.tsx
    components/
      ProgressBar.tsx
      ItemIcon.tsx
      DataTable.tsx
      Tooltip.tsx
      Number.tsx
    styles/
  store/
    gameStore.ts
    useGame.ts
  main.tsx
tests/
  engine/
  content/
  e2e/
scripts/
  simulate.ts           # headless balance runs
  validate-content.ts
```

### 11.4 Engine API sketch

```ts
type Command =
  | { type: "startActivity"; slot: number; skillId: string; actionId: string }
  | { type: "stopActivity"; slot: number }
  | { type: "queueActivity"; slot: number; skillId: string; actionId: string }
  | { type: "buyUpgrade"; upgradeId: string }
  | { type: "sellItem"; itemId: string; quantity: number }
  | { type: "equipItem"; itemId: string }
  | { type: "plantSeed"; plotId: string; seedId: string }
  | { type: "claimMail"; entryId: string };

function createGame(seed: number): GameState;
function dispatch(state: GameState, command: Command): GameState;
function tick(state: GameState, deltaMs: number): GameState;
function simulateOffline(state: GameState, elapsedMs: number): OfflineReport;
function save(state: GameState): string;
function load(json: string): GameState;
```

Keep the engine synchronous and testable. The UI can run it on the main thread at first; move offline simulation to a Web Worker if it becomes slow.

### 11.5 Tick model

- Simulation tick: **250ms** (4 updates per second).
- UI progress bars: interpolate with `requestAnimationFrame` for smoothness.
- Pause simulation when the tab is hidden; on return, run offline catch-up.
- Use an accumulator so long frames do not skip actions.
- Clamp a single online frame to e.g. 1 second to avoid spiral-of-death.

### 11.6 Save format

```json
{
  "version": 1,
  "createdAt": 1764800000000,
  "lastSavedAt": 1764803600000,
  "seed": 123456789,
  "rng": { "loot": 123, "combat": 456, "passive": 789 },
  "player": {
    "gp": 12480,
    "skills": {
      "woodcutting": { "xp": 12480, "level": 34 },
      "mining": { "xp": 0, "level": 1 }
    },
    "mastery": {},
    "inventory": { "items": { "bronze_axe": 1, "oak_log": 42 } },
    "equipment": { "tool": "bronze_axe" },
    "slots": [
      { "skillId": "woodcutting", "actionId": "oak_tree", "startedAt": 1764800000000, "progressMs": 1200, "efficiency": 1 }
    ],
    "passives": { "farms": [], "pens": [] },
    "upgrades": ["bronze_axe"],
    "flags": {},
    "stats": { "actionsCompleted": 120, "itemsGained": 400 }
  }
}
```

Save rules:

- Autosave every 20 seconds and on `visibilitychange` / `beforeunload`.
- Keep 3 rotating local backups.
- Export/import as a `.json` file.
- Never store derived values that can be recomputed.
- Migrate old versions on load; if migration fails, offer the backup and a bug-report copy.

---

## 12. Offline progression

### 12.1 Calculation

On load:

```
elapsed = clamp(now - lastSavedAt, 0, offlineCapMs)
```

For each active slot:

- Compute completed cycles from `elapsed / effectiveDuration`.
- Apply XP, outputs, and drops for completed cycles.
- Keep the remainder as progress for the current cycle.
- Stop early if inputs run out or the bank/mailbox fills up.

For passives:

- Farming: advance growth timers; mark ready plots.
- Ranching: compute production cycles; consume feed; stop if feed runs out.

For combat:

- Simulate fights in chunks; stop on death or on "retreat at low HP".
- Report kills, loot, XP, and deaths.

### 12.2 Performance

- Use closed-form cycle counts for gathering and artisan actions.
- Cap loop iterations (e.g. 1,000,000) and fall back to approximation if exceeded.
- Run offline simulation in a Web Worker if it takes more than ~50ms.
- Show a loading state ("Tending the valley…") for long catch-ups.

### 12.3 Fairness

- Offline rate is the same as online rate for the first 24 hours.
- Optional later: 50% rate from 24–72 hours, then stop. This rewards check-ins without punishing a weekend away.
- No "offline loot box" or random bonus that encourages waiting.

---

## 13. Content pipeline

### 13.1 Data-driven content

All content is authored in typed data files:

```ts
export const oakTree: Action = {
  id: "action.woodcutting.oak_tree",
  skillId: "skill.woodcutting",
  name: "Oak Tree",
  levelRequirement: 15,
  baseDurationMs: 3000,
  baseXp: 18,
  inputs: [],
  outputs: [{ itemId: "item.oak_log", quantity: 1 }],
  drops: [
    { itemId: "item.oak_seed", chance: 0.02 },
    { itemId: "item.bird_nest", chance: 0.005 },
  ],
  tags: ["gathering", "wood"],
};
```

### 13.2 Validation

A build-time script checks:

- every referenced item/skill/recipe exists,
- every action has a valid level requirement,
- every item has a source and a sink,
- no recipe requires its own output (unless intentional),
- drop chances are between 0 and 1,
- upgrade costs are positive,
- mastery metadata is present where required.

Fail the build on invalid content. Content bugs are the most common source of idle-game pain.

### 13.3 Icons and art

- Prototype: emoji or simple colored glyphs.
- 1.0: a consistent SVG icon set (e.g. game-icons.net, CC BY 3.0, with attribution) or a small commissioned set.
- Item icons: 32×32 or 48×48 SVG/PNG.
- Skill icons: 24×24.
- Village background: one subtle illustration, optional.
- No animations beyond progress bars and small hover transitions.

### 13.4 Balance tooling

`scripts/simulate.ts` runs the engine headlessly:

```
npm run sim -- --skill woodcutting --from 1 --to 99 --strategy best-xp
npm run sim -- --all --hours 24 --slots 3
```

Outputs:

- XP/hour by level band
- GP/hour
- items/hour
- time to next level
- time to 99
- bottleneck warnings (e.g. "coal shortage at smithing 45")

This is the single most important tool for keeping the game fun. Build it early, before adding 20 skills.

---

## 14. Roadmap

Assumption: solo developer, part-time (10–15 hours/week). A full-time schedule can compress this roughly 2×.

### Phase 0 — Decisions and scaffold (2–3 days)

- Confirm stack, name, theme, and MVP scope.
- Create the Vite + React + TypeScript project.
- Add linting, formatting, Vitest, and a basic CI script.
- Write the content type definitions and the first skill/action data.
- Create the static layout shell.

**Done when:** `npm run dev` shows the three-column shell, and `npm run test` passes.

### Phase 1 — Vertical slice (1 week)

- Woodcutting with 3–5 actions.
- XP, level-ups, and action unlocks.
- Inventory and bank basics.
- One tool upgrade (bronze axe).
- Save/load and a basic offline catch-up.
- Activity panel with one slot.

**Done when:** a player can chop oak, buy an axe, level up, reload the page, and receive offline logs. Deploy a preview build.

### Phase 2 — First economy chain (2 weeks)

- Mining, Smithing, Woodworking, Fishing, Cooking.
- Bars, tools, and the first tool ladder.
- Bank search/filter, item tooltips, "used in" hints.
- Recipe unlocks and artisan upgrades.
- Level-up and loot log.

**Done when:** the player can mine copper, smelt a bar, forge an axe, chop faster, catch fish, cook food, and sell surplus. This is the first "real game" build.

### Phase 3 — Passive skills and multi-tasking (1–2 weeks)

- Farming plots and growth timers.
- Ranching pens and feed.
- Second activity slot unlock.
- Queue/repeat controls and stop reasons.
- Offline report modal with per-skill breakdown.

**Done when:** a player can run woodcutting and smithing at the same time, harvest a farm after being away, and understand exactly what happened offline.

### Phase 4 — Combat (1–2 weeks)

- Character stats and equipment.
- 3–5 monsters, one area, one mini-dungeon.
- Auto-attack, food, potions, death/respawn.
- Drops that feed crafting.
- Combat log with readable rolls.

**Done when:** the player can equip gear, eat food, kill a monster, loot a hide, and craft a leather item. Death is understandable and not punishing.

### Phase 5 — Mastery, journal, polish (2 weeks)

- Mastery per action and mastery pool perks.
- Collection log and achievements.
- Titles and village projects (first pass).
- Settings, accessibility, reduced motion.
- Balance pass with the simulation harness.
- Mobile layout pass.
- Bug fixing and performance profiling.

**Done when:** the game has a clear long-term goal, no obvious dead ends, and runs smoothly at 4 UI updates/second with 3 active slots.

### Phase 6 — Launch and post-launch (ongoing)

- Deploy to Cloudflare Pages with a custom domain.
- PWA install support — complete: manifest, app icons, offline shell, and update prompt.
- Add more skills, areas, and monsters — ongoing; the Phase 6 slice shipped Runecrafting, Thieving, Prayer, Slayer, Cultivation, and two new regions.
- Add optional cloud saves/accounts only if players ask.
- Add a "hardcore" mode and challenge runs if desired.
- Add localization if there is demand.

**MVP target:** end of Phase 2 (about 3–4 weeks part-time).
**Public v1.0 target:** end of Phase 5 (about 8–10 weeks part-time).
**Content-rich 1.0:** 3–6 months, depending on how many skills and areas are added.

---

## 15. Testing and quality

### Unit tests

- XP curve and level thresholds.
- Action cycle math, including remainder carry.
- Inventory add/remove/stack limits.
- Modifier aggregation (tool + level + mastery + potion).
- Save/load round-trip and migrations.
- Offline catch-up: 1 hour, 24 hours, clock skew, full bank, no inputs.
- Combat hit chance, damage, death.
- Farming growth and ranching production.

### Content tests

- Every item has a source and a sink.
- Every recipe's inputs exist and are obtainable.
- No unreachable actions.
- No negative costs or chances.
- All icon paths resolve.

### E2E tests (Playwright)

- Start woodcutting, gain a log, level up.
- Buy an axe and verify the interval changes.
- Save, reload, verify state.
- Simulate 8 hours offline and verify the report.
- Plant a seed, reload, verify growth.
- Fight a monster, eat food, win, receive loot.

### Balance tests

- Run the simulator for each skill from 1 to 99.
- Assert no level band takes more than X hours without a new unlock.
- Assert no item is a pure dead end.
- Assert GP/h does not explode exponentially.

### Manual playtest checklist

- First 10 minutes are understandable without a wiki.
- Every button has a clear result.
- The player always knows why an activity stopped.
- The offline report is readable at a glance.
- The UI is usable at 1280×720 and on a phone.
- Save export/import works across browsers.

---

## 16. Deployment

### Local development

```
npm install
npm run dev
npm run test
npm run build
npm run preview
```

### Static hosting

Recommended: **Cloudflare Pages**

- Build command: `npm run build`
- Output directory: `dist`
- No server-side runtime required.
- HTTPS and CDN included.
- Custom domain optional.

Alternatives: Netlify, Vercel, GitHub Pages. If using GitHub Pages, set Vite's `base` to the repo path.

### Caching

- Hashed assets: `Cache-Control: public, max-age=31536000, immutable`
- `index.html`: `Cache-Control: no-cache`
- Service worker (PWA): versioned, with an update prompt.

### Backend (not in v1)

The game is local-first. A backend is only needed for:

- cloud saves,
- accounts,
- leaderboards,
- cross-device sync.

If added later, keep the simulation client-side and store only save blobs. A simple API with SQLite/Postgres is enough. Do not build accounts before the single-player game is fun.

### Analytics (optional)

Use a privacy-friendly tool (Plausible/Umami) for:

- session count,
- retention,
- offline report usage,
- crash/error reports.

Do not track personal data. Do not add analytics before launch if it slows down the build.

---

## 17. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Scope creep from "lots of skills" | Never ships | MVP roster of 6–7 skills; data-driven pipeline; add skills only after the loop is fun |
| Balance takes forever | Burnout | Build the headless simulator in Phase 1; tune with numbers, not vibes |
| Save corruption | Player loses everything | Versioned saves, 3 rotating backups, export/import, migration tests |
| Offline simulation is slow | Bad return experience | Closed-form cycles, iteration caps, Web Worker if needed |
| UI becomes unreadable | Players bounce | Progressive disclosure, filters, consistent table layout, playtest early |
| Extra slots trivialize the game | No tension | Efficiency penalties, unlock costs, upgrade sink |
| Combat becomes a spreadsheet | Boring | Short fights, readable log, visible gear upgrades, food/potion decisions |
| Art/icon licensing | Legal risk | Use original or CC-licensed assets with attribution; keep a credits page |
| Melvor comparison | Expectations mismatch | Original setting/names/art; emphasize "inspired by", not a clone |
| Solo-dev burnout | Project dies | Milestones, reusable systems, stop adding content until the core is polished |

---

## 18. Decision points

These are the choices worth locking before scaffolding:

1. **Level cap for 1.0:** 99 (recommended) or 120?
2. **Offline cap:** 24 hours (recommended for v1) or 72 hours?
3. **Death penalty:** none (recommended) or a small GP fee?
4. **Multi-slot efficiency:** 100/75/60% (recommended) or all 100%?
5. **Art direction:** icons + UI only (recommended) or a small pixel-art layer?
6. **Backend:** static only for v1 (recommended) or accounts/cloud saves from day one?
7. **Theme/name:** keep "Stillvale" as a working title or choose another?
8. **Session target:** 5-minute check-ins, 30-minute sessions, or both?

Recommended defaults are in parentheses. None of them block the first vertical slice.

---

## 19. Immediate next steps

1. **Confirm the stack and MVP scope** (React + Vite + TypeScript, 7 skills).
2. **Scaffold the project** with the folder structure above.
3. **Implement the engine skeleton:** `createGame`, `tick`, `dispatch`, `save`, `load`.
4. **Build the Woodcutting vertical slice:** 3 actions, XP, inventory, one tool upgrade, offline catch-up.
5. **Deploy a preview** to Cloudflare Pages so the loop can be tested on a real URL.
6. **Add the simulator** and tune the first XP curve before adding more content.

The first playable build should be small enough to finish in a week and complete enough to answer the most important question: *is the core loop pleasant to leave running?*
