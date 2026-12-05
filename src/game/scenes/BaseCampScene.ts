import Phaser from 'phaser';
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

export default class BaseCampScene extends Phaser.Scene {
  private save = SaveData.load();
  private backdrop!: Backdrop;
  private goat!: Goat;
  private gearSummary?: Phaser.GameObjects.Text;

  constructor() {
    super('BaseCampScene');
  }

  create(): void {
    this.save = SaveData.load();
    const biome = BIOMES[0];

    this.backdrop = new Backdrop(this, biome);
    this.drawForeground();
    const selected = getGoat(this.save.goatId);
    this.goat = new Goat(this, 505, 1042, selected.scarf, gearLook(this.save.equipped));
    this.goat.face(-1);
    this.drawTitle();
    this.drawGoatRoster();
    this.drawStats();
    this.drawButtons();
    this.drawFooter();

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
    const g = this.add.graphics().setDepth(-40);

    // Rolling camp hills.
    g.fillStyle(0x1c382c, 1);
    g.fillRoundedRect(-120, 1040, 960, 420, 100);
    g.fillStyle(0x10231b, 1);
    g.fillRoundedRect(-120, 1120, 960, 340, 120);
    g.fillStyle(0x2b533c, 1);
    g.fillRoundedRect(-120, 1038, 960, 14, 7);

    // Grass tufts.
    for (let i = -40; i < 800; i += 34) {
      const h = 5 + ((i * 7) % 9);
      g.fillStyle(0x2b533c, 0.9);
      g.fillTriangle(i, 1040, i + 4, 1040 - h, i + 8, 1040);
    }

    // Tent.
    const tent = this.add.graphics().setDepth(-35);
    tent.fillStyle(0x1f3d35, 1);
    tent.fillTriangle(40, 1042, 190, 1042, 115, 918);
    tent.fillStyle(0x17302a, 1);
    tent.fillTriangle(115, 918, 190, 1042, 138, 1042);
    tent.fillStyle(0x0d1a15, 1);
    tent.fillTriangle(94, 1042, 136, 1042, 115, 972);
    tent.lineStyle(4, 0x2f5a48, 1);
    tent.lineBetween(115, 920, 115, 1042);
    tent.fillStyle(0x2f5a48, 1);
    tent.fillTriangle(115, 920, 115, 944, 155, 932);

    this.add
      .image(115, 1024, 'glow')
      .setTint(0xffb347)
      .setScale(0.6)
      .setAlpha(0.35)
      .setDepth(-34);

    // Campfire glow + logs.
    const glow = this.add
      .image(358, 1002, 'glow')
      .setTint(0xff9a45)
      .setScale(1.6)
      .setAlpha(0.42)
      .setDepth(-34);
    this.tweens.add({
      targets: glow,
      scale: 1.75,
      alpha: 0.52,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const fire = this.add.graphics().setDepth(-30);
    fire.lineStyle(11, 0x4a3524, 1);
    fire.lineBetween(326, 1040, 390, 1030);
    fire.lineBetween(326, 1030, 390, 1042);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      fire.fillStyle(0x3b3a38, 1);
      fire.fillCircle(358 + Math.cos(a) * 26, 1036 + Math.sin(a) * 7, 5);
    }

    const flameA = this.add.ellipse(358, 1004, 34, 58, 0xff6b35, 0.95).setDepth(-29);
    const flameB = this.add.ellipse(352, 1010, 22, 42, 0xffb347, 0.95).setDepth(-28);
    const flameC = this.add.ellipse(362, 1012, 13, 28, 0xffe08a, 0.95).setDepth(-27);
    this.tweens.add({
      targets: [flameA, flameB, flameC],
      scaleY: { from: 0.9, to: 1.14 },
      scaleX: { from: 1.04, to: 0.93 },
      alpha: { from: 0.85, to: 1 },
      duration: 260,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .particles(358, 996, 'dot', {
        speedY: { min: -70, max: -24 },
        speedX: { min: -18, max: 18 },
        lifespan: 1300,
        frequency: 190,
        scale: { start: 0.32, end: 0 },
        alpha: { start: 0.75, end: 0 },
        tint: 0xffb347,
      })
      .setDepth(-26);

    // A few foreground stones.
    const stones = this.add.graphics().setDepth(-25);
    stones.fillStyle(0x24302b, 1);
    stones.fillEllipse(270, 1044, 24, 10);
    stones.fillEllipse(452, 1048, 18, 8);
    stones.fillEllipse(620, 1042, 28, 11);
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
        shadow: { offsetX: 0, offsetY: 8, color: '#000000', blur: 18, fill: true },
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
        shadow: { offsetX: 0, offsetY: 6, color: '#000000', blur: 14, fill: true },
      })
      .setOrigin(0.5)
      .setResolution(2);

    const ornament = this.add.graphics();
    ornament.lineStyle(2, 0xf5efe2, 0.28);
    ornament.lineBetween(-96, 96, 96, 96);
    ornament.fillStyle(0xf5efe2, 0.5);
    ornament.fillCircle(0, 96, 3);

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
    const selected = getGoat(this.save.goatId);
    const box = this.add.container(0, 0).setDepth(60).setAlpha(0);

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

      const g = this.add.graphics();
      g.fillStyle(isSelected ? 0x1a2b3a : 0x0e1a24, 0.95);
      g.fillCircle(0, 0, 34);
      g.lineStyle(isSelected ? 3.5 : 1.5, isSelected ? 0xffe9a8 : 0xffffff, isSelected ? 1 : 0.12);
      g.strokeCircle(0, 0, 34);

      // A tiny goat head badge.
      g.fillStyle(0xf2e9d8, 1);
      g.fillEllipse(0, 5, 30, 22);
      g.fillEllipse(10, -3, 18, 15);
      g.lineStyle(3.5, 0xe8d9b8, 1);
      g.lineBetween(5, -10, 1, -20);
      g.lineBetween(13, -10, 17, -20);
      g.fillStyle(def.scarf, 1);
      g.fillTriangle(-8, 6, 8, 10, -6, 12);
      g.fillStyle(0x1a2229, 1);
      g.fillCircle(15, -3, 1.9);
      if (!unlocked) g.setAlpha(0.38);
      chip.add(g);

      const name = this.add
        .text(0, 46, def.name, {
          fontFamily: FONT,
          fontSize: '10px',
          color: hex(isSelected ? 0xf5efe2 : 0xbfd2dd),
          stroke: '#0a131c',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setResolution(2);
      if (!unlocked) name.setAlpha(0.55);
      chip.add(name);

      if (def.rescueAtM !== null) {
        const sub = this.add
          .text(0, 61, unlocked ? 'rescued' : `${def.rescueAtM}m`, {
            fontFamily: FONT,
            fontSize: '8px',
            color: hex(unlocked ? 0x8fbf9a : 0x8fa6b5),
          })
          .setOrigin(0.5)
          .setResolution(2);
        if (!unlocked) sub.setAlpha(0.6);
        chip.add(sub);
      }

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
        this.save.goatId = def.id;
        SaveData.write(this.save);
        sfx.click();
        this.scene.restart();
      });
      chip.on('pointerover', () => {
        if (unlocked) this.tweens.add({ targets: chip, scaleX: 1.06, scaleY: 1.06, duration: 100 });
      });
      chip.on('pointerout', () => {
        this.tweens.add({ targets: chip, scaleX: 1, scaleY: 1, duration: 100 });
      });

      box.add(chip);
    });

    const tagline = this.add
      .text(360, 522, `${selected.name} · ${selected.tagline}`, {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(0xbfd2dd),
        letterSpacing: 1,
        stroke: '#0a131c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.8);
    box.add(tagline);

    const bonuses = activeSetBonuses(this.save);
    const gearText = bonuses.length
      ? `GEAR · ${bonuses.map((b) => `${b.name} ${b.pieces}/3`).join(' · ')}`
      : 'GEAR · no set bonus';
    this.gearSummary = this.add
      .text(360, 552, gearText, {
        fontFamily: FONT,
        fontSize: '10px',
        color: hex(0x8fa6b5),
        letterSpacing: 2,
        stroke: '#0a131c',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.8);
    box.add(this.gearSummary);

    this.tweens.add({ targets: box, alpha: 1, duration: 600, delay: 300 });
  }

  private updateGearSummary(): void {
    const bonuses = activeSetBonuses(this.save);
    const text = bonuses.length
      ? `GEAR · ${bonuses.map((b) => `${b.name} ${b.pieces}/3`).join(' · ')}`
      : 'GEAR · no set bonus';
    this.gearSummary?.setText(text);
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
      .text(360, GAME_HEIGHT - 16, 'v0.2.0', {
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
