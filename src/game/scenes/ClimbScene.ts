import Phaser from 'phaser';
import {
  CAMERA_ANCHOR,
  FIXED_DT,
  GAME_HEIGHT,
  GAME_WIDTH,
  GRAVITY,
  ICE_SLIDE,
  MAX_HEALTH,
  PERFECT_FLOW_GAIN,
  PERFECT_HEAL,
  PERFECT_WINDOW_MS,
  PPM,
  WORLD_LEFT,
  WORLD_RIGHT,
} from '../constants';
import { BIOMES, biomeAtAltitude, nextCampAltitude } from '../data/biomes';
import { debugCampIndex, hasDebugParam, highestLedge } from '../dev/debug';
import { Backdrop } from '../objects/Backdrop';
import type { GoatBase } from '../objects/GoatBase';
import { createGoat } from '../objects/goatFactory';
import { LedgeViews } from '../objects/LedgeViews';
import { AimController, type AimLaunch } from '../systems/AimController';
import { LedgeGenerator } from '../systems/LedgeGenerator';
import { SaveData, toggleSound, type SaveState } from '../systems/SaveData';
import type { LedgeDef } from '../types';
import { makeButton } from '../ui/Button';
import { Hud } from '../ui/Hud';
import { sfx } from '../util/audio';
import { fallDamage } from '../util/fallDamage';
import { clamp } from '../util/math';
import { hex, makeText } from '../util/style';
import { fadeOutAndRun } from '../util/transition';

interface ClimbData {
  mode?: 'new' | 'continue';
  seed?: number;
}

/** Per-run progress: what the HUD reads and the save reflects. */
interface RunProgress {
  health: number;
  flow: number;
  perfectsThisRun: number;
  bestAltitude: number;
  biomeId: string;
}

/** Bookkeeping for the current flight and its landing. */
interface Flight {
  currentLedge: LedgeDef | null;
  /** Highest point of the current fall, for fall damage. */
  fallApexY: number;
  /** Ledge launched from + whether that launch pointed down, so a deliberate
      descent can pass through its own ledge instead of re-landing on it. */
  launchLedgeId: number | null;
  launchDown: boolean;
  perfectAwarded: boolean;
  /** Whether the current landing took damage; blocks late-tap perfects so
      both perfect paths agree that a perfect means a clean landing. */
  landedDamaged: boolean;
  /** Wall-clock time of the current landing, for the perfect window. */
  landedAt: number | null;
  slideVx: number;
}

/**
 * The run's clocks: simTime is the fixed-step physics clock (advances only
 * while un-frozen), realTime is the clamped-dt clock for choreography
 * (camp toasts, save throttling), and the accumulator is fixed-step debt.
 */
interface Clocks {
  accumulator: number;
  realTime: number;
  simTime: number;
}

/** Fading dots trailing the goat in flight. */
interface Trail {
  points: Array<{ x: number; y: number }>;
  timer: number;
}

/** Pending camp toast, fired shortly after landing on a camp. */
interface CampUi {
  triggerAt: number | null;
  ledge: LedgeDef | null;
}

const freshProgress = (): RunProgress => ({
  health: MAX_HEALTH,
  flow: 0,
  perfectsThisRun: 0,
  bestAltitude: 0,
  biomeId: '',
});

const freshFlight = (): Flight => ({
  currentLedge: null,
  fallApexY: 0,
  launchLedgeId: null,
  launchDown: false,
  perfectAwarded: false,
  landedDamaged: false,
  landedAt: null,
  slideVx: 0,
});

const freshClocks = (): Clocks => ({ accumulator: 0, realTime: 0, simTime: 0 });

const freshTrail = (): Trail => ({ points: [], timer: 0 });

const freshCampUi = (): CampUi => ({ triggerAt: null, ledge: null });

export default class ClimbScene extends Phaser.Scene {
  private save!: SaveState;
  private seed = 0;
  private startCampIndex = 0;
  private fromCamp = false;

  private gen!: LedgeGenerator;
  private ground!: LedgeDef;
  private ledgeViews!: LedgeViews;

  private backdrop!: Backdrop;
  private goat!: GoatBase;
  private hud!: Hud;
  private aim!: AimController;
  private trailGfx!: Phaser.GameObjects.Graphics;
  private focusGfx!: Phaser.GameObjects.Rectangle;

  private progress!: RunProgress;
  private flight!: Flight;
  private clocks!: Clocks;
  private trail!: Trail;
  private campUi!: CampUi;

  /** True while physics is paused (aiming, or the world waiting on death). */
  private frozen = false;
  private overlayOpen = false;

  private gameOver = false;
  private firstLaunch = false;
  private audioReady = false;
  private lastBestSave = 0;
  private camY = 0;

  constructor() {
    super('ClimbScene');
  }

  /**
   * Resets every piece of per-run state. The grouped state objects are
   * recreated wholesale here, so a scene restart can never leak fields from
   * the previous run; new run state belongs inside one of the groups (or in
   * the flat fields reset below).
   */
  private resetRun(): void {
    this.seed = 0;
    this.startCampIndex = 0;
    this.fromCamp = false;
    this.progress = freshProgress();
    this.flight = freshFlight();
    this.clocks = freshClocks();
    this.trail = freshTrail();
    this.campUi = freshCampUi();
    this.frozen = false;
    this.overlayOpen = false;
    this.gameOver = false;
    this.firstLaunch = false;
    this.audioReady = false;
    this.lastBestSave = 0;
    this.camY = 0;
  }

  init(data: ClimbData): void {
    this.resetRun();
    this.save = SaveData.load();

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
      if (hasDebugParam()) {
        const campParam = debugCampIndex();
        if (campParam >= 1 && campParam < BIOMES.length) {
          this.startCampIndex = campParam;
          this.fromCamp = true;
        }
      }
    }

    this.progress.health = MAX_HEALTH;
    this.progress.bestAltitude = this.save.bestAltitude;
  }

  create(): void {
    const start = this.resolveStartLedge();
    this.ground = this.gen.groundLedge;
    this.gen.ensureAhead(start.topY);

    const startBiome = biomeAtAltitude(-start.topY / PPM);
    this.progress.biomeId = startBiome.id;

    this.backdrop = new Backdrop(this, startBiome);

    this.trailGfx = this.add.graphics().setDepth(8);
    this.focusGfx = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0a1a2a, 0)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(900);

    this.goat = createGoat(this, start.x, start.topY);
    this.goat.grounded = true;
    this.flight.currentLedge = start;
    this.flight.fallApexY = start.topY;

    this.aim = new AimController(this, {
      goat: this.goat,
      backdrop: this.backdrop,
      focus: this.focusGfx,
      altitude: () => this.altitude(),
      // Chained perfect landings compound the launch power: 1.05^flow.
      launchMultiplier: () => PERFECT_FLOW_GAIN ** this.progress.flow,
      setFrozen: (frozen) => {
        this.frozen = frozen;
        this.clocks.accumulator = 0;
      },
      onLaunch: (launch) => this.handleLaunch(launch),
    });

    this.ledgeViews = new LedgeViews(this, this.gen);

    this.hud = new Hud(this, this.save.sound);
    this.hud.setBiome(startBiome);
    this.hud.setHealth(this.progress.health);
    this.aim.rerollWind();
    this.hud.onToggleSound = () => toggleSound(this.save);

    this.camY = start.topY - GAME_HEIGHT * CAMERA_ANCHOR;
    this.cameras.main.scrollX = 0;
    this.cameras.main.scrollY = this.camY;
    this.cameras.main.fadeIn(220, 11, 17, 24);

    this.ledgeViews.sync(this.camY);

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
      };
      this.save.bestAltitude = Math.max(this.save.bestAltitude, alt);
      SaveData.write(this.save);
      this.progress.bestAltitude = Math.max(this.progress.bestAltitude, alt);
      this.time.delayedCall(450, () =>
        this.hud.showBanner('RESUMED', `Camp · ${alt} m`)
      );
    }

    this.time.delayedCall(650, () => {
      if (!this.gameOver && !this.overlayOpen) {
        this.hud.showHint('HOLD & DRAG to pull back  ·  RELEASE to launch');
      }
    });

    if (hasDebugParam()) {
      this.installDebugHook();
    }
  }

  /** Dev-only helpers used by the screenshot harness. */
  private installDebugHook(): void {
    /** Stand the goat on a ledge and snap the camera to it. */
    const placeOn = (ledge: LedgeDef): void => {
      this.goat.x = ledge.x;
      this.goat.y = ledge.topY;
      this.goat.grounded = true;
      this.goat.vx = 0;
      this.goat.vy = 0;
      this.flight.currentLedge = ledge;
      this.flight.fallApexY = ledge.topY;
      this.flight.launchLedgeId = null;
      this.flight.launchDown = false;
      this.camY = ledge.topY - GAME_HEIGHT * CAMERA_ANCHOR;
      this.cameras.main.scrollY = this.camY;
    };

    (window as unknown as Record<string, unknown>).__goat = {
      state: () => ({
        x: this.goat.x,
        y: this.goat.y,
        vx: this.goat.vx,
        vy: this.goat.vy,
        grounded: this.goat.grounded,
        altitude: this.altitude(),
        health: this.progress.health,
        flow: this.progress.flow,
        aiming: this.aim.isAiming,
        frozen: this.frozen,
        gameOver: this.gameOver,
        overlayOpen: this.overlayOpen,
        biome: this.progress.biomeId,
        ledges: this.gen.ledges.length,
        viewCount: this.ledgeViews.count,
        fps: Math.round(this.game.loop.actualFps),
        camY: this.cameras.main.scrollY,
        pointerDown: this.aim.isPointerDown,
        checkpoint: this.save.checkpoint,
      }),
      openCamp: (index: number) => {
        const camp = this.gen.findCamp(index);
        if (!camp) return false;
        placeOn(camp);
        this.ledgeViews.sync(this.cameras.main.scrollY);
        this.registerCamp(camp);
        this.showCampToast(camp);
        return true;
      },
      teleport: (altM: number) => {
        this.gen.ensureAhead(-altM * PPM);
        const cutoff = -(altM + 0.5) * PPM;
        const best = highestLedge(this.gen, (l) => l.topY >= cutoff);
        if (!best) return false;
        placeOn(best);
        return true;
      },
      fall: () => {
        this.goat.y += 14;
        this.goat.grounded = false;
        this.goat.vx = 0;
        this.goat.vy = 120;
        this.flight.currentLedge = null;
        this.flight.fallApexY = this.goat.y;
        this.flight.launchLedgeId = null;
        this.flight.launchDown = false;
      },
      hurt: (amount: number) => {
        this.progress.health = Math.max(0, this.progress.health - amount);
        this.hud.setHealth(this.progress.health);
      },
      toType: (type: string) => {
        const best = highestLedge(this.gen, (l) => l.type === type);
        if (!best) return false;
        placeOn(best);
        if (type === 'crumbly') best.crumbleT = 0.65;
        return true;
      },
      kill: () => this.die(),
    };
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.clocks.realTime += dt;

    const alt = this.altitude();
    if (alt > this.progress.bestAltitude) this.progress.bestAltitude = alt;
    this.trackBest(alt);

    const biome = biomeAtAltitude(alt);
    if (biome.id !== this.progress.biomeId) {
      this.progress.biomeId = biome.id;
      this.backdrop.setBiome(biome);
      this.hud.setBiome(biome);
      if (!this.overlayOpen) this.hud.showBanner(biome.name, biome.subtitle);
      sfx.setAmbient(biome.ambient);
    }

    this.hud.setAltitude(alt, this.progress.bestAltitude);
    this.hud.setHealth(this.progress.health);
    this.hud.setFlow(this.progress.flow);
    this.hud.setWind(this.aim.windX);
    this.updateCampText(alt);

    if (!this.frozen && !this.overlayOpen && !this.gameOver) {
      this.clocks.accumulator += dt;
      let guard = 0;
      while (this.clocks.accumulator >= FIXED_DT && guard < 8) {
        this.step(FIXED_DT);
        this.clocks.accumulator -= FIXED_DT;
        guard += 1;
      }
    }

    if (!this.gameOver) {
      this.goat.update(dt, this.aim.isAiming);
    }

    let targetCam = this.goat.y - GAME_HEIGHT * CAMERA_ANCHOR;
    if (this.aim.isAiming) targetCam -= Math.max(0, this.aim.pullDown) * 0.26;
    this.camY = Phaser.Math.Linear(this.camY, targetCam, 1 - Math.pow(0.0012, dt));
    this.cameras.main.scrollY = this.camY;

    this.backdrop.update(dt, this.cameras.main.scrollY);

    if (this.aim.isAiming) this.aim.draw();
    else this.aim.clearGfx();

    this.drawTrail();

    this.gen.ensureAhead(this.goat.y);
    this.ledgeViews.sync(this.cameras.main.scrollY);

    this.ledgeViews.animateCrumbling(this.clocks.simTime, this.frozen);

    if (
      this.campUi.triggerAt !== null &&
      this.clocks.realTime >= this.campUi.triggerAt &&
      !this.aim.isAiming &&
      !this.overlayOpen &&
      !this.gameOver
    ) {
      this.campUi.triggerAt = null;
      if (this.flight.currentLedge === this.campUi.ledge && this.campUi.ledge) {
        this.showCampToast(this.campUi.ledge);
      }
    }
  }

  private resolveStartLedge(): LedgeDef {
    this.gen = new LedgeGenerator(this.seed);
    let start = this.gen.startLedge;

    if (this.startCampIndex > 0) {
      const camp = this.gen.generateUntilCamp(this.startCampIndex);
      if (camp) {
        start = camp;
      }
    }

    return start;
  }

  private trackBest(alt: number): void {
    if (alt <= this.save.bestAltitude) return;
    if (this.clocks.realTime - this.lastBestSave < 1.8) return;
    this.lastBestSave = this.clocks.realTime;
    this.save.bestAltitude = Math.floor(alt);
    SaveData.write(this.save);
  }

  private altitude(): number {
    return Math.max(0, -this.goat.y / PPM);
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

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  private onPointerDown(
    pointer: Phaser.Input.Pointer,
    currentlyOver: Phaser.GameObjects.GameObject[]
  ): void {
    if (this.overlayOpen || this.gameOver) return;
    if (currentlyOver && currentlyOver.length > 0) return;

    this.initAudio();

    if (this.goat.grounded && this.canAwardLatePerfect()) {
      this.awardPerfect();
    }
    this.aim.press(pointer.x, pointer.y);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    this.aim.move(pointer.x, pointer.y);
  }

  private onPointerUp(): void {
    this.aim.release();
  }

  private onVisibility = (): void => {
    if (!document.hidden) return;
    this.aim.cancel();
  };

  /** The first pointer event boots the audio graph (browsers need a gesture). */
  private initAudio(): void {
    sfx.unlock();
    if (!this.audioReady) {
      this.audioReady = true;
      sfx.setEnabled(this.save.sound);
      sfx.setAmbient(biomeAtAltitude(this.altitude()).ambient);
    }
  }

  /** A tap just after touchdown still counts, as long as the landing was clean. */
  private canAwardLatePerfect(): boolean {
    return (
      !this.flight.perfectAwarded &&
      !this.flight.landedDamaged &&
      this.flight.landedAt !== null &&
      performance.now() - this.flight.landedAt <= PERFECT_WINDOW_MS &&
      this.progress.health > 0
    );
  }

  // ---------------------------------------------------------------------------
  // Physics
  // ---------------------------------------------------------------------------

  private step(dt: number): void {
    this.clocks.simTime += dt;

    let carryX = 0;
    for (const l of this.gen.ledges) {
      if (l.type !== 'moving' || l.broken || l.baseX === undefined) continue;
      const oldX = l.x;
      l.x = l.baseX + Math.sin(this.clocks.simTime * 0.9 + (l.movePhase ?? 0)) * 44;
      this.ledgeViews.setX(l.id, l.x);
      if (this.flight.currentLedge?.id === l.id) carryX += l.x - oldX;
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
      if (this.flight.currentLedge && Math.abs(this.flight.slideVx) > 4) {
        this.goat.x += this.flight.slideVx * dt;
        this.flight.slideVx *= Math.max(0, 1 - 2.2 * dt);
        const l = this.flight.currentLedge;
        if (
          this.goat.x < l.x - l.width / 2 - 4 ||
          this.goat.x > l.x + l.width / 2 + 4
        ) {
          const edge = this.goat.x < l.x ? l.x - l.width / 2 - 24 : l.x + l.width / 2 + 24;
          this.goat.x = edge;
          this.goat.grounded = false;
          this.flight.currentLedge = null;
          this.flight.fallApexY = this.goat.y;
          this.goat.vy = 0;
          this.flight.slideVx = 0;
        }
      }

      if (this.goat.grounded) return;
    }

    const prevY = this.goat.y;
    const windX = this.aim.windX;
    this.goat.vx += windX * dt;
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

    this.flight.fallApexY = Math.min(this.flight.fallApexY, this.goat.y);

    this.trail.timer += dt;
    if (this.trail.timer >= 0.028) {
      this.trail.timer = 0;
      this.trail.points.push({ x: this.goat.x, y: this.goat.y - 24 });
      if (this.trail.points.length > 18) this.trail.points.shift();
    }

    if (this.goat.vy > 0) {
      for (const l of this.gen.ledges) {
        if (l.broken) continue;
        // A downward launch passes through the ledge it left — except the
        // ground: it is the world floor, and slipping under it would mean
        // falling forever.
        if (
          this.flight.launchDown &&
          l.id === this.flight.launchLedgeId &&
          l.type !== 'ground'
        ) {
          continue;
        }
        if (prevY <= l.topY && this.goat.y >= l.topY) {
          const grab = 18;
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

    // Hard floor: however the goat got here (a fall that started below the
    // ground plane, or a skipped crossing), never let it sink under the
    // ground. Landing on it applies the usual fall damage.
    if (this.goat.y > this.ground.topY) {
      this.land(this.ground);
    }
  }

  private land(ledge: LedgeDef): void {
    const fallPx = Math.max(0, this.goat.y - this.flight.fallApexY);
    const fallM = fallPx / PPM;
    const damage = fallDamage(fallM);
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

    this.flight.currentLedge = ledge;
    this.flight.fallApexY = ledge.topY;
    this.flight.launchLedgeId = null;
    this.flight.launchDown = false;
    this.trail.points = [];
    this.campUi.triggerAt = null;
    this.campUi.ledge = null;

    const now = performance.now();
    const tappedAt = this.aim.lastTapAt;
    let perfect = false;
    if (
      damage <= 0 &&
      !this.flight.perfectAwarded &&
      tappedAt !== null &&
      now - tappedAt <= PERFECT_WINDOW_MS
    ) {
      perfect = true;
    }

    this.flight.landedAt = now;
    this.flight.perfectAwarded = perfect;
    this.flight.landedDamaged = damage > 0;
    this.goat.landPulse(perfect);
    if (perfect || ledge.type !== 'ice') {
      this.flight.slideVx = 0;
    } else {
      this.flight.slideVx = clamp(impactVx * ICE_SLIDE, -650, 650);
    }
    this.dust(this.goat.x, this.goat.y, 0xfff3d0, 200, 340, 9);

    if (damage > 0) {
      this.progress.health = Math.max(0, this.progress.health - damage);
      this.progress.flow = 0;
      this.hud.flashDamage(damage);
      this.cameras.main.shake(180, Math.min(0.014, damage / 8000));
      sfx.hurt();
    } else {
      sfx.land();
      if (!perfect) this.progress.flow = 0;
    }

    if (perfect) this.awardPerfect();

    if (ledge.type === 'crumbly' && !ledge.broken) {
      ledge.crumbleT = 1.5;
    }

    // Camps refill health on every landing, not just the first visit.
    if (ledge.type === 'camp') {
      this.registerCamp(ledge);
      this.campUi.ledge = ledge;
      this.campUi.triggerAt = this.clocks.realTime + 0.75;
    }

    // Still holding the pointer? Pick the aim straight back up.
    this.aim.beginIfHeld();

    if (this.progress.health <= 0) this.die();
  }

  private awardPerfect(): void {
    this.flight.perfectAwarded = true;
    this.progress.flow += 1;
    this.progress.perfectsThisRun += 1;
    this.progress.health = Math.min(MAX_HEALTH, this.progress.health + PERFECT_HEAL);
    this.goat.perfectFlash();
    this.hud.showPerfect(this.goat.x, this.goat.y, this.progress.flow);
    this.hud.setFlow(this.progress.flow);
    this.hud.setHealth(this.progress.health);
    this.hud.hideHint();
    sfx.perfect();
    this.cameras.main.flash(120, 255, 238, 170, false);

    this.save.totalPerfects += 1;
    SaveData.write(this.save);
  }

  /** The aim controller turned a drag into a launch vector; apply it. */
  private handleLaunch(launch: AimLaunch): void {
    this.goat.vx = launch.vx;
    this.goat.vy = launch.vy;
    this.goat.grounded = false;
    this.goat.launchPulse();
    this.flight.fallApexY = this.goat.y;
    this.flight.launchLedgeId = this.flight.currentLedge?.id ?? null;
    this.flight.launchDown = launch.dirY > 0.25;
    this.flight.currentLedge = null;
    this.trail.points = [];
    this.trail.timer = 0;
    this.flight.slideVx = 0;

    this.campUi.triggerAt = null;
    this.campUi.ledge = null;
    this.flight.perfectAwarded = false;

    this.cameras.main.shake(130, 0.002 + launch.power * 0.004);
    sfx.launch(launch.power);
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

  private breakLedge(ledge: LedgeDef): void {
    if (ledge.broken) return;
    ledge.broken = true;

    this.ledgeViews.animateBreak(ledge);

    this.dust(ledge.x, ledge.topY, 0x8a7a66, 20, 160, 14);
    sfx.crumble();
    this.cameras.main.shake(140, 0.005);

    if (this.flight.currentLedge?.id === ledge.id) {
      this.flight.currentLedge = null;
      this.goat.grounded = false;
      this.goat.vy = 10;
      this.goat.vx = 0;
      this.flight.fallApexY = this.goat.y;
    }
  }

  private registerCamp(ledge: LedgeDef): void {
    this.progress.health = MAX_HEALTH;
    const alt = this.altitude();
    this.save.seed = this.seed;
    this.save.bestAltitude = Math.max(this.save.bestAltitude, Math.floor(alt));
    this.save.checkpoint = {
      campIndex: ledge.campIndex ?? this.startCampIndex + 1,
      altitude: Math.round(alt),
    };
    SaveData.write(this.save);
    this.hud.setHealth(this.progress.health);
  }

  private die(): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.aim.cancel();
    this.frozen = true;

    const alt = this.altitude();
    this.save.bestAltitude = Math.max(this.save.bestAltitude, Math.floor(alt));
    SaveData.write(this.save);

    this.progress.flow = 0;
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

  private showCampToast(ledge: LedgeDef): void {
    const biome = biomeAtAltitude(-ledge.topY / PPM);
    this.hud.showToast(
      'CAMPFIRE',
      biome.name,
      'Saved · Health restored',
      { hold: 4000 }
    );
    sfx.camp();
  }

  private showGameOver(): void {
    if (this.overlayOpen) return;
    this.overlayOpen = true;
    this.frozen = true;

    const alt = Math.round(this.altitude());
    const cp = this.save.checkpoint;
    const overlay = this.add.container(0, 0).setScrollFactor(0).setDepth(3000);
    const dim = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05090d, 0.5)
      .setOrigin(0)
      .setScrollFactor(0)
      .setInteractive();
    overlay.add(dim);

    this.hud.hideHint();
    this.hud.hideBanner();

    const panel = this.add
      .nineslice(360, 500, 'ui-panel', undefined, 520, 440, 24, 24, 24, 24);
    overlay.add(panel);

    const title = makeText(this, 360, 350, 'YOU TUMBLED', {
      size: 40,
      serif: true,
      bold: true,
      color: hex(0xf5efe2),
      letterSpacing: 3,
      origin: 0.5,
    });

    const hairline = this.add.rectangle(360, 382, 240, 1.5, 0xff5d5d, 0.5);

    const stats = makeText(
      this,
      360,
      420,
      `ALTITUDE ${alt} m · BEST ${Math.floor(this.progress.bestAltitude)} m · PERFECT ${this.progress.perfectsThisRun}`,
      {
        size: 13,
        color: hex(0x9fb5c4),
        letterSpacing: 1.5,
        origin: 0.5,
      }
    );

    const buttons: Phaser.GameObjects.Container[] = [];
    if (cp) {
      buttons.push(
        makeButton(
          this,
          360,
          512,
          'RETRY FROM CAMP',
          () => this.restart({ mode: 'continue' }),
          { primary: true, width: 340, height: 64, fontSize: 19 }
        )
      );
    } else {
      buttons.push(
        makeButton(this, 360, 512, 'TRY AGAIN', () => this.restart({ mode: 'new' }), {
          primary: true,
          width: 340,
          height: 64,
          fontSize: 19,
        })
      );
    }
    const sub = cp
      ? makeText(this, 360, 562, `Camp · ${Math.round(cp.altitude)} m`, {
          size: 12,
          color: hex(0x9fb5c4),
          origin: 0.5,
        })
      : undefined;

    buttons.push(
      makeButton(this, 360, 620, 'BASE CAMP', () => this.leaveToBase(), {
        primary: false,
        width: 340,
        height: 60,
        fontSize: 18,
      })
    );

    overlay.add([title, hairline, stats, ...buttons, ...(sub ? [sub] : [])]);
  }

  private restart(data: ClimbData): void {
    sfx.click();
    fadeOutAndRun(this, () => this.scene.restart(data));
  }

  private leaveToBase(): void {
    sfx.click();
    fadeOutAndRun(this, () => this.scene.start('BaseCampScene'));
  }

  // ---------------------------------------------------------------------------
  // Rendering helpers
  // ---------------------------------------------------------------------------

  private drawTrail(): void {
    this.trailGfx.clear();
    if (this.goat.grounded) return;
    const n = this.trail.points.length;
    for (let i = 0; i < n; i += 1) {
      const p = this.trail.points[i];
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
