import Phaser from 'phaser';
import { getSkin, MANIFEST } from '../assets';
import { assetStatus } from '../assets/status';
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';
import { BIOMES } from '../data/biomes';
import { GOATS, getGoat, type GoatDef } from '../data/goats';
import { gearLook } from '../data/gear';
import { Backdrop } from '../objects/Backdrop';
import { Goat } from '../objects/Goat';
import { activeSetBonuses } from '../systems/Modifiers';
import { SaveData } from '../systems/SaveData';
import { makeButton } from '../ui/Button';
import { LoadoutPanel } from '../ui/LoadoutPanel';
import { sfx } from '../util/audio';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const hex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

interface RosterChip {
  def: GoatDef;
  unlocked: boolean;
  bg: Phaser.GameObjects.Image;
  portrait: Phaser.GameObjects.Image;
  name: Phaser.GameObjects.Text;
  sub?: Phaser.GameObjects.Text;
}

export default class BaseCampScene extends Phaser.Scene {
  private save = SaveData.load();
  private backdrop!: Backdrop;
  private goat!: Goat;
  private selectedGoat!: GoatDef;
  private gearSummary?: Phaser.GameObjects.Text;
  private goatTagline?: Phaser.GameObjects.Text;
  private goatStats?: Phaser.GameObjects.Text;
  private goatBlurb?: Phaser.GameObjects.Text;
  private rosterChips: RosterChip[] = [];

  constructor() {
    super('BaseCampScene');
  }

  create(): void {
    this.save = SaveData.load();
    const biome = BIOMES[0];

    this.backdrop = new Backdrop(this, biome);
    this.drawForeground();
    this.selectedGoat = getGoat(this.save.goatId);
    this.goat = new Goat(this, 300, 1044, this.selectedGoat.id, gearLook(this.save.equipped));
    this.goat.face(1);
    this.drawTitle();
    this.drawGoatRoster();
    this.drawStats();
    this.drawButtons();
    this.drawFooter();

    if (assetStatus.failed.length) {
      this.add
        .text(360, 1210, 'Some artwork is missing — painted placeholders are in use.', {
          fontFamily: FONT,
          fontSize: '11px',
          color: hex(0xffb4b4),
          align: 'center',
          letterSpacing: 1,
          stroke: '#0a131c',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(200)
        .setResolution(2)
        .setAlpha(0.8);
    }

    this.input.once('pointerdown', () => {
      sfx.unlock();
      sfx.setEnabled(this.save.sound);
      sfx.setAmbient(biome.ambient);
    });

    this.cameras.main.fadeIn(300, 11, 17, 24);

    // Dev shortcut: /?debug=1&camp=1 jumps straight onto a camp for testing.
    const params = new URLSearchParams(window.location.search);
    if (params.has('camp') && params.has('debug')) {
      this.time.delayedCall(400, () => this.startClimb('new'));
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.backdrop.update(dt, 0);
    this.goat.update(dt, false);
  }

  private drawForeground(): void {
    // Painted camp clearing (its own raster layer).
    this.add
      .image(360, GAME_HEIGHT, 'camp-ground')
      .setOrigin(0.5, 1)
      .setDisplaySize(GAME_WIDTH, 360)
      .setDepth(-40);

    // Tent on the right, like a postcard camp.
    this.add
      .image(575, 1050, 'camp-tent')
      .setOrigin(0.5, 1)
      .setDisplaySize(250, 202)
      .setDepth(-35);

    this.add
      .image(590, 1014, 'glow')
      .setTint(0xffb347)
      .setScale(0.7)
      .setAlpha(0.32)
      .setDepth(-34);

    // Campfire glow + stones + animated flame.
    const glow = this.add
      .image(430, 1000, 'glow')
      .setTint(0xff9a45)
      .setScale(2.0)
      .setAlpha(0.46)
      .setDepth(-34);
    this.tweens.add({
      targets: glow,
      scale: 2.2,
      alpha: 0.56,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .image(430, 1044, 'camp-stones')
      .setOrigin(0.5, 1)
      .setDisplaySize(170, 48)
      .setDepth(-30);

    const fire = this.add
      .image(430, 1044, 'camp-fire-0')
      .setOrigin(0.5, 1)
      .setDisplaySize(70, 90)
      .setDepth(-29);
    let frame = 0;
    this.time.addEvent({
      delay: 150,
      loop: true,
      callback: () => {
        frame = (frame + 1) % MANIFEST.env.campFire.length;
        fire.setTexture(MANIFEST.env.campFire[frame]);
      },
    });
    this.tweens.add({
      targets: fire,
      scaleX: { from: 0.98, to: 1.04 },
      scaleY: { from: 1.02, to: 0.97 },
      duration: 260,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .particles(430, 982, 'dot', {
        speedY: { min: -70, max: -24 },
        speedX: { min: -18, max: 18 },
        lifespan: 1300,
        frequency: 190,
        scale: { start: 0.32, end: 0 },
        alpha: { start: 0.75, end: 0 },
        tint: 0xffb347,
      })
      .setDepth(-26);
  }

  private drawTitle(): void {
    const box = this.add.container(360, 236).setDepth(100).setAlpha(0);

    const sub = this.add
      .text(0, -132, 'AN ENDLESS CLIMB', {
        fontFamily: FONT,
        fontSize: '14px',
        color: hex(0xbfd2dd),
        letterSpacing: 7,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.9);

    const go = this.add
      .text(0, -58, 'GOAT', {
        fontFamily: SERIF,
        fontSize: '112px',
        fontStyle: 'bold',
        color: hex(0xf5efe2),
        letterSpacing: 10,
        stroke: '#0a131c',
        strokeThickness: 12,
        shadow: { offsetX: 0, offsetY: 7, color: '#0a1a12', blur: 10, fill: true },
      })
      .setOrigin(0.5)
      .setResolution(2);

    const mountain = this.add
      .text(0, 48, 'MOUNTAIN', {
        fontFamily: SERIF,
        fontSize: '56px',
        fontStyle: 'bold',
        color: hex(0xf5efe2),
        letterSpacing: 18,
        stroke: '#0a131c',
        strokeThickness: 8,
        shadow: { offsetX: 0, offsetY: 5, color: '#0a1a12', blur: 8, fill: true },
      })
      .setOrigin(0.5)
      .setResolution(2);

    const ornament = this.add
      .image(0, 96, 'ui-ornament')
      .setDisplaySize(192, 15)
      .setAlpha(0.9);

    box.add([sub, go, mountain, ornament]);
    this.tweens.add({
      targets: box,
      alpha: 1,
      y: 216,
      duration: 900,
      ease: 'Cubic.easeOut',
    });
  }

  private drawGoatRoster(): void {
    const selected = this.selectedGoat;
    const box = this.add.container(0, 0).setDepth(60).setAlpha(0);
    this.rosterChips = [];

    const label = this.add
      .text(360, 366, 'YOUR GOATS', {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(0xbfd2dd),
        letterSpacing: 5,
        stroke: '#0a131c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.8);
    box.add(label);

    GOATS.forEach((def, i) => {
      const x = 360 + (i - (GOATS.length - 1) / 2) * 100;
      const unlocked = def.rescueAtM === null || this.save.rescued.includes(def.id);
      const isSelected = def.id === this.save.goatId;
      const chip = this.add.container(x, 432).setScrollFactor(0);

      const chipBg = this.add
        .image(0, 0, isSelected ? 'ui-chip-selected' : 'ui-chip')
        .setDisplaySize(64, 64);
      const portrait = this.add
        .image(0, 1, getSkin(def.id).portraitKey)
        .setDisplaySize(48, 48);
      if (!unlocked) {
        chipBg.setAlpha(0.38);
        portrait.setAlpha(0.28).setTint(0x7d8b96);
      }
      chip.add([chipBg, portrait]);

      const nameText = this.add
        .text(0, 46, def.name, {
          fontFamily: FONT,
          fontSize: '10px',
          color: hex(isSelected ? 0xf5efe2 : 0xbfd2dd),
          stroke: '#0a131c',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setResolution(2);
      if (!unlocked) nameText.setAlpha(0.55);
      chip.add(nameText);

      let subText: Phaser.GameObjects.Text | undefined;
      if (def.rescueAtM !== null) {
        subText = this.add
          .text(0, 61, unlocked ? 'rescued' : `${def.rescueAtM}m`, {
            fontFamily: FONT,
            fontSize: '8px',
            color: hex(unlocked ? 0x8fbf9a : 0x8fa6b5),
          })
          .setOrigin(0.5)
          .setResolution(2);
        if (!unlocked) subText.setAlpha(0.6);
        chip.add(subText);
      }

      this.rosterChips.push({
        def,
        unlocked,
        bg: chipBg,
        portrait,
        name: nameText,
        sub: subText,
      });

      chip.setSize(84, 132);
      chip.setInteractive(
        new Phaser.Geom.Rectangle(0, 0, 84, 132),
        Phaser.Geom.Rectangle.Contains
      );
      chip.on('pointerup', () => {
        if (!unlocked) {
          this.showGoatHint(def);
          return;
        }
        if (def.id === this.save.goatId) {
          sfx.click();
          return;
        }
        this.selectGoat(def);
      });
      chip.on('pointerover', () => {
        if (unlocked) this.tweens.add({ targets: chip, scaleX: 1.06, scaleY: 1.06, duration: 100 });
      });
      chip.on('pointerout', () => {
        this.tweens.add({ targets: chip, scaleX: 1, scaleY: 1, duration: 100 });
      });

      box.add(chip);
    });

    const infoPanel = this.add
      .nineslice(360, 560, 'ui-hint', undefined, 566, 112, 26, 26, 26, 26)
      .setAlpha(0.72);
    box.add(infoPanel);

    this.goatTagline = this.add
      .text(360, 520, `${selected.name} · ${selected.tagline}`, {
        fontFamily: FONT,
        fontSize: '13px',
        color: hex(0xf5efe2),
        letterSpacing: 1,
        stroke: '#0a131c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.92);
    box.add(this.goatTagline);

    this.goatStats = this.add
      .text(360, 542, this.goatStatsText(), {
        fontFamily: FONT,
        fontSize: '10px',
        color: hex(0xffe9a8),
        letterSpacing: 2,
        stroke: '#0a131c',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.9);
    box.add(this.goatStats);

    this.goatBlurb = this.add
      .text(360, 562, selected.blurb, {
        fontFamily: FONT,
        fontSize: '11px',
        color: hex(0xd8e6ee),
        align: 'center',
        wordWrap: { width: 500 },
        lineSpacing: 2,
        stroke: '#0a131c',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setResolution(2)
      .setAlpha(0.88);
    box.add(this.goatBlurb);

    this.gearSummary = this.add
      .text(360, 604, this.gearText(), {
        fontFamily: FONT,
        fontSize: '10px',
        color: hex(0xbfd2c0),
        letterSpacing: 2,
        stroke: '#0a131c',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.9);
    box.add(this.gearSummary);

    this.tweens.add({ targets: box, alpha: 1, duration: 600, delay: 300 });
  }

  private goatStatsText(def = this.selectedGoat): string {
    const power = def.power;
    const grip = def.grip;
    const pct = (v: number): string => {
      const delta = Math.round((v - 1) * 100);
      return delta > 0 ? `+${delta}%` : delta < 0 ? `${delta}%` : 'base';
    };
    return `LAUNCH ${power.toFixed(2)}× (${pct(power)})  ·  GRIP ${grip.toFixed(2)}× (${pct(grip)})`;
  }

  private gearText(): string {
    const bonuses = activeSetBonuses(this.save);
    return bonuses.length
      ? `GEAR · ${bonuses.map((b) => `${b.name} ${b.pieces}/3`).join(' · ')}`
      : 'GEAR · no set bonus';
  }

  private updateRosterSelection(): void {
    for (const chip of this.rosterChips) {
      const isSelected = chip.def.id === this.save.goatId;
      chip.bg.setTexture(isSelected ? 'ui-chip-selected' : 'ui-chip');
      chip.portrait.setTexture(getSkin(chip.def.id).portraitKey);
      chip.name.setColor(hex(isSelected ? 0xf5efe2 : 0xbfd2dd));
      if (chip.sub) {
        chip.sub.setColor(hex(isSelected ? 0xffe9a8 : chip.unlocked ? 0x8fbf9a : 0x8fa6b5));
      }
      if (!chip.unlocked) {
        chip.bg.setAlpha(0.38);
        chip.portrait.setAlpha(0.28).setTint(0x7d8b96);
        chip.name.setAlpha(0.55);
      } else {
        chip.bg.setAlpha(1);
        chip.portrait.setAlpha(1).clearTint();
        chip.name.setAlpha(1);
      }
    }
  }

  private selectGoat(def: GoatDef): void {
    this.save.goatId = def.id;
    this.selectedGoat = def;
    SaveData.write(this.save);
    sfx.click();

    this.goat.destroy();
    this.goat = new Goat(this, 300, 1044, def.id, gearLook(this.save.equipped));
    this.goat.face(1);

    this.goatTagline?.setText(`${def.name} · ${def.tagline}`);
    this.goatStats?.setText(this.goatStatsText(def));
    this.goatBlurb?.setText(def.blurb);
    this.gearSummary?.setText(this.gearText());
    this.updateRosterSelection();
  }

  private updateGearSummary(): void {
    this.gearSummary?.setText(this.gearText());
  }

  private openLoadout(): void {
    sfx.click();
    new LoadoutPanel(this, this.save, {
      onChange: () => {
        this.updateGearSummary();
        this.goat.setLook(gearLook(this.save.equipped));
      },
    });
  }

  private showGoatHint(def: GoatDef): void {
    sfx.click();
    const text = this.add
      .text(360, 566, `Find ${def.name} above ${def.rescueAtM}m`, {
        fontFamily: FONT,
        fontSize: '13px',
        color: hex(0xffe9a8),
        stroke: '#0a131c',
        strokeThickness: 4,
        letterSpacing: 1,
      })
      .setOrigin(0.5)
      .setDepth(200)
      .setResolution(2)
      .setAlpha(0);

    this.tweens.add({
      targets: text,
      alpha: 1,
      duration: 200,
      hold: 1300,
      yoyo: true,
      onComplete: () => text.destroy(),
    });
  }

  private drawStats(): void {
    const best = Math.round(this.save.bestAltitude);
    const bestText = this.add
      .text(360, 646, `BEST CLIMB · ${best} m`, {
        fontFamily: FONT,
        fontSize: '15px',
        color: hex(0xe8f1f5),
        letterSpacing: 4,
        stroke: '#0a131c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0);

    const perfectText = this.add
      .text(360, 674, `PERFECT LANDINGS · ${this.save.totalPerfects}`, {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(0xbfd2dd),
        letterSpacing: 2,
        stroke: '#0a131c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0);

    this.tweens.add({ targets: [bestText, perfectText], alpha: 1, duration: 600, delay: 500 });
  }

  private drawButtons(): void {
    const cp = this.save.checkpoint;
    const buttons: Phaser.GameObjects.Container[] = [];

    const loadout = makeButton(this, 360, 720, 'LOADOUT', () => this.openLoadout(), {
      primary: false,
      width: 260,
      height: 52,
      fontSize: 18,
    });
    buttons.push(loadout);

    if (cp) {
      const cont = makeButton(this, 360, 800, 'CONTINUE', () => this.startClimb('continue'), {
        primary: true,
        sub: `Camp · ${Math.round(cp.altitude)} m`,
      });
      buttons.push(cont);
    }

    const fresh = makeButton(
      this,
      360,
      cp ? 906 : 824,
      'NEW ASCENT',
      () => this.startClimb('new'),
      {
        primary: !cp,
        width: 380,
        height: 86,
        sub: cp ? 'a fresh mountain' : 'begin the climb',
      }
    );
    buttons.push(fresh);

    for (const [i, b] of buttons.entries()) {
      b.setAlpha(0);
      b.y += 18;
      this.tweens.add({
        targets: b,
        alpha: 1,
        y: b.y - 18,
        duration: 550,
        delay: 260 + i * 90,
        ease: 'Cubic.easeOut',
      });
    }
  }

  private drawFooter(): void {
    this.add
      .text(360, 1158, 'HOLD & DRAG to aim  ·  RELEASE to launch', {
        fontFamily: FONT,
        fontSize: '13px',
        color: hex(0xd8e6ee),
        letterSpacing: 1,
        stroke: '#0a131c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.82);

    this.add
      .text(360, 1184, 'TAP as you land for a PERFECT landing', {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(0xa9c0cf),
        letterSpacing: 1,
        stroke: '#0a131c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.72);

    const sound = this.add
      .text(GAME_WIDTH - 26, GAME_HEIGHT - 18, this.save.sound ? 'SOUND ON' : 'SOUND OFF', {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(0x8fa6b5),
        letterSpacing: 1,
      })
      .setOrigin(1, 1)
      .setResolution(2)
      .setAlpha(0.75)
      .setInteractive({ useHandCursor: true });

    sound.on('pointerup', () => {
      this.save.sound = !this.save.sound;
      SaveData.write(this.save);
      sfx.unlock();
      sfx.setEnabled(this.save.sound);
      if (this.save.sound) sfx.click();
      sound.setText(this.save.sound ? 'SOUND ON' : 'SOUND OFF');
      sound.setAlpha(this.save.sound ? 0.75 : 0.5);
    });

    let resetArmed = false;
    let resetTimer: Phaser.Time.TimerEvent | null = null;
    const reset = this.add
      .text(24, GAME_HEIGHT - 18, 'RESET SAVE', {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(0x8fa6b5),
        letterSpacing: 1,
      })
      .setOrigin(0, 1)
      .setResolution(2)
      .setAlpha(0.55)
      .setInteractive({ useHandCursor: true });

    reset.on('pointerup', () => {
      if (!resetArmed) {
        resetArmed = true;
        reset.setText('TAP AGAIN TO RESET').setColor('#ffb4b4');
        resetTimer?.remove();
        resetTimer = this.time.delayedCall(2600, () => {
          resetArmed = false;
          reset.setText('RESET SAVE').setColor(hex(0x8fa6b5));
        });
        return;
      }
      resetTimer?.remove();
      SaveData.reset();
      sfx.click();
      this.scene.restart();
    });

    this.add
      .text(360, GAME_HEIGHT - 16, 'v0.5.0', {
        fontFamily: FONT,
        fontSize: '10px',
        color: hex(0x8fa6b5),
        letterSpacing: 1,
      })
      .setOrigin(0.5, 1)
      .setResolution(2)
      .setAlpha(0.35);
  }

  private startClimb(mode: 'new' | 'continue'): void {
    sfx.unlock();
    sfx.setEnabled(this.save.sound);
    sfx.click();
    this.cameras.main.fadeOut(220, 11, 17, 24);
    this.time.delayedCall(230, () => this.scene.start('ClimbScene', { mode }));
  }
}
