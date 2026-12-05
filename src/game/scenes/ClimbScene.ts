import Phaser from 'phaser';
import {
  CAMERA_ANCHOR,
  FIXED_DT,
  GAME_HEIGHT,
  GAME_WIDTH,
  GRAVITY,
  MAX_HEALTH,
  MAX_LAUNCH_SPEED,
  MAX_PULL,
  MIN_PULL,
  PERFECT_HEAL,
  PERFECT_WINDOW_MS,
  PPM,
  SAFE_FALL_M,
  WORLD_LEFT,
  WORLD_RIGHT,
} from '../constants';
import { BIOMES, biomeAtAltitude, biomeIndexAtAltitude, nextCampAltitude } from '../data/biomes';
import { DEFAULT_GOAT, GOAT_BY_ID, type GoatDef } from '../data/goats';
import { Backdrop } from '../objects/Backdrop';
import { Goat } from '../objects/Goat';
import { createLedgeView } from '../objects/ledgeView';
import { createRescueCage, type RescueCage } from '../objects/rescueCage';
import { LedgeGenerator } from '../systems/LedgeGenerator';
import { SaveData, type SaveState } from '../systems/SaveData';
import type { LedgeDef } from '../types';
import { makeButton } from '../ui/Button';
import { Hud } from '../ui/Hud';
import { sfx } from '../util/audio';

interface ClimbData {
  mode?: 'new' | 'continue';
  seed?: number;
}

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const hex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

export default class ClimbScene extends Phaser.Scene {
  private save!: SaveState;
  private seed = 0;
  private startCampIndex = 0;
  private fromCamp = false;

  private gen!: LedgeGenerator;
  private ledgeViews = new Map<number, Phaser.GameObjects.Graphics>();

  private backdrop!: Backdrop;
  private goat!: Goat;
  private hud!: Hud;
  private aimGfx!: Phaser.GameObjects.Graphics;
  private trailGfx!: Phaser.GameObjects.Graphics;
  private focusGfx!: Phaser.GameObjects.Rectangle;

  private biomeId = '';
  private health = MAX_HEALTH;
  private flow = 0;
  private perfectsThisRun = 0;
  private bestAltitude = 0;
  private currentLedge: LedgeDef | null = null;

  private accumulator = 0;
  private realTime = 0;
  private frozen = false;
  private aiming = false;
  private pointerDown = false;
  private aimStartX = 0;
  private aimStartY = 0;
  private pullX = 0;
  private pullY = 0;
  private pointerX = 0;
  private pointerY = 0;

  private lastTapAt = -999999;
  private landedAt = -999999;
  private perfectAwarded = false;

  private fallApexY = 0;
  private trailPoints: Array<{ x: number; y: number }> = [];
  private trailTimer = 0;
  private simTime = 0;
  private slideVx = 0;

  private overlayOpen = false;
  private overlay?: Phaser.GameObjects.Container;
  private campTriggerAt = -1;
  private campLedge: LedgeDef | null = null;
  private rescueCinematic = false;
  private rescueCages = new Map<number, RescueCage>();
  private selectedGoat: GoatDef = DEFAULT_GOAT;

  private gameOver = false;
  private firstLaunch = false;
  private audioReady = false;
  private lastBestSave = 0;
  private camY = 0;

  constructor() {
    super('ClimbScene');
  }

  init(data: ClimbData): void {
    this.save = SaveData.load();
    this.health = MAX_HEALTH;
    this.flow = 0;
    this.perfectsThisRun = 0;
    this.currentLedge = null;
    this.accumulator = 0;
    this.realTime = 0;
    this.frozen = false;
    this.aiming = false;
    this.pointerDown = false;
    this.pullX = 0;
    this.pullY = 0;
    this.pointerX = 0;
    this.pointerY = 0;
    this.lastTapAt = -999999;
    this.landedAt = -999999;
    this.perfectAwarded = false;
    this.fallApexY = 0;
    this.trailPoints = [];
    this.trailTimer = 0;
    this.simTime = 0;
    this.slideVx = 0;
    this.overlayOpen = false;
    this.overlay = undefined;
    this.campTriggerAt = -1;
    this.campLedge = null;
    this.rescueCinematic = false;
    this.rescueCages = new Map();
    this.selectedGoat = DEFAULT_GOAT;
    this.gameOver = false;
    this.firstLaunch = false;
    this.audioReady = false;
    this.lastBestSave = 0;
    this.camY = 0;
    this.ledgeViews = new Map();
    this.biomeId = '';
    this.startCampIndex = 0;
    this.fromCamp = false;

    const cp = this.save.checkpoint;
    const canContinue =
      !!cp && Number.isFinite(cp.campIndex) && cp.campIndex >= 1 && cp.campIndex < BIOMES.length;

    if (data.mode === 'continue' && canContinue) {
      this.seed = this.save.seed;
      this.startCampIndex = cp!.campIndex;
      this.fromCamp = true;
    } else {
      this.seed = data.seed ?? SaveData.newSeed();
      this.save.seed = this.seed;
      this.save.checkpoint = null;
      SaveData.write(this.save);

      // Dev shortcut: /?debug=1&camp=3 drops you at a camp for testing.
      const params = new URLSearchParams(window.location.search);
      if (params.has('debug')) {
        const campParam = Number(params.get('camp'));
        if (Number.isFinite(campParam) && campParam >= 1 && campParam < BIOMES.length) {
          this.startCampIndex = Math.floor(campParam);
          this.fromCamp = true;
        }
      }
    }

    this.bestAltitude = this.save.bestAltitude;
  }

  create(): void {
    const start = this.resolveStartLedge();
    this.gen.ensureAhead(start.topY);
    this.selectedGoat = GOAT_BY_ID[this.save.goatId] ?? DEFAULT_GOAT;

    this.backdrop = new Backdrop(this, biomeAtAltitude(-start.topY / PPM));

    this.trailGfx = this.add.graphics().setDepth(8);
    this.aimGfx = this.add.graphics().setDepth(20);
    this.focusGfx = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0a1a2a, 0)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(900);

    this.goat = new Goat(this, start.x, start.topY, this.selectedGoat.scarf);
    this.goat.grounded = true;
    this.currentLedge = start;
    this.fallApexY = start.topY;

    this.hud = new Hud(this, this.save.sound);
    this.hud.setBiome(biomeAtAltitude(-start.topY / PPM).name);
    this.hud.setHealth(this.health);
    this.hud.onToggleSound = () => {
      this.save.sound = !this.save.sound;
      SaveData.write(this.save);
      sfx.unlock();
      sfx.setEnabled(this.save.sound);
      if (this.save.sound) sfx.click();
      return this.save.sound;
    };

    this.biomeId = biomeAtAltitude(-start.topY / PPM).id;

    this.camY = start.topY - GAME_HEIGHT * CAMERA_ANCHOR;
    this.cameras.main.scrollX = 0;
    this.cameras.main.scrollY = this.camY;
    this.cameras.main.fadeIn(220, 11, 17, 24);

    this.syncRescueCages();
    this.syncVisibleLedges();

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointerupoutside', this.onPointerUp, this);
    document.addEventListener('visibilitychange', this.onVisibility);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);

    if (this.fromCamp) {
      const alt = Math.round(-start.topY / PPM);
      this.save.checkpoint = {
        campIndex: this.startCampIndex,
        altitude: alt,
        biomeIndex: biomeIndexAtAltitude(alt),
      };
      this.save.bestAltitude = Math.max(this.save.bestAltitude, alt);
      SaveData.write(this.save);
      this.bestAltitude = Math.max(this.bestAltitude, alt);
      this.time.delayedCall(450, () =>
        this.hud.showBanner('RESUMED', `Camp · ${alt} m`)
      );
    }

    this.time.delayedCall(650, () => {
      if (!this.gameOver && !this.overlayOpen) {
        this.hud.showHint('HOLD & DRAG to pull back  ·  RELEASE to launch');
      }
    });

    if (new URLSearchParams(window.location.search).has('debug')) {
      this.installDebugHook();
    }
  }

  /** Dev-only helpers used by the screenshot harness. */
  private installDebugHook(): void {
    const scene = this;
    (window as unknown as Record<string, unknown>).__goat = {
      state: () => ({
        x: scene.goat.x,
        y: scene.goat.y,
        vx: scene.goat.vx,
        vy: scene.goat.vy,
        grounded: scene.goat.grounded,
        altitude: scene.altitude(),
        health: scene.health,
        flow: scene.flow,
        aiming: scene.aiming,
        frozen: scene.frozen,
        gameOver: scene.gameOver,
        overlayOpen: scene.overlayOpen,
        rescueCinematic: scene.rescueCinematic,
        biome: scene.biomeId,
        ledges: scene.gen.ledges.length,
        viewCount: scene.ledgeViews.size,
        fps: Math.round(scene.game.loop.actualFps),
        camY: scene.cameras.main.scrollY,
        goat: scene.selectedGoat.id,
        rescued: [...scene.save.rescued],
        checkpoint: scene.save.checkpoint,
      }),
      openCamp: (index: number) => {
        const camp = scene.gen.findCamp(index);
        if (!camp) return false;
        scene.goat.x = camp.x;
        scene.goat.y = camp.topY;
        scene.goat.grounded = true;
        scene.goat.vx = 0;
        scene.goat.vy = 0;
        scene.currentLedge = camp;
        scene.fallApexY = camp.topY;
        scene.camY = camp.topY - GAME_HEIGHT * CAMERA_ANCHOR;
        scene.cameras.main.scrollY = scene.camY;
        camp.campUsed = false;
        scene.registerCamp(camp);
        scene.openCampOverlay(camp);
        return true;
      },
      teleport: (altM: number) => {
        scene.gen.ensureAhead(-altM * PPM);
        let best: LedgeDef | null = null;
        for (const l of scene.gen.ledges) {
          if (l.broken) continue;
          if (-l.topY / PPM > altM + 0.5) continue;
          if (!best || l.topY < best.topY) best = l;
        }
        if (!best) return false;
        scene.goat.x = best.x;
        scene.goat.y = best.topY;
        scene.goat.grounded = true;
        scene.goat.vx = 0;
        scene.goat.vy = 0;
        scene.currentLedge = best;
        scene.fallApexY = best.topY;
        scene.camY = best.topY - GAME_HEIGHT * CAMERA_ANCHOR;
        scene.cameras.main.scrollY = scene.camY;
        return true;
      },
      fall: () => {
        scene.goat.y += 14;
        scene.goat.grounded = false;
        scene.goat.vx = 0;
        scene.goat.vy = 120;
        scene.currentLedge = null;
        scene.fallApexY = scene.goat.y;
      },
      hurt: (amount: number) => {
        scene.health = Math.max(0, scene.health - amount);
        scene.hud.setHealth(scene.health);
      },
      toType: (type: string) => {
        let best: LedgeDef | null = null;
        for (const l of scene.gen.ledges) {
          if (l.type !== type || l.broken) continue;
          if (!best || l.topY < best.topY) best = l;
        }
        if (!best) return false;
        scene.goat.x = best.x;
        scene.goat.y = best.topY;
        scene.goat.grounded = true;
        scene.goat.vx = 0;
        scene.goat.vy = 0;
        scene.currentLedge = best;
        scene.fallApexY = best.topY;
        scene.camY = best.topY - GAME_HEIGHT * CAMERA_ANCHOR;
        scene.cameras.main.scrollY = scene.camY;
        if (type === 'crumbly') best.crumbleT = 0.65;
        if (type === 'rescue') {
          scene.registerRescue(best);
        }
        return true;
      },
      rescueGoat: (id: string) => {
        const l = scene.gen.ledges.find((x) => x.rescueId === id && !x.broken);
        if (!l) return false;
        scene.goat.x = l.x;
        scene.goat.y = l.topY;
        scene.goat.grounded = true;
        scene.goat.vx = 0;
        scene.goat.vy = 0;
        scene.currentLedge = l;
        scene.fallApexY = l.topY;
        scene.camY = l.topY - GAME_HEIGHT * CAMERA_ANCHOR;
        scene.cameras.main.scrollY = scene.camY;
        scene.registerRescue(l);
        return true;
      },
      toRescue: (id: string) => {
        const l = scene.gen.ledges.find((x) => x.rescueId === id && !x.broken);
        if (!l) return false;
        scene.goat.x = l.x;
        scene.goat.y = l.topY;
        scene.goat.grounded = true;
        scene.goat.vx = 0;
        scene.goat.vy = 0;
        scene.currentLedge = l;
        scene.fallApexY = l.topY;
        scene.camY = l.topY - GAME_HEIGHT * CAMERA_ANCHOR;
        scene.cameras.main.scrollY = scene.camY;
        return true;
      },
      kill: () => scene.die(),
    };
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.realTime += dt;

    const alt = this.altitude();
    if (alt > this.bestAltitude) this.bestAltitude = alt;
    this.trackBest(alt);

    const biome = biomeAtAltitude(alt);
    if (biome.id !== this.biomeId) {
      this.biomeId = biome.id;
      this.backdrop.setBiome(biome);
      this.hud.setBiome(biome.name);
      this.hud.showBanner(biome.name, this.biomeSubtitle(biome.id));
      sfx.setAmbient(biome.ambient);
    }

    this.hud.setAltitude(alt, this.bestAltitude);
    this.hud.setHealth(this.health);
    this.hud.setFlow(this.flow);
    this.updateCampText(alt);

    if (!this.frozen && !this.overlayOpen && !this.gameOver) {
      this.accumulator += dt;
      let guard = 0;
      while (this.accumulator >= FIXED_DT && guard < 8) {
        this.step(FIXED_DT);
        this.accumulator -= FIXED_DT;
        guard += 1;
      }
    }

    if (!this.gameOver) {
      this.goat.update(dt, this.aiming);
    }

    let targetCam = this.goat.y - GAME_HEIGHT * CAMERA_ANCHOR;
    if (this.aiming) targetCam -= Math.max(0, this.pullY) * 0.26;
    this.camY = Phaser.Math.Linear(this.camY, targetCam, 1 - Math.pow(0.0012, dt));
    this.cameras.main.scrollY = this.camY;

    this.backdrop.update(dt, this.cameras.main.scrollY);

    if (this.aiming) this.drawAim();
    else this.aimGfx.clear();

    this.drawTrail();

    const before = this.gen.ledges.length;
    this.gen.ensureAhead(this.goat.y);
    if (this.gen.ledges.length !== before) this.syncRescueCages();
    this.syncVisibleLedges();

    this.animateCrumblyViews();

    if (
      this.campTriggerAt > 0 &&
      this.realTime >= this.campTriggerAt &&
      !this.aiming &&
      !this.overlayOpen &&
      !this.gameOver
    ) {
      this.campTriggerAt = -1;
      if (this.currentLedge === this.campLedge && this.campLedge) {
        this.openCampOverlay(this.campLedge);
      }
    }
  }

  private resolveStartLedge(): LedgeDef {
    this.gen = new LedgeGenerator(this.seed);
    let start = this.gen.startLedge;

    if (this.startCampIndex > 0) {
      const camp = this.gen.generateUntilCamp(this.startCampIndex);
      if (camp) {
        camp.campUsed = true;
        start = camp;
      }
    }

    return start;
  }

  private trackBest(alt: number): void {
    if (alt <= this.save.bestAltitude) return;
    if (this.realTime - this.lastBestSave < 1.8) return;
    this.lastBestSave = this.realTime;
    this.save.bestAltitude = Math.floor(alt);
    SaveData.write(this.save);
  }

  private altitude(): number {
    return Math.max(0, -this.goat.y / PPM);
  }

  private biomeSubtitle(id: string): string {
    switch (id) {
      case 'meadow':
        return 'the climb begins';
      case 'pine':
        return 'wind in the needles';
      case 'rock':
        return 'hold on tight';
      case 'snow':
        return 'the frostline';
      case 'needles':
        return 'the sky gets thin';
      case 'crown':
        return 'above the clouds';
      default:
        return '';
    }
  }

  private updateCampText(alt: number): void {
    const next = nextCampAltitude(alt);
    if (next === null) {
      this.hud.setCamp('THE CROWN AWAITS');
      return;
    }
    const d = Math.max(0, Math.ceil(next - alt));
    this.hud.setCamp(`NEXT CAMP · ${d} m`);
  }

  private syncRescueCages(): void {
    for (const def of this.gen.ledges) {
      if (def.type !== 'rescue' || !def.rescueId || this.rescueCages.has(def.id)) continue;
      this.rescueCages.set(
        def.id,
        createRescueCage(this, def, this.save.rescued.includes(def.rescueId))
      );
    }
  }

  /**
   * Ledge geometry lives in the generator, but Graphics views only exist near
   * the camera. At the Crown that keeps ~20 live Graphics instead of ~300.
   */
  private syncVisibleLedges(): void {
    const top = this.cameras.main.scrollY - 700;
    const bottom = this.cameras.main.scrollY + GAME_HEIGHT + 700;

    for (const def of this.gen.ledges) {
      const inRange = def.topY >= top && def.topY <= bottom;
      const view = this.ledgeViews.get(def.id);

      if (!inRange) {
        if (view) {
          this.tweens.killTweensOf(view);
          view.destroy();
          this.ledgeViews.delete(def.id);
        }
        continue;
      }

      if (def.broken) continue;
      if (!view) {
        this.ledgeViews.set(def.id, createLedgeView(this, def));
      }
    }
  }

  private animateCrumblyViews(): void {
    for (const l of this.gen.ledges) {
      if (l.type !== 'crumbly' || l.broken) continue;
      const view = this.ledgeViews.get(l.id);
      if (!view || !view.active) continue;
      if (!this.frozen && l.crumbleT !== undefined && l.crumbleT < 0.55) {
        view.x = l.x + Math.sin(this.simTime * 58) * 3.5;
      } else {
        view.x = l.x;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  private onPointerDown(
    pointer: Phaser.Input.Pointer,
    currentlyOver: Phaser.GameObjects.GameObject[]
  ): void {
    if (this.overlayOpen || this.gameOver || this.rescueCinematic) return;
    if (currentlyOver && currentlyOver.length > 0) return;

    sfx.unlock();
    if (!this.audioReady) {
      this.audioReady = true;
      sfx.setEnabled(this.save.sound);
      sfx.setAmbient(biomeAtAltitude(this.altitude()).ambient);
    }

    this.pointerX = pointer.x;
    this.pointerY = pointer.y;
    this.pointerDown = true;
    const now = performance.now();
    this.lastTapAt = now;

    if (this.goat.grounded) {
      if (
        !this.perfectAwarded &&
        now - this.landedAt <= PERFECT_WINDOW_MS &&
        this.health > 0
      ) {
        this.awardPerfect();
      }
      this.beginAim(pointer.x, pointer.y);
    }
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    this.pointerX = pointer.x;
    this.pointerY = pointer.y;
    if (!this.aiming) return;

    let dx = pointer.x - this.aimStartX;
    let dy = pointer.y - this.aimStartY;
    const len = Math.hypot(dx, dy);
    if (len > MAX_PULL) {
      dx = (dx / len) * MAX_PULL;
      dy = (dy / len) * MAX_PULL;
    }
    this.pullX = dx;
    this.pullY = dy;
    this.goat.setAimPower(Math.min(1, Math.hypot(dx, dy) / MAX_PULL));
  }

  private onPointerUp(): void {
    this.pointerDown = false;
    if (!this.aiming) return;
    const len = Math.hypot(this.pullX, this.pullY);
    if (len >= MIN_PULL) this.launch();
    else this.cancelAim();
  }

  private beginAim(x: number, y: number): void {
    if (this.overlayOpen || this.gameOver || this.rescueCinematic || !this.goat.grounded) return;
    this.aiming = true;
    this.frozen = true;
    this.accumulator = 0;
    this.aimStartX = x;
    this.aimStartY = y;
    this.pullX = 0;
    this.pullY = 0;
    this.goat.setAimPower(0);
    this.backdrop.setPaused(true);
    this.tweens.add({ targets: this.focusGfx, alpha: 0.12, duration: 180 });
  }

  private cancelAim(): void {
    if (!this.aiming) {
      this.pointerDown = false;
      return;
    }
    this.aiming = false;
    this.frozen = false;
    this.pointerDown = false;
    this.pullX = 0;
    this.pullY = 0;
    this.accumulator = 0;
    this.goat.setAimPower(0);
    this.backdrop.setPaused(false);
    this.aimGfx.clear();
    this.tweens.add({ targets: this.focusGfx, alpha: 0, duration: 150 });
  }

  private launch(): void {
    const len = Math.hypot(this.pullX, this.pullY);
    if (len < MIN_PULL) {
      this.cancelAim();
      return;
    }

    const power = Math.min(1, len / MAX_PULL);
    const speed = power * MAX_LAUNCH_SPEED * this.selectedGoat.power;
    const dirX = -this.pullX / len;
    const dirY = -this.pullY / len;

    this.goat.vx = dirX * speed;
    this.goat.vy = dirY * speed;
    this.goat.grounded = false;
    this.goat.launchPulse();
    this.fallApexY = this.goat.y;
    this.currentLedge = null;
    this.trailPoints = [];
    this.trailTimer = 0;
    this.slideVx = 0;

    this.aiming = false;
    this.frozen = false;
    this.pointerDown = false;
    this.pullX = 0;
    this.pullY = 0;
    this.accumulator = 0;
    this.goat.setAimPower(0);
    this.backdrop.setPaused(false);
    this.aimGfx.clear();
    this.tweens.add({ targets: this.focusGfx, alpha: 0, duration: 150 });

    this.campTriggerAt = -1;
    this.campLedge = null;
    this.lastTapAt = -999999;
    this.perfectAwarded = false;

    this.cameras.main.shake(130, 0.002 + power * 0.004);
    sfx.launch(power);
    this.dust(this.goat.x, this.goat.y, 0xfff3d0, 20, 160, 8);

    if (!this.firstLaunch) {
      this.firstLaunch = true;
      this.hud.hideHint();
      this.time.delayedCall(1500, () => {
        if (!this.gameOver && !this.overlayOpen) {
          this.hud.showHint('TAP just before touchdown for a PERFECT landing');
        }
      });
    }
  }

  private onVisibility = (): void => {
    if (!document.hidden) return;
    this.pointerDown = false;
    if (this.aiming) this.cancelAim();
  };

  // ---------------------------------------------------------------------------
  // Physics
  // ---------------------------------------------------------------------------

  private step(dt: number): void {
    this.simTime += dt;

    let carryX = 0;
    for (const l of this.gen.ledges) {
      if (l.type !== 'moving' || l.broken || l.baseX === undefined) continue;
      const oldX = l.x;
      l.x = l.baseX + Math.sin(this.simTime * 0.9 + (l.movePhase ?? 0)) * 44;
      const view = this.ledgeViews.get(l.id);
      if (view && view.active) view.x = l.x;
      if (this.currentLedge?.id === l.id) carryX += l.x - oldX;
    }

    // Crumble timers tick even while the goat is standing still.
    for (const l of this.gen.ledges) {
      if (l.type !== 'crumbly' || l.broken || l.crumbleT === undefined) continue;
      l.crumbleT -= dt;
      if (l.crumbleT <= 0) this.breakLedge(l);
    }

    if (this.goat.grounded) {
      if (carryX !== 0) {
        this.goat.x = clamp(this.goat.x + carryX, WORLD_LEFT + 10, WORLD_RIGHT - 10);
      }

      // Ice: keep some incoming sideways momentum and skid.
      if (this.currentLedge && Math.abs(this.slideVx) > 4) {
        this.goat.x += this.slideVx * dt;
        this.slideVx *= Math.max(0, 1 - 2.2 * dt);
        const l = this.currentLedge;
        if (
          this.goat.x < l.x - l.width / 2 - 4 ||
          this.goat.x > l.x + l.width / 2 + 4
        ) {
          const edge = this.goat.x < l.x ? l.x - l.width / 2 - 24 : l.x + l.width / 2 + 24;
          this.goat.x = edge;
          this.goat.grounded = false;
          this.currentLedge = null;
          this.fallApexY = this.goat.y;
          this.goat.vy = 0;
          this.slideVx = 0;
        }
      }

      if (this.goat.grounded) return;
    }

    const prevY = this.goat.y;
    this.goat.vy += GRAVITY * dt;
    this.goat.x += this.goat.vx * dt;
    this.goat.y += this.goat.vy * dt;

    if (this.goat.x < WORLD_LEFT + 10) {
      this.goat.x = WORLD_LEFT + 10;
      this.goat.vx = Math.abs(this.goat.vx) * 0.25;
    } else if (this.goat.x > WORLD_RIGHT - 10) {
      this.goat.x = WORLD_RIGHT - 10;
      this.goat.vx = -Math.abs(this.goat.vx) * 0.25;
    }

    this.fallApexY = Math.min(this.fallApexY, this.goat.y);

    this.trailTimer += dt;
    if (this.trailTimer >= 0.028) {
      this.trailTimer = 0;
      this.trailPoints.push({ x: this.goat.x, y: this.goat.y - 24 });
      if (this.trailPoints.length > 18) this.trailPoints.shift();
    }

    if (this.goat.vy > 0) {
      for (const l of this.gen.ledges) {
        if (l.broken) continue;
        if (prevY <= l.topY && this.goat.y >= l.topY) {
          const grab = 18 * this.selectedGoat.grip;
          if (
            this.goat.x >= l.x - l.width / 2 - grab &&
            this.goat.x <= l.x + l.width / 2 + grab
          ) {
            this.land(l);
            break;
          }
        }
      }
    }
  }

  private land(ledge: LedgeDef): void {
    const fallPx = Math.max(0, this.goat.y - this.fallApexY);
    const fallM = fallPx / PPM;
    const damage = this.computeFallDamage(fallM);
    const impactVx = this.goat.vx;

    this.goat.y = ledge.topY;
    this.goat.vy = 0;
    this.goat.vx = 0;
    this.goat.grounded = true;
    this.goat.x = clamp(
      this.goat.x,
      ledge.x - ledge.width / 2 + 8,
      ledge.x + ledge.width / 2 - 8
    );

    this.currentLedge = ledge;
    this.fallApexY = ledge.topY;
    this.trailPoints = [];
    this.campTriggerAt = -1;
    this.campLedge = null;

    const now = performance.now();
    let perfect = false;
    if (
      damage <= 0 &&
      !this.perfectAwarded &&
      now - this.lastTapAt <= PERFECT_WINDOW_MS
    ) {
      perfect = true;
    }

    this.landedAt = now;
    this.perfectAwarded = perfect;
    this.goat.landPulse(perfect);
    if (perfect || ledge.type !== 'ice') {
      this.slideVx = 0;
    } else {
      this.slideVx = clamp(impactVx * 0.65, -650, 650);
    }
    this.dust(this.goat.x, this.goat.y, 0xfff3d0, 200, 340, 9);

    if (damage > 0) {
      this.health = Math.max(0, this.health - damage);
      this.flow = 0;
      this.hud.flashDamage(damage);
      this.cameras.main.shake(180, Math.min(0.014, damage / 8000));
      sfx.hurt();
    } else {
      sfx.land();
      if (!perfect) this.flow = 0;
    }

    if (perfect) this.awardPerfect();

    if (ledge.type === 'crumbly' && !ledge.broken) {
      ledge.crumbleT = 1.5;
    }

    if (ledge.type === 'camp' && !ledge.campUsed) {
      this.registerCamp(ledge);
      this.campLedge = ledge;
      this.campTriggerAt = this.realTime + 0.75;
    }

    if (
      ledge.type === 'rescue' &&
      ledge.rescueId &&
      !this.save.rescued.includes(ledge.rescueId)
    ) {
      this.registerRescue(ledge);
    }

    if (!this.rescueCinematic && this.pointerDown) {
      this.beginAim(this.pointerX, this.pointerY);
    }

    if (this.health <= 0) this.die();
  }

  private computeFallDamage(fallM: number): number {
    const over = Math.max(0, fallM - SAFE_FALL_M);
    if (over <= 0) return 0;
    return Math.min(100, 8 * Math.pow(over / 10, 1.4));
  }

  private awardPerfect(): void {
    this.perfectAwarded = true;
    this.flow += 1;
    this.perfectsThisRun += 1;
    this.health = Math.min(MAX_HEALTH, this.health + PERFECT_HEAL);
    this.goat.perfectFlash();
    this.hud.showPerfect(this.goat.x, this.goat.y, this.flow);
    this.hud.setFlow(this.flow);
    this.hud.setHealth(this.health);
    this.hud.hideHint();
    sfx.perfect();
    this.cameras.main.flash(120, 255, 238, 170, false);

    this.save.totalPerfects += 1;
    SaveData.write(this.save);
  }

  private breakLedge(ledge: LedgeDef): void {
    if (ledge.broken) return;
    ledge.broken = true;

    const view = this.ledgeViews.get(ledge.id);
    if (view && view.active) {
      this.tweens.add({
        targets: view,
        y: view.y + 760,
        angle: 18,
        alpha: 0,
        duration: 850,
        ease: 'Cubic.easeIn',
      });
    }

    this.dust(ledge.x, ledge.topY, 0x8a7a66, 20, 160, 14);
    sfx.crumble();
    this.cameras.main.shake(140, 0.005);

    if (this.currentLedge?.id === ledge.id) {
      this.currentLedge = null;
      this.goat.grounded = false;
      this.goat.vy = 10;
      this.goat.vx = 0;
      this.fallApexY = this.goat.y;
    }
  }

  private registerCamp(ledge: LedgeDef): void {
    ledge.campUsed = true;
    this.health = MAX_HEALTH;
    const alt = this.altitude();
    this.save.seed = this.seed;
    this.save.bestAltitude = Math.max(this.save.bestAltitude, Math.floor(alt));
    this.save.checkpoint = {
      campIndex: ledge.campIndex ?? this.startCampIndex + 1,
      altitude: Math.round(alt),
      biomeIndex: biomeIndexAtAltitude(alt),
    };
    SaveData.write(this.save);
    this.hud.setHealth(this.health);
  }

  private registerRescue(ledge: LedgeDef): void {
    if (!ledge.rescueId) return;
    const isNew = !this.save.rescued.includes(ledge.rescueId);
    ledge.rescueUsed = true;
    if (!isNew) return;

    this.save.rescued.push(ledge.rescueId);
    SaveData.write(this.save);
    this.startRescueSequence(ledge);
  }

  private startRescueSequence(ledge: LedgeDef): void {
    if (this.rescueCinematic || this.overlayOpen || this.gameOver) return;

    this.cancelAim();
    this.aiming = false;
    this.pointerDown = false;
    this.rescueCinematic = true;
    this.frozen = true;
    this.campTriggerAt = -1;
    this.campLedge = null;
    this.backdrop.setPaused(true);
    this.hud.hideHint();
    this.hud.hideBanner();

    const cage = this.rescueCages.get(ledge.id);
    sfx.cage();
    this.cameras.main.shake(160, 0.004);
    this.time.delayedCall(60, () => cage?.collapse());
    this.time.delayedCall(380, () => {
      cage?.releaseGoat();
      sfx.bleat();
      this.dust(ledge.x, ledge.topY - 24, 0xfff3d0, 20, 160, 10);
    });
    this.time.delayedCall(1600, () => {
      this.rescueCinematic = false;
      this.backdrop.setPaused(false);
      this.openRescueOverlay(ledge);
    });
  }

  private die(): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.frozen = true;
    this.aiming = false;
    this.pointerDown = false;
    this.aimGfx.clear();
    this.backdrop.setPaused(false);
    this.tweens.add({ targets: this.focusGfx, alpha: 0, duration: 150 });

    const alt = this.altitude();
    this.save.bestAltitude = Math.max(this.save.bestAltitude, Math.floor(alt));
    SaveData.write(this.save);

    this.flow = 0;
    this.hud.setFlow(0);
    this.hud.hideHint();
    this.hud.hideBanner();

    sfx.hurt();
    this.cameras.main.shake(420, 0.02);

    this.goat.grounded = false;
    this.goat.update(0, false);
    this.tweens.add({
      targets: this.goat.root,
      angle: 220,
      y: this.goat.y + 220,
      alpha: 0.22,
      duration: 900,
      ease: 'Cubic.easeIn',
    });

    this.time.delayedCall(680, () => this.showGameOver());
  }

  // ---------------------------------------------------------------------------
  // Camp / game over overlays
  // ---------------------------------------------------------------------------

  private openCampOverlay(ledge: LedgeDef): void {
    if (this.overlayOpen || this.gameOver) return;
    this.overlayOpen = true;
    this.cancelAim();
    this.frozen = true;
    this.pointerDown = false;
    this.aiming = false;

    const biome = biomeAtAltitude(-ledge.topY / PPM);
    const alt = Math.round(-ledge.topY / PPM);

    const overlay = this.add.container(0, 0).setScrollFactor(0).setDepth(3000);
    const dim = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05090d, 0.66)
      .setOrigin(0)
      .setInteractive();
    overlay.add(dim);

    this.hud.hideHint();
    this.hud.hideBanner();

    const panel = this.add.graphics();
    panel.fillStyle(0x101c27, 0.98);
    panel.fillRoundedRect(78, 372, 564, 500, 30);
    panel.lineStyle(2, 0xffffff, 0.1);
    panel.strokeRoundedRect(78, 372, 564, 500, 30);
    panel.fillStyle(biome.accent, 0.18);
    panel.fillRoundedRect(78, 372, 564, 10, 5);
    overlay.add(panel);

    const kicker = this.add
      .text(360, 416, 'CAMPFIRE', {
        fontFamily: FONT,
        fontSize: '13px',
        color: hex(0xbfd2dd),
        letterSpacing: 6,
      })
      .setOrigin(0.5)
      .setResolution(2);

    const title = this.add
      .text(360, 448, biome.name.toUpperCase(), {
        fontFamily: SERIF,
        fontSize: '44px',
        fontStyle: 'bold',
        color: hex(0xf5efe2),
        align: 'center',
        letterSpacing: 4,
      })
      .setOrigin(0.5)
      .setResolution(2);

    const body = this.add
      .text(360, 536, `Altitude ${alt} m\n\nHealth restored.\nProgress saved — continue from here later.`, {
        fontFamily: FONT,
        fontSize: '18px',
        color: hex(0xd8e6ee),
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5)
      .setResolution(2);

    const fireGlow = this.add
      .image(360, 676, 'glow')
      .setTint(0xff9a45)
      .setScale(1.05)
      .setAlpha(0.42);
    const fire = this.add.graphics();
    fire.lineStyle(9, 0x4a3524, 1);
    fire.lineBetween(332, 694, 388, 684);
    fire.lineBetween(332, 684, 388, 696);
    fire.fillStyle(0xff6b35, 1);
    fire.fillTriangle(342, 688, 360, 626, 378, 688);
    fire.fillStyle(0xffb347, 1);
    fire.fillTriangle(350, 688, 361, 646, 372, 688);
    fire.fillStyle(0xffe08a, 1);
    fire.fillCircle(361, 676, 7);

    const btn = makeButton(
      this,
      360,
      792,
      'CLIMB ON',
      () => {
        sfx.click();
        overlay.destroy();
        this.overlay = undefined;
        this.overlayOpen = false;
        this.frozen = false;
      },
      { primary: true, width: 300, height: 76 }
    );

    overlay.add([kicker, title, body, fireGlow, fire, btn]);
    this.overlay = overlay;
    sfx.camp();
    this.cameras.main.flash(220, 255, 220, 150, false);
  }

  private openRescueOverlay(ledge: LedgeDef): void {
    if (this.overlayOpen || this.gameOver) return;
    const goat = ledge.rescueId ? GOAT_BY_ID[ledge.rescueId] : undefined;
    if (!goat) return;

    this.overlayOpen = true;
    this.cancelAim();
    this.frozen = true;
    this.pointerDown = false;
    this.aiming = false;
    this.hud.hideHint();
    this.hud.hideBanner();

    const overlay = this.add.container(0, 0).setScrollFactor(0).setDepth(3000);
    const dim = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05090d, 0.66)
      .setOrigin(0)
      .setInteractive();
    overlay.add(dim);

    const panel = this.add.graphics();
    panel.fillStyle(0x101c27, 0.98);
    panel.fillRoundedRect(78, 352, 564, 540, 30);
    panel.lineStyle(2, 0xffffff, 0.1);
    panel.strokeRoundedRect(78, 352, 564, 540, 30);
    panel.fillStyle(goat.scarf, 0.32);
    panel.fillRoundedRect(78, 352, 564, 10, 5);
    overlay.add(panel);

    const kicker = this.add
      .text(360, 398, 'CAGE UNLOCKED', {
        fontFamily: FONT,
        fontSize: '13px',
        color: hex(0xbfd2dd),
        letterSpacing: 5,
      })
      .setOrigin(0.5)
      .setResolution(2);

    const title = this.add
      .text(360, 434, goat.name.toUpperCase(), {
        fontFamily: SERIF,
        fontSize: '48px',
        fontStyle: 'bold',
        color: hex(0xf5efe2),
        letterSpacing: 3,
      })
      .setOrigin(0.5)
      .setResolution(2);

    const tagline = this.add
      .text(360, 492, goat.tagline, {
        fontFamily: FONT,
        fontSize: '17px',
        color: hex(goat.scarf),
        letterSpacing: 1,
      })
      .setOrigin(0.5)
      .setResolution(2);

    const blurb = this.add
      .text(360, 534, goat.blurb, {
        fontFamily: FONT,
        fontSize: '16px',
        color: hex(0xd8e6ee),
        align: 'center',
        wordWrap: { width: 450 },
        lineSpacing: 6,
      })
      .setOrigin(0.5)
      .setResolution(2);

    const badge = this.add.graphics();
    badge.fillStyle(0x0b1420, 1);
    badge.fillCircle(360, 640, 46);
    badge.lineStyle(4, goat.scarf, 0.95);
    badge.strokeCircle(360, 640, 46);
    const initial = this.add
      .text(360, 640, goat.name[0].toUpperCase(), {
        fontFamily: SERIF,
        fontSize: '44px',
        fontStyle: 'bold',
        color: hex(0xf5efe2),
      })
      .setOrigin(0.5)
      .setResolution(2);

    const body = this.add
      .text(360, 710, `Rescued! Select ${goat.name} at Base Camp.`, {
        fontFamily: FONT,
        fontSize: '15px',
        color: hex(0x9fb5c4),
        align: 'center',
        wordWrap: { width: 460 },
      })
      .setOrigin(0.5)
      .setResolution(2);

    const btn = makeButton(
      this,
      360,
      800,
      `WELCOME, ${goat.name.toUpperCase()}`,
      () => {
        sfx.click();
        overlay.destroy();
        this.overlay = undefined;
        this.overlayOpen = false;
        this.frozen = false;
        this.backdrop.setPaused(false);
      },
      { primary: true, width: 400, height: 76 }
    );

    overlay.add([kicker, title, tagline, blurb, badge, initial, body, btn]);
    this.overlay = overlay;
    sfx.perfect();
    this.cameras.main.flash(240, 255, 240, 200, false);
  }

  private showGameOver(): void {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    this.frozen = true;

    const alt = Math.round(this.altitude());
    const cp = this.save.checkpoint;
    const overlay = this.add.container(0, 0).setScrollFactor(0).setDepth(3000);
    const dim = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05090d, 0.72)
      .setOrigin(0)
      .setInteractive();
    overlay.add(dim);

    this.hud.hideHint();
    this.hud.hideBanner();

    const panel = this.add.graphics();
    panel.fillStyle(0x101c27, 0.98);
    panel.fillRoundedRect(78, 340, 564, 560, 30);
    panel.lineStyle(2, 0xffffff, 0.1);
    panel.strokeRoundedRect(78, 340, 564, 560, 30);
    panel.fillStyle(0xff5d5d, 0.2);
    panel.fillRoundedRect(78, 340, 564, 10, 5);
    overlay.add(panel);

    const title = this.add
      .text(360, 410, 'YOU TUMBLED', {
        fontFamily: SERIF,
        fontSize: '46px',
        fontStyle: 'bold',
        color: hex(0xf5efe2),
        letterSpacing: 3,
      })
      .setOrigin(0.5)
      .setResolution(2);

    const stats = this.add
      .text(
        360,
        500,
        `Altitude ${alt} m\nBest ${Math.floor(this.bestAltitude)} m\nPerfect landings ${this.perfectsThisRun}`,
        {
          fontFamily: FONT,
          fontSize: '19px',
          color: hex(0xd8e6ee),
          align: 'center',
          lineSpacing: 10,
        }
      )
      .setOrigin(0.5)
      .setResolution(2);

    const buttons: Phaser.GameObjects.Container[] = [];
    if (cp) {
      buttons.push(
        makeButton(
          this,
          360,
          682,
          'RETRY FROM CAMP',
          () => this.restart({ mode: 'continue' }),
          { primary: true, width: 380, height: 78, sub: `Camp · ${Math.round(cp.altitude)} m` }
        )
      );
    } else {
      buttons.push(
        makeButton(this, 360, 682, 'TRY AGAIN', () => this.restart({ mode: 'new' }), {
          primary: true,
          width: 360,
          height: 78,
        })
      );
    }

    buttons.push(
      makeButton(this, 360, 790, 'BASE CAMP', () => this.leaveToBase(), {
        primary: false,
        width: 360,
        height: 72,
      })
    );

    overlay.add([title, stats, ...buttons]);
    this.overlay = overlay;
  }

  private restart(data: ClimbData): void {
    sfx.click();
    this.cameras.main.fadeOut(220, 11, 17, 24);
    this.time.delayedCall(230, () => this.scene.restart(data));
  }

  private leaveToBase(): void {
    sfx.click();
    this.cameras.main.fadeOut(220, 11, 17, 24);
    this.time.delayedCall(230, () => this.scene.start('BaseCampScene'));
  }

  // ---------------------------------------------------------------------------
  // Rendering helpers
  // ---------------------------------------------------------------------------

  private drawAim(): void {
    const g = this.aimGfx;
    g.clear();

    const len = Math.hypot(this.pullX, this.pullY);
    const power = Math.min(1, len / MAX_PULL);
    const gx = this.goat.x + this.pullX;
    const gy = this.goat.y + this.pullY;

    // Elastic band + ghost pull ring.
    g.lineStyle(7, 0xf5e6c8, 0.45);
    g.lineBetween(this.goat.x, this.goat.y - 24, gx, gy);
    g.lineStyle(2, 0xffffff, 0.28);
    g.lineBetween(this.goat.x, this.goat.y, gx, gy);
    g.fillStyle(0xfff3d0, 0.16);
    g.fillCircle(gx, gy, 16);
    g.lineStyle(2.5, 0xfff3d0, 0.6);
    g.strokeCircle(gx, gy, 16);

    if (len > 4) {
      const ux = -this.pullX / len;
      const uy = -this.pullY / len;
      const speed = power * MAX_LAUNCH_SPEED * this.selectedGoat.power;
      const vx = ux * speed;
      const vy = uy * speed;

      // Short trajectory preview — deliberately not the whole arc.
      for (let i = 0; i < 26; i += 1) {
        const t = i * 0.028;
        const x = this.goat.x + vx * t;
        const y = this.goat.y + vy * t + 0.5 * GRAVITY * t * t;
        const a = 0.68 * (1 - i / 27);
        g.fillStyle(0xfff3d0, a);
        g.fillCircle(x, y, Math.max(1.8, 5.2 - i * 0.13));
      }

      // Direction arrow.
      const ax = this.goat.x;
      const ay = this.goat.y - 24;
      const tx = ax + ux * (54 + power * 46);
      const ty = ay + uy * (54 + power * 46);
      g.lineStyle(4, 0xffe9a8, 0.85);
      g.lineBetween(ax, ay, tx, ty);
      const angle = Math.atan2(ty - ay, tx - ax);
      g.fillStyle(0xffe9a8, 0.9);
      g.fillTriangle(
        tx,
        ty,
        tx - Math.cos(angle - 0.42) * 14,
        ty - Math.sin(angle - 0.42) * 14,
        tx - Math.cos(angle + 0.42) * 14,
        ty - Math.sin(angle + 0.42) * 14
      );
    }

    // Power ring around the goat.
    g.lineStyle(3, 0xffe9a8, 0.28);
    g.strokeCircle(this.goat.x, this.goat.y - 18, 36);
    if (power > 0.01) {
      g.lineStyle(4, 0xffe9a8, 0.85);
      g.beginPath();
      g.arc(
        this.goat.x,
        this.goat.y - 18,
        36,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * power,
        false
      );
      g.strokePath();
    }
  }

  private drawTrail(): void {
    this.trailGfx.clear();
    if (this.goat.grounded) return;
    const n = this.trailPoints.length;
    for (let i = 0; i < n; i += 1) {
      const p = this.trailPoints[i];
      const a = (i / Math.max(1, n)) * 0.22;
      this.trailGfx.fillStyle(0xfff3d0, a);
      this.trailGfx.fillCircle(p.x, p.y, 2 + i * 0.12);
    }
  }

  private dust(
    x: number,
    y: number,
    tint: number,
    angleMin: number,
    angleMax: number,
    count: number
  ): void {
    const p = this.add.particles(x, y, 'dot', {
      speed: { min: 40, max: 170 },
      angle: { min: angleMin, max: angleMax },
      gravityY: 520,
      lifespan: 460,
      frequency: -1,
      quantity: 1,
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.62, end: 0 },
      tint,
      emitting: false,
    });
    p.setDepth(7);
    p.explode(count);
    this.time.delayedCall(700, () => p.destroy());
  }

  private onShutdown(): void {
    this.input.off('pointerdown', this.onPointerDown, this);
    this.input.off('pointermove', this.onPointerMove, this);
    this.input.off('pointerup', this.onPointerUp, this);
    this.input.off('pointerupoutside', this.onPointerUp, this);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }
}
