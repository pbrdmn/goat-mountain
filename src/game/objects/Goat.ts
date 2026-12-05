import Phaser from 'phaser';

const lerp = (a: number, b: number, t: number): number => a + (b - a) * Math.min(1, Math.max(0, t));

export interface GoatLook {
  hat?: number;
  cape?: number;
  boots?: number;
}

/**
 * The goat is a tiny vector puppet with a feet-anchored root.
 * Squash/stretch scales around the feet so it always feels planted.
 */
export class Goat {
  readonly scene: Phaser.Scene;
  readonly root: Phaser.GameObjects.Container;
  private readonly squash: Phaser.GameObjects.Container;
  private readonly body: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Ellipse;

  x: number;
  y: number;
  vx = 0;
  vy = 0;
  grounded = true;

  private facing = 1;
  private sx = 1;
  private sy = 1;
  private tilt = 0;
  private aimPower = 0;
  private bobT = 0;
  private look: GoatLook;
  private capeGfx: Phaser.GameObjects.Graphics;
  private frontGfx: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    scarfColor = 0xc9524f,
    look: GoatLook = {}
  ) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.look = look;

    this.shadow = scene.add.ellipse(x, y + 3, 56, 14, 0x000000, 0.22).setDepth(9);

    this.root = scene.add.container(x, y).setDepth(10);
    this.squash = scene.add.container(0, 0);
    this.body = scene.add.container(0, -30);
    this.root.add(this.squash);
    this.squash.add(this.body);

    this.capeGfx = scene.make.graphics({}, false);
    this.body.add(this.capeGfx);

    const g = scene.make.graphics({}, false);

    // Tail
    g.fillStyle(0xe3d4b3, 1);
    g.fillTriangle(-26, -8, -40, -20, -25, -21);

    // Legs
    for (const lx of [-20, -6, 8, 20]) {
      g.fillStyle(0xd9cdb8, 1);
      g.fillRoundedRect(lx, 11, 8, 21, 4);
      g.fillStyle(0x3a332b, 1);
      g.fillRoundedRect(lx, 26, 8, 6, 2);
    }

    // Body
    g.fillStyle(0xf2e9d8, 1);
    g.fillEllipse(0, 0, 58, 40);
    g.lineStyle(3, 0x2c2823, 0.85);
    g.strokeEllipse(0, 0, 58, 40);

    // Neck + head
    g.fillStyle(0xf2e9d8, 1);
    g.fillTriangle(12, -12, 34, -20, 29, 5);
    g.fillEllipse(31, -11, 32, 26);
    g.fillEllipse(44, -7, 20, 17);
    g.lineStyle(3, 0x2c2823, 0.85);
    g.strokeEllipse(31, -11, 32, 26);
    g.strokeEllipse(44, -7, 20, 17);

    // Ear
    g.fillStyle(0xf2e9d8, 1);
    g.fillTriangle(20, -19, 6, -27, 17, -7);
    g.lineStyle(2.5, 0x2c2823, 0.75);
    g.strokeTriangle(20, -19, 6, -27, 17, -7);

    // Horns (outline first, then cream)
    const horns: Array<Array<[number, number]>> = [
      [
        [26, -23],
        [20, -35],
        [25, -46],
        [35, -50],
      ],
      [
        [38, -22],
        [44, -33],
        [53, -39],
        [61, -37],
      ],
    ];
    for (const horn of horns) {
      g.lineStyle(9, 0x2c2823, 0.8);
      g.beginPath();
      g.moveTo(horn[0][0], horn[0][1]);
      for (let i = 1; i < horn.length; i += 1) g.lineTo(horn[i][0], horn[i][1]);
      g.strokePath();
      g.lineStyle(5, 0xe8d9b8, 1);
      g.beginPath();
      g.moveTo(horn[0][0], horn[0][1]);
      for (let i = 1; i < horn.length; i += 1) g.lineTo(horn[i][0], horn[i][1]);
      g.strokePath();
    }

    // Eye + nose + mouth
    g.fillStyle(0x1a2229, 1);
    g.fillCircle(38, -13, 3.6);
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(39, -14, 1.2);
    g.fillStyle(0x1a2229, 1);
    g.fillCircle(51, -4, 2.2);
    g.lineStyle(2, 0x2c2823, 0.6);
    g.lineBetween(48, 2, 53, 1);

    // Beard
    g.fillStyle(0xe8d9b8, 1);
    g.fillTriangle(44, 2, 49, 17, 39, 9);
    g.lineStyle(2, 0x2c2823, 0.6);
    g.strokeTriangle(44, 2, 49, 17, 39, 9);

    // Bandana + bell
    g.fillStyle(scarfColor, 1);
    g.fillTriangle(14, -10, 35, -3, 16, 7);
    g.fillTriangle(17, 3, 3, 12, 10, 0);
    g.fillStyle(0xf2c14e, 1);
    g.fillCircle(22, 6, 4);
    g.lineStyle(1.5, 0x8a6a1f, 0.9);
    g.strokeCircle(22, 6, 4);

    this.body.add(g);

    this.frontGfx = scene.make.graphics({}, false);
    this.body.add(this.frontGfx);
    this.redrawLook();
  }

  setLook(look: GoatLook): void {
    this.look = look;
    this.redrawLook();
  }

  private redrawLook(): void {
    this.capeGfx.clear();
    this.frontGfx.clear();

    if (this.look.cape !== undefined) {
      this.capeGfx.fillStyle(this.look.cape, 0.9);
      this.capeGfx.fillTriangle(-16, -32, -37, 10, -2, 4);
      this.capeGfx.fillStyle(this.look.cape, 0.5);
      this.capeGfx.fillTriangle(-12, -30, -29, 6, -6, 0);
    }

    if (this.look.boots !== undefined) {
      for (const lx of [-20, -6, 8, 20]) {
        this.frontGfx.fillStyle(this.look.boots, 1);
        this.frontGfx.fillRoundedRect(lx - 1, 21, 10, 7, 2);
        this.frontGfx.fillStyle(0xffffff, 0.16);
        this.frontGfx.fillRoundedRect(lx, 22, 8, 2, 1);
      }
    }

    if (this.look.hat !== undefined) {
      this.frontGfx.fillStyle(this.look.hat, 1);
      this.frontGfx.fillEllipse(31, -23, 27, 11);
      this.frontGfx.fillRoundedRect(18, -26, 27, 5, 2);
      this.frontGfx.fillStyle(0xffffff, 0.18);
      this.frontGfx.fillEllipse(31, -24, 12, 4);
    }
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  setAimPower(power: number): void {
    this.aimPower = Math.min(1, Math.max(0, power));
  }

  face(direction: -1 | 1): void {
    this.facing = direction;
  }

  launchPulse(): void {
    this.sx = 0.88;
    this.sy = 1.18;
    this.grounded = false;
  }

  landPulse(perfect: boolean): void {
    this.sx = perfect ? 1.22 : 1.16;
    this.sy = perfect ? 0.78 : 0.84;
    this.grounded = true;
    this.aimPower = 0;
  }

  perfectFlash(): void {
    const flash = this.scene.add
      .image(this.x, this.y - 26, 'glow')
      .setTint(0xffe9a8)
      .setDepth(11)
      .setScale(0.3)
      .setAlpha(0.9);

    this.scene.tweens.add({
      targets: flash,
      scale: 1.8,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => flash.destroy(),
    });
  }

  update(dt: number, aiming: boolean): void {
    this.root.setPosition(this.x, this.y);

    this.shadow.setVisible(this.grounded);
    if (this.grounded) this.shadow.setPosition(this.x, this.y + 3);

    if (!this.grounded) {
      if (this.vx > 40) this.facing = 1;
      else if (this.vx < -40) this.facing = -1;
    }

    let targetTilt = 0;
    if (!this.grounded) {
      targetTilt =
        Phaser.Math.Clamp((this.vx / 1500) * 14, -16, 16) + (this.vy > 0 ? 5 : -4);
    }
    this.tilt = lerp(this.tilt, targetTilt, dt * 9);
    this.body.setAngle(this.tilt);

    if (aiming) {
      this.sx = 1 + this.aimPower * 0.17;
      this.sy = 1 - this.aimPower * 0.24;
    } else {
      this.sx = lerp(this.sx, 1, dt * 11);
      this.sy = lerp(this.sy, 1, dt * 11);
    }
    this.squash.setScale(this.facing * this.sx, this.sy);

    if (this.grounded && !aiming) {
      this.bobT += dt;
      this.body.y = -30 + Math.sin(this.bobT * 3.2) * 1.2;
    } else {
      this.body.y = -30;
    }
  }

  destroy(): void {
    this.root.destroy();
    this.shadow.destroy();
  }
}
