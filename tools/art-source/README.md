# Painted scenery plates (optional)

Drop hand-painted or AI-generated background plates here and `npm run art` will
use them automatically instead of the procedural fallback. Plates are
cover-cropped to the target size, so author them at (or above) the base size
below. PNG with no transparency for skies/ridges; transparency is fine for
foreground pieces.

Nothing here is required — every path has a procedural fallback.

## Per-biome (biome ids: meadow, pine, rock, snow, needles, crown)

| File                        | Base size | Use                          |
| --------------------------- | --------- | ---------------------------- |
| `biomes/<id>/sky.png`       | 360×640   | Sky + horizon gradient       |
| `biomes/<id>/ridge-far.png` | 720×1400  | Far mountain silhouette      |
| `biomes/<id>/ridge-near.png`| 720×1400  | Near mountain silhouette     |

Ridge plates should have the mountain mass anchored to the bottom of the frame;
the game parallax-scrolls them and the lower area is drawn over.

## Shared

| File                 | Base size | Use                              |
| -------------------- | --------- | -------------------------------- |
| `shared/clouds.png`  | 760×430   | Cloud bank sprite                |
| `shared/treeline.png`| 760×360   | Pine treeline frame              |
| `shared/hills.png`   | 760×460   | Foreground rolling hills         |
| `shared/sun.png`     | 128×128   | Sun glow                         |
| `shared/ground.png`  | 720×600   | Near-camp ground terrain strip   |

## Notes

- Gameplay sprites (goats, gear, ledges, flags, fires, cage, cache) stay
  procedural so anchors and alpha stay exact. This folder is for static
  backdrop art only.
- Keep source files here, not in `public/art/`: the generator wipes
  `public/art/` on every run.
