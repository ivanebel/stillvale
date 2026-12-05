# Stillvale

A calm, browser-based idle RPG about growing a quiet valley one skill at a time.

**Phase 6 — new skills, deeper areas, mastery perks, cultivation, PWA support, a valley home, and pixel action scenes.**

Stillvale is inspired by the shape of Melvor Idle: dense dashboard UI, active skill slots, levels and XP, a bank, upgrades, and progress that continues while you are away. All setting, names, text, and data in this build are original.

---

## What is in this build

### Twenty-three live skills

| Category | Skills |
|---|---|
| **Gathering** | Woodcutting, Mining, Fishing, Hunting, Foraging, Thieving |
| **Artisan** | Woodworking, Smithing, Crafting, Cooking, Alchemy, Runecrafting |
| **Discipline** | Cultivation |
| **Passive** | Farming, Ranching |
| **Combat** | Attack, Strength, Defence, Hitpoints, Ranged, Magic, Prayer, Slayer |

### The economy chain

```
Woodcutting ──> Woodworking ──> planks, bows, staves, arrowshafts
      │                            │
      └──> axes                    └──> workbenches, fishing rods

Mining ──> Smithing ──> bars, weapons, armor, rings
   │            │
   └──> pickaxes└──> anvils

Hunting ──> Crafting ──> leather, leather armor
Foraging ──> Alchemy ──> potions, arcane runes
Mining ──> Runecrafting ──> elemental and arcane runes
Thieving ──> GP, cloth, rings, and rare trinkets
Fishing  ──> Cooking ──> meals
Farming  ──> Cooking ──> bread, stew, pie
      └───> Ranching ──> eggs, milk, wool, feed
Crafting ──> arrows ──> Ranged combat
Alchemy  ──> runes  ──> Magic combat
Combat ──> bones ──> Prayer offerings ──> combat blessings
Combat ──> Slayer contracts ──> points ──> Slayer Signet
```

### Active skills and focus slots

- Start with **one active focus slot**.
- Reach **total level 50** to unlock a second slot.
- The second slot runs at **75% speed**.
- **Repeat** and **Queue** are available per slot.
- **Combat uses focus slot 1**. Slot 2 can keep skilling while you fight.
- Farming and Ranching run passively without using a focus slot.

### Passive skills

- **Farming** has three plots. Buy seeds, plant, wait on real time, harvest produce plus a seed.
- **Ranching** has two pens. Buy animals, keep wheat in the trough, and collect eggs, milk, or wool automatically.
- Both continue offline. If feed runs out, animals wait at the trough and are never lost.

### Combat

- **The Old Meadow**: Field Rat, Wild Chicken, Stray Cow, Goblin Scavenger.
- **Rat Warren**: a three-wave dungeon ending with the Goblin Chief.
- **Whispering Fen**: Bog Lurkers, Fen Witches, and Drowned Knights, plus the **Sunken Chapel** dungeon.
- **Emberfall**: Ash Golems, Cinder Wyrms, and the Ember Knight, plus the **Emberdeep** dungeon.
- Five combat styles:
  - Accurate → Attack XP
  - Aggressive → Strength XP
  - Defensive → Defence XP
  - Ranged → Ranged XP, consumes arrows
  - Magic → Magic XP, consumes arcane runes
- Damage also trains Hitpoints.
- Equipment slots: weapon, body, ring.
- Bows and staves require ammunition. Arrows are crafted; runes are made with Alchemy or Runecrafting.
- Choose food and an auto-eat threshold. Food is consumed automatically when HP is low.
- Death stops combat, returns you to the village, and **loses no items**.
- Offline combat reports kills, damage, XP, GP, loot, deaths, and dungeon completion.

### Prayer

- Prayer is trained by **meditating** or offering bones at a shrine.
- Offerings restore **prayer points**; the maximum grows with your Prayer level.
- Activate one blessing in the **Combat → Prayer** tab:
  - **Steady Hand** — +10% accuracy
  - **Iron Resolve** — +10% max hit
  - **Still Water** — +10% evasion
  - **Hearth Ward** — +10% damage reduction
- Prayers drain **1 point every 8 seconds** while combat is running and end automatically at zero.
- Bones, big bones, and dragon bones come from combat and feed the Prayer chain.

### Slayer

- The **Slayer** panel offers contracts for unlocked monsters.
- Each contract lists a kill count, bonus XP, and Slayer points.
- Kills of the assigned target grant **+20% combat XP**, plus Slayer XP per kill.
- Completing a contract pays bonus Slayer XP and points.
- Spend points on the **Slayer Signet**, a ring with +5 attack, +5 strength, and +4 defence.
- Contracts keep progressing in offline combat.

### Runecrafting and Thieving

- **Runecrafting** turns rune essence and stone into air, water, earth, fire, nature, cosmic, and arcane runes.
- Rune essence comes from the **Rune Essence Seam** mining action and from fen and ember monsters.
- **Thieving** actions pay GP directly, with rare stolen items and a five-step tool ladder.

### Mastery pool perks

The per-skill mastery pool now unlocks automatic perks:

| Pool level | Perk |
|---|---|
| 10 | +2% skill XP |
| 25 | +3% action speed |
| 50 | +5% mastery XP |
| 75 | +10% rare drop chance |
| 99 | +5% XP and +5% action speed |

Perks apply online and offline and are shown in each skill's **Mastery** tab.

### Cultivation

**Cultivation** is a discipline that supports both production trees. Train it with one of two deliberate actions:

- **Breath Practice** — trains Cultivation and earns **Breath insight** for Gathering.
- **Inner Alchemy** — unlocks at Cultivation 10 and earns **Inner Alchemy insight** for Artisan.

Each branch has six permanent insights, unlocked at Cultivation levels 1–80:

- **Breath** covers rare drops, double gathering output, gathering speed, mastery XP, offline progress, and gathering XP.
- **Inner Alchemy** covers artisan speed, input preservation, double crafted output, mastery XP, offline progress, and artisan XP.

Insights are bought with branch insight in the **Cultivation → Insights** tab. The **Modifiers** strip above every action table shows the combined tool, mastery, and cultivation multipliers so it is clear where speed, XP, and yield are coming from.

### Mastery

Every skilling action has its own **mastery level 1–99**:

- Completing an action grants mastery XP to that action and to the skill's mastery pool.
- Each mastery level grants **+0.2% XP** for that action, up to +19.6% at mastery 99.
- The **Mastery** tab shows per-action progress and the pool total.
- Mastery XP is earned online and offline.

### Journal

The **Journal** records:

- **119 items** discovered, with silhouettes for unknown entries
- **11 monsters** encountered
- Item category, value, healing, and descriptions
- Monster stats and drop tables
- Collection progress with no time limits

### Content and systems

- **23 skills**
- **105 actions and recipes**
- **119 item types**
- **46 skilling upgrades**
- **11 monsters** across **4 combat areas**
- **Bank** with 150 slots, search, filters, sell controls, and "used in" hints
- **Level 1–99** on the shared 13,034,431 XP curve
- **Offline progress** capped at 24 hours with multi-slot, passive, combat, mastery, and GP summaries
- **v7 save format** with automatic migration from v1–v6 saves
- **Responsive dashboard UI**
- **Lofi music player** in the top bar with a local, CC0 playlist
- **Installable PWA** with an offline app shell, app icons, and an update banner
- **Valley home dashboard** with active work, progress, passive status, and recent journal entries
- **Pixel action scenes** for Woodcutting, Mining, and Smithing in the activity panel
- **64 engine tests** and a headless balance simulator

Not in this phase: Astrology, Agility, Summoning, Township, Cartography, and Archaeology.

---

## Home dashboard

Stillvale opens on **Home**, not on a skill page. The dashboard is a quick read on the valley:

- A short introduction and quick links into the bank, journal, or current work.
- **Current work** shows every running focus slot with progress, session XP, cycles, repeat/queue state, and combat HP.
- **At a glance** shows gold, total level, focus slots, bank usage, collection progress, valley time, and completed actions.
- **Passive progress** shows ready crops and active pens.
- **Journal** shows the latest entries without opening the full log.

The brand in the top-left and the **Home** entry in the sidebar both return here. Starting an action from Home keeps you on Home; opening a skill page still switches to that skill.

---

## Action scenes

The active activity slot shows a small pixel-art scene for the three launch scenes:

- **Woodcutting** — tree and axe
- **Mining** — rock seam and pick
- **Smithing** — anvil and hammer

Each scene is a 24×24, five-frame sprite sheet in `public/pixel/`, drawn at 2× size with `image-rendering: pixelated`. The loop runs while the action is active, and a short impact flash plays whenever a cycle completes. Scenes are decorative, marked `aria-hidden`, and fall back to a static frame under reduced motion. Other skills keep their normal action glyph until their scenes are added.

Source SVGs live in `art/pixel/`; the shipped PNG sprite sheets are in `public/pixel/`.

---

## Run it locally

Requirements: Node.js 20+ (tested on Node 24) and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

### Production build

```bash
npm run build
npm run preview
```

The static site is written to `dist/`.

### Tests

```bash
npm test
```

### Balance simulator

Runs the real engine headlessly:

```bash
npm run sim -- --action oak_tree --hours 24 --tool bronze_axe
npm run sim -- --action smelt_bronze --hours 2 --stock 10000
npm run sim -- --action shallow_pool --hours 2
npm run sim -- --action saw_oak_planks --hours 2 --stock 10000
```

Useful for checking XP/hour, items/hour, input consumption, and time-to-level before adding content.

---

## Install as an app

Production builds include a web app manifest, app icons, and a service worker, so Stillvale can be installed as a standalone app from a supported browser.

- An **Install Stillvale** button appears in the top toolbar and in **Settings → Install & offline** when the browser offers an install prompt.
- The installed app uses its own window, home-screen icon, and theme color.
- The game shell and hashed assets are cached for offline play after the first online load.
- Music files are intentionally **not** precached; they stream when you have a connection.
- When a new build is deployed, an in-app **Reload update** banner appears. The service worker uses network-first navigation so a refresh picks up the new `index.html`.
- `public/sw.js` is served with `Cache-Control: no-cache` via `public/_headers`; bump `CACHE_NAME` in that file when you want to force a clean shell cache.
- On nginx, add `location = /sw.js { add_header Cache-Control "no-cache"; }` so updates are detected promptly. Keep the hashed `/assets/` files on their long immutable cache.
- Manifest paths are relative, and registration uses Vite's `BASE_URL`, so the PWA also works when deployed under a subpath.

Dev mode does not register a service worker; use `npm run build && npm run preview` to test install and offline behavior.

---

## Music player

The top toolbar has a small lofi player next to **Save**: play/pause, next track, the current title, and an equalizer that animates only while music is playing. Playback always starts from a click, so it respects browser autoplay rules, and the default volume is low.

### Adding or replacing songs

1. Put an MP3 file in `public/music/`. Files in `public/` are served from the site root, so `public/music/rain.mp3` becomes `/music/rain.mp3`.
2. Open `src/content/music.ts` and add an entry to `MUSIC_TRACKS`:

```ts
{
  id: "rain",
  title: "Rain on the Window",
  artist: "Your Artist",
  file: "rain.mp3",
  license: "CC0 1.0",
  sourceUrl: "https://example.com/where-you-found-it",
},
```

3. Save and reload. The player picks up the new list automatically.

The `id` must be unique and `file` must match the filename exactly, including case. Tracks play in list order and loop back to the first song after the last one. For a remotely hosted file, use `src: "https://…/track.mp3"` instead of `file`; the `file` field is ignored when `src` is present.

`getTrackSrc()` uses Vite's `BASE_URL`, so the same playlist works when the game is deployed under a subpath such as GitHub Pages.

### Bundled tracks

The four bundled songs are by **HoliznaCC0** from the *Public Domain Lofi* album on the [Free Music Archive](https://freemusicarchive.org/music/holiznacc0/public-domain-lofi) and are released under **CC0 1.0**. They are stored locally in `public/music/`, so the player does not depend on a third-party stream. In the installed PWA they stream when online rather than being precached. Attribution is not required for CC0, but the source and license are kept in `src/content/music.ts` and shown in the player tooltip.

Only add music you have the right to distribute. Check each track's license before committing it.

---

## Deploying to a web server

Stillvale is a static single-page app. No backend is required.

### Cloudflare Pages (recommended)

1. Push the project to a Git repository.
2. Create a Cloudflare Pages project.
3. Build command: `npm run build`
4. Build output directory: `dist`
5. Deploy.

`public/_headers` adds long-lived caching for hashed assets and no-cache for `index.html`.

### Netlify / Vercel

- Build command: `npm run build`
- Publish/output directory: `dist`

### GitHub Pages

Set Vite's `base` to the repository path in `vite.config.ts`, then publish `dist` with your preferred GitHub Pages action. If the site is served from a subpath, `base: "/<repo-name>/"` is required.

### Later: cloud saves

The game is local-first. Add accounts or cloud saves only after the single-player loop is fun. The save is plain JSON, so a simple API that stores a blob is enough.

---

## Project structure

```
src/
  engine/
    content.ts      # 23 skills, 105 actions, 119 items, 46 upgrades, monsters, crops, animals
    engine.ts       # game state, slots, queues, passives, combat, mastery, cultivation, offline simulation
    formulas.ts     # XP curve, level lookup, formatting, equipment, modifiers
    save.ts         # v1–v7 validation, migration, backups
    types.ts        # shared engine types
  content/
    music.ts        # lofi playlist manifest and source paths
    pixelScenes.ts  # skill-to-pixel-scene mapping
  store/
    gameStore.ts    # Zustand store and UI commands
    pwaStore.ts     # install prompt, offline, and update state
  ui/
    App.tsx
    TopBar.tsx
    HomeView.tsx
    MusicPlayer.tsx
    PwaManager.tsx  # service worker registration and update banner
    Sidebar.tsx
    SkillView.tsx
    BankView.tsx
    FarmingView.tsx
    RanchingView.tsx
    CombatView.tsx
    SlayerView.tsx
    JournalView.tsx
    ActivityPanel.tsx
    LogPanel.tsx
    OfflineModal.tsx
    SettingsModal.tsx
    skillIcons.ts
    components/
      PixelActionScene.tsx
  styles.css
tests/
  engine.test.ts
scripts/
  simulate.ts
public/
  manifest.webmanifest
  sw.js
  icons/
    icon-192.png
    icon-512.png
    icon-maskable-512.png
    apple-touch-icon.png
  pixel/
    tree.png
    rock.png
    anvil.png
art/
  pixel/
    tree.svg
    rock.svg
    anvil.svg
```

The engine has no React imports and no DOM access. The UI sends commands and reads snapshots. Save data stores raw XP, inventory, equipment, activity slots, plots, pens, queues, combat state, prayer points, Slayer contracts, mastery, and collection discoveries.

See [PLAN.md](./PLAN.md) for the wider skill roster, roadmap, and risks.

---

## Controls

- **Home** opens the valley dashboard; the Stillvale brand also returns home.
- Click a skill in the left sidebar to open it.
- Attack, Strength, Defence, Hitpoints, Ranged, and Magic open the **Combat** panel.
- **Prayer** opens its offerings; activate blessings in **Combat → Prayer**.
- **Slayer** opens the contract and reward panel.
- **Cultivation** opens training actions; spend insight in its **Insights** tab.
- Start active skills from the Actions/Recipes table or the slot quick-start buttons.
- Use **Repeat** and **Queue** on each active slot.
- Farming and Ranching have their own plots/pens panels.
- Choose a combat style, food, and ammo in the Combat panel.
- Manage gear in **Equipment** and check progress in **Skills**.
- Sell surplus in the Bank view.
- Check discoveries in the **Journal**.
- Use the Save button or wait for the 15-second autosave.
- Play, pause, or skip lofi tracks with the player next to **Save**.
- Settings → Export save for a portable JSON backup.
- Install Stillvale from the toolbar install button or **Settings → Install & offline**.

---

## Save data

- Current key: `stillvale.save.v7` in localStorage.
- v1–v6 saves migrate automatically on first load.
- Two rotating backups are kept for the current save.
- On load, the game validates the save, clamps impossible values, and simulates offline time.
- Offline progress is immediately re-saved after the welcome-back report so a quick refresh cannot double the rewards.
- If the primary save is malformed, the game tries the backups and then starts a fresh valley.
- Imported/exported saves are plain JSON.

---

## Credits

- UI icons: [Lucide](https://lucide.dev) (ISC license).
- Music: HoliznaCC0, *Public Domain Lofi* (CC0 1.0), via [Free Music Archive](https://freemusicarchive.org/music/holiznacc0/public-domain-lofi).
- Item glyphs: Unicode emoji, used as placeholders for a future icon set.
- Design inspiration: Melvor Idle by Games by Malcs. Stillvale is an original project and is not affiliated with or endorsed by Games by Malcs.
