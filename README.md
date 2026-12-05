# Stillvale

A calm, browser-based idle RPG about growing a quiet valley one skill at a time.

**Phase 5 — a wider world, mastery, and the collection journal.**

Stillvale is inspired by the shape of Melvor Idle: dense dashboard UI, active skill slots, levels and XP, a bank, upgrades, and progress that continues while you are away. All setting, names, text, and data in this build are original.

---

## What is in this build

### Eighteen live skills

| Category | Skills |
|---|---|
| **Gathering** | Woodcutting, Mining, Fishing, Hunting, Foraging |
| **Artisan** | Woodworking, Smithing, Crafting, Cooking, Alchemy |
| **Passive** | Farming, Ranching |
| **Combat** | Attack, Strength, Defence, Hitpoints, Ranged, Magic |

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
Fishing  ──> Cooking ──> meals
Farming  ──> Cooking ──> bread, stew, pie
      └───> Ranching ──> eggs, milk, wool, feed
Crafting ──> arrows ──> Ranged combat
Alchemy  ──> runes  ──> Magic combat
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
- Five combat styles:
  - Accurate → Attack XP
  - Aggressive → Strength XP
  - Defensive → Defence XP
  - Ranged → Ranged XP, consumes arrows
  - Magic → Magic XP, consumes arcane runes
- Damage also trains Hitpoints.
- Equipment slots: weapon, body, ring.
- Bows and staves require ammunition. Arrows are crafted; runes are made with Alchemy.
- Choose food and an auto-eat threshold. Food is consumed automatically when HP is low.
- Death stops combat, returns you to the village, and **loses no items**.
- Offline combat reports kills, damage, XP, GP, loot, deaths, and dungeon completion.

### Mastery

Every skilling action has its own **mastery level 1–99**:

- Completing an action grants mastery XP to that action and to the skill's mastery pool.
- Each mastery level grants **+0.2% XP** for that action, up to +19.6% at mastery 99.
- The **Mastery** tab shows per-action progress and the pool total.
- Mastery XP is earned online and offline.

### Journal

The **Journal** records:

- **107 items** discovered, with silhouettes for unknown entries
- **5 monsters** encountered
- Item category, value, healing, and descriptions
- Monster stats and drop tables
- Collection progress with no time limits

### Content and systems

- **18 skills**
- **86 actions and recipes**
- **107 item types**
- **30 skilling upgrades**
- **5 monsters** across **2 combat areas**
- **Bank** with 150 slots, search, filters, sell controls, and "used in" hints
- **Level 1–99** on the shared 13,034,431 XP curve
- **Offline progress** capped at 24 hours with multi-slot, passive, combat, and mastery summaries
- **v5 save format** with automatic migration from v1–v4 saves
- **Responsive dashboard UI**
- **Lofi music player** in the top bar with a local, CC0 playlist
- **52 engine tests** and a headless balance simulator

Not in this phase: Runecrafting, Thieving, Astrology, Agility, Summoning, Township, Cartography, Archaeology, Prayer, and Slayer.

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

The four bundled songs are by **HoliznaCC0** from the *Public Domain Lofi* album on the [Free Music Archive](https://freemusicarchive.org/music/holiznacc0/public-domain-lofi) and are released under **CC0 1.0**. They are stored locally in `public/music/`, so the player works offline and does not depend on a third-party stream. Attribution is not required for CC0, but the source and license are kept in `src/content/music.ts` and shown in the player tooltip.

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
    content.ts      # 18 skills, 86 actions, 107 items, 30 upgrades, monsters, crops, animals
    engine.ts       # game state, slots, queues, passives, combat, mastery, offline simulation
    formulas.ts     # XP curve, level lookup, formatting, equipment
    save.ts         # v1–v5 validation, migration, backups
    types.ts        # shared engine types
  content/
    music.ts        # lofi playlist manifest and source paths
  store/
    gameStore.ts    # Zustand store and UI commands
  ui/
    App.tsx
    TopBar.tsx
    MusicPlayer.tsx
    Sidebar.tsx
    SkillView.tsx
    BankView.tsx
    FarmingView.tsx
    RanchingView.tsx
    CombatView.tsx
    JournalView.tsx
    ActivityPanel.tsx
    LogPanel.tsx
    OfflineModal.tsx
    SettingsModal.tsx
    skillIcons.ts
    components/
  styles.css
tests/
  engine.test.ts
scripts/
  simulate.ts
```

The engine has no React imports and no DOM access. The UI sends commands and reads snapshots. Save data stores raw XP, inventory, equipment, activity slots, plots, pens, queues, combat state, mastery, and collection discoveries.

See [PLAN.md](./PLAN.md) for the wider skill roster, roadmap, and risks.

---

## Controls

- Click a skill in the left sidebar to open it.
- Attack, Strength, Defence, Hitpoints, Ranged, and Magic open the **Combat** panel.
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

---

## Save data

- Current key: `stillvale.save.v5` in localStorage.
- v1, v2, v3, and v4 saves migrate automatically on first load.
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
