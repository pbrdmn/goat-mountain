import Phaser from 'phaser';
import { assetStatus } from '../assets/status';
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';
import { BIOMES } from '../data/biomes';
import { DEFAULT_GOAT } from '../data/goats';
import { Backdrop } from '../objects/Backdrop';
import { createGoat, type GoatLike } from '../objects/goatFactory';
import { SaveData } from '../systems/SaveData';
import { makeButton } from '../ui/Button';
import { sfx } from '../util/audio';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const hex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

export default class BaseCampScene extends Phaser.Scene {
  private save = SaveData.load();
  private backdrop!: Backdrop;
  private goat!: GoatLike;

  constructor() {
    super('BaseCampScene');
  }

  create(): void {
    this.save = SaveData.load();
    const biome = BIOMES[0];

    this.backdrop = new Backdrop(this, biome);
    this.drawForeground();
    this.goat = createGoat(this, 360, 1044, DEFAULT_GOAT.id);
    this.goat.face(1);
    this.drawTitle();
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

  private drawStats(): void {
    const best = Math.round(this.save.bestAltitude);
    const bestText = this.add
      .text(360, 500, `BEST CLIMB · ${best} m`, {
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
      .text(360, 528, `PERFECT LANDINGS · ${this.save.totalPerfects}`, {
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

    if (cp) {
      const cont = makeButton(this, 360, 760, 'CONTINUE', () => this.startClimb('continue'), {
        primary: true,
        sub: `Camp · ${Math.round(cp.altitude)} m`,
      });
      buttons.push(cont);
    }

    const fresh = makeButton(
      this,
      360,
      cp ? 866 : 776,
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
