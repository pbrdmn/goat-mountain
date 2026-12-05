# 🐐⛰️ Goat Mountain

An endless, slingshot-powered climb up a procedural mountain. Built as an installable,
offline-capable web game with Phaser 3 + TypeScript + Vite.

**Live site:** <https://goat-mountain.netlify.app> (once the repo is connected to Netlify)

## The loop

Pull the goat back like a slingshot, release, and try to land on the next ledge.
The higher you climb, the harsher the mountain gets: grass gives way to pine, rock,
snow, and the thin air of the Needles.

- **Hold & drag** anywhere to compress the goat. The world freezes while you aim.
- **Release** to launch. Pull down to launch up; pull down-left to launch up-right.
- **Tap as you land** for a PERFECT landing: no skid, a small heal, and Flow.
- Missing a ledge hurts. Longer falls hurt a lot more. Camps restore you fully.
- Reach a **camp** at a biome boundary to save your run, heal, and swap gear.
- Find **caches of biome gear** (Head, Feet, Back) and match 2 or 3 pieces for set
  bonuses. Gear is permanent and auto-equips with a set-break guardrail.
- Find **goats trapped in cages**. Landing on the ledge shatters the cage, the freed
  goat leaps down the mountain, and it becomes selectable at Base Camp. Each goat's
  launch power and hoof-grip change how the climb feels.

## Current build (v0.2.0)

Implemented:

- Slingshot aiming with a short, readable trajectory preview
- Time-freeze while aiming (camps, crumbling ledges, and moving ledges all pause)
- Auto-landing + optional tap-timed perfect landings (heal + Flow streak)
- Fall damage scaled by fall distance, health, wipeouts, and one-use fall saves
- Deterministic, always-reachable procedural ledges
- Six-biome ladder with a longer 4,400 m climb to The Crown and a per-biome
  difficulty ramp
- Ledge types: normal, crumbling, moving, icy, camp, rescue, cache
- Camps as save points with a **Rest / Loadout / Continue** menu
- Six biome gear sets (Head, Feet, Back), found in world caches:
  - auto-equip with a set-bonus guardrail
  - 2-piece and 3-piece bonuses
  - loadout swapping at Base Camp and at camps
- **Wind** in the higher biomes, with HUD indicator and Timber-set resistance
- **Hold-to-glide** via the Cloud 3-piece set
- Six goats with power/grip differences; rescue Pip, Boulder, Nimbus, Zephyr, Ibex
  from cages (the cage collapses, the freed goat leaps down the mountain, and the
  ledge keeps a freed marker on later runs)
- Base Camp roster with goat selection, gear summary, and save reset
- Generated WebAudio ambience and SFX (no audio assets)
- PWA: installable, offline after first load, portrait standalone display
- Fixed button and goat-chip hit areas so the full control is tappable
- Windowed ledge rendering so high camps only draw ledges near the camera

Next up:

- Visual/audio pass: goat animation, gear worn on the goat, richer ledges and
  backgrounds, UI cards/icons, ambience and music
- Wall-kick / chimney traversal for the Needles, plus goat signature abilities
- Daily seed / leaderboards and a local records screen
- Accessibility, install/update prompts, and automated tests/CI

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build locally
npm run typecheck
```

Requires Node 22+.

## Deploy

The repo is ready for Netlify:

- `netlify.toml` sets the build command (`npm run build`), publish dir (`dist`),
  SPA fallback, and cache headers for hashed assets, `sw.js`, and the manifest.
- Connect the GitHub repo in Netlify. Pull requests get deploy previews; `main`
  deploys to <https://goat-mountain.netlify.app>.
- The PWA works offline after the first visit. On iOS, use **Add to Home Screen**
  (Safari's offline requirement).

## Controls & accessibility

- One pointer / one thumb. Drag anywhere; the goat is the anchor, so your finger
  doesn't cover the landing.
- The world freezes while aiming, so crumble chains are planning puzzles, not
  reflex tests.
- Tapping the landing within the generous catch window is optional on easy ledges
  and important on ice/narrow ledges.
- Sound can be muted from the bottom-right of the menu or in the climb HUD.

## Dev shortcuts

Only active with `?debug=1`:

- `?debug=1&camp=1` — start on the first camp (Pine Ridge, ~200 m)
- `?debug=1&camp=3` — start in the Frostline camp
- `?debug=1&camp=5` — start at The Crown camp
- The page exposes `window.__goat` with `state()`, `teleport(m)`, `toType(type)`,
  `rescueGoat(id)`, `openCamp(index)`, `hurt(n)`, and `kill()` for testing.

## Project shape

```
src/
  game/
    constants.ts          world scale, launch tuning, fall damage
    data/                 biomes, goats, gear
    objects/              Goat, Backdrop, cache marker, rescue cage, ledge drawing
    scenes/               Boot, BaseCamp, Climb
    systems/              LedgeGenerator, SaveData, Modifiers
    ui/                   HUD, buttons, LoadoutPanel
    util/                 RNG, ballistics, WebAudio synth
  main.ts                 Phaser bootstrap
public/                   icons, favicon
netlify.toml
```

The mountain is generated from a seed + deterministic PRNG, so a camp checkpoint
can regenerate the exact same route above you without storing every ledge.

## Built with

[Phaser 3](https://phaser.io/) · TypeScript · Vite · vite-plugin-pwa
