import Phaser from 'phaser';
import * as THREE from 'three';

/**
 * The hero goat as a real low-poly 3D model, rendered offscreen with three.js
 * and blitted into a Phaser canvas texture each frame. Flat-shaded Lambert
 * materials with a warm hemisphere light give the storybook picture-book look;
 * the pose driver folds joints in 3D so the body lean, crouch coil, flight
 * tuck and landing brace are true rotations, not 2D approximations.
 *
 * Enabled with ?g3d=1 via objects/goatFactory.ts.
 */

const TEX = 220;
/** Sprite display size in design px. */
const SPRITE_PX = 140;
/** World units spanned by the render frame. */
const SPAN = 3.4;
const UNITS_PER_PX = SPAN / SPRITE_PX;
/** World height of the camera centre, so feet sit inside the frame. */
const CAM_Y = 1.4;
/** Screen px from root (feet) to sprite centre. */
const FEET_OFFSET = CAM_Y / UNITS_PER_PX;

const PALETTE = {
  cream: 0xfff9ec,
  light: 0xfffdf6,
  shade: 0xf2dfc6,
  horn: 0xa06c40,
  hornDark: 0x6b4526,
  hoof: 0x50392a,
  ear: 0xf0a181,
  nose: 0xe2907c,
  eye: 0x2f2018,
  white: 0xfffdf6,
};

interface HipRig {
  hip: THREE.Group;
  knee: THREE.Group;
  back: boolean;
  phase: number;
}

type GoatState = 'idle' | 'crouch' | 'jump' | 'fall' | 'land';

interface VariantStyle {
  bounce: number;
  head: number;
}

const VARIANT_STYLES: VariantStyle[] = [
  { bounce: 1.0, head: 0.8 },
  { bounce: 0.82, head: 1.15 },
  { bounce: 1.18, head: 0.65 },
  { bounce: 1.05, head: 1.5 },
  { bounce: 0.75, head: 1.9 },
  { bounce: 1.35, head: 2.2 },
];

const lambert = (color: number): THREE.MeshLambertMaterial =>
  new THREE.MeshLambertMaterial({ color, flatShading: true });

function mesh(
  geo: THREE.BufferGeometry,
  color: number,
  parent: THREE.Object3D,
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const m = new THREE.Mesh(geo, lambert(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

/** Low-poly chibi goat: capsule torso with a neck, big head, stubby legs. */
function buildGoatMesh(): {
  root: THREE.Group;
  torso: THREE.Group;
  headG: THREE.Group;
  tailG: THREE.Group;
  hips: HipRig[];
} {
  const root = new THREE.Group();
  const torso = new THREE.Group();
  torso.position.set(0, 1.37, 0);
  root.add(torso);

  // Barrel torso: deeper than wide, narrower side-to-side, so it reads as a
  // body rather than a blimp.
  const body = mesh(new THREE.CapsuleGeometry(0.42, 0.55, 3, 7), PALETTE.cream, torso);
  body.rotation.z = Math.PI / 2;
  body.scale.set(1, 1.0, 0.78);

  // Neck wedge joining body and head so the silhouette connects.
  const neck = mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.42, 6), PALETTE.cream, torso, 0.52, 0.32, 0);
  neck.rotation.z = -0.6;

  const headG = new THREE.Group();
  headG.position.set(0.72, 0.62, 0);
  torso.add(headG);
  const skull = mesh(new THREE.SphereGeometry(0.48, 7, 5), PALETTE.cream, headG);
  skull.scale.set(1.0, 0.95, 0.9);
  const muzzle = mesh(new THREE.SphereGeometry(0.22, 6, 5), PALETTE.light, headG, 0.38, -0.13, 0);
  muzzle.scale.set(1.2, 0.8, 0.8);
  mesh(new THREE.SphereGeometry(0.065, 5, 5), PALETTE.nose, headG, 0.55, -0.09, 0);
  for (const side of [1, -1]) {
    // Flattened eye sitting on the skull surface with a big catchlight.
    const eye = mesh(new THREE.SphereGeometry(0.12, 6, 6), PALETTE.eye, headG, 0.28, 0.1, side * 0.36);
    eye.scale.set(0.9, 1.0, 0.5);
    mesh(new THREE.SphereGeometry(0.05, 5, 5), PALETTE.white, headG, 0.34, 0.17, side * 0.42);
    mesh(new THREE.SphereGeometry(0.022, 4, 4), PALETTE.white, headG, 0.23, 0.03, side * 0.43);

    const ear = mesh(new THREE.ConeGeometry(0.16, 0.4, 4), PALETTE.cream, headG, -0.02, 0.34, side * 0.34);
    ear.scale.set(1, 1, 0.4);
    ear.rotation.set(side * 0.8, 0, -0.4);
    const inner = mesh(new THREE.ConeGeometry(0.1, 0.28, 4), PALETTE.ear, headG, 0.0, 0.34, side * 0.35);
    inner.scale.set(1, 1, 0.35);
    inner.rotation.set(side * 0.8, 0, -0.4);

    // Horns: two cone segments sweeping back-up, base embedded in the skull.
    const h1 = mesh(new THREE.ConeGeometry(0.1, 0.26, 5), PALETTE.horn, headG, 0.0, 0.42, side * 0.14);
    h1.rotation.set(side * 0.12, 0, 0.5);
    const h2 = mesh(new THREE.ConeGeometry(0.07, 0.22, 5), PALETTE.hornDark, headG, -0.1, 0.6, side * 0.14);
    h2.rotation.set(side * 0.12, 0, 0.95);
  }
  const beard = mesh(new THREE.ConeGeometry(0.08, 0.2, 4), PALETTE.light, headG, 0.4, -0.34, 0);
  beard.rotation.z = Math.PI;

  const tailG = new THREE.Group();
  tailG.position.set(-0.8, 0.2, 0);
  torso.add(tailG);
  const tail = mesh(new THREE.ConeGeometry(0.12, 0.32, 4), PALETTE.light, tailG, 0, 0.13, 0);
  tail.rotation.z = 0.8;

  const hips: HipRig[] = [];
  const legSpecs: Array<[number, boolean, number]> = [
    [-0.34, true, 0],
    [-0.12, true, 1.7],
    [0.16, false, 0.8],
    [0.36, false, 2.4],
  ];
  legSpecs.forEach(([x, back, phase], i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(x, -0.42, side * 0.26);
    torso.add(hip);
    const thigh = mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.4, 6), PALETTE.cream, hip, 0, -0.2, 0);
    thigh.scale.set(1, 1, 0.9);
    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    hip.add(knee);
    mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.36, 6), PALETTE.shade, knee, 0, -0.18, 0);
    const hoof = mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 6), PALETTE.hoof, knee, 0, -0.44, 0);
    hoof.scale.set(1, 1, 1.15);
    hips.push({ hip, knee, back, phase });
  });

  return { root, torso, headG, tailG, hips };
}

export class Goat3d {
  readonly scene: Phaser.Scene;
  readonly root: Phaser.GameObjects.Container;
  readonly skinId: string;

  x: number;
  y: number;
  vx = 0;
  vy = 0;
  grounded = true;

  private readonly tex: Phaser.Textures.CanvasTexture;
  private readonly c2d: CanvasRenderingContext2D;
  private readonly img: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly tscene: THREE.Scene;
  private readonly tcam: THREE.OrthographicCamera;
  private readonly model: ReturnType<typeof buildGoatMesh>;

  private facing = 1;
  private sx = 1;
  private sy = 1;
  private aimPower = 0;
  private aimPullX = 0;
  private aimPullY = 0;
  private bobT = 0;

  private state: GoatState = 'idle';
  private stateTime = 0;
  private variant = 0;
  private commonBag: number[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number, goatId: string) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.skinId = goatId;

    this.tex = scene.textures.createCanvas('goat3d', TEX, TEX)!;
    this.c2d = this.tex.context;

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(TEX, TEX, false);
    this.renderer.setClearColor(0x000000, 0);

    this.tscene = new THREE.Scene();
    const half = SPAN * 0.5;
    this.tcam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 20);
    this.tcam.position.set(0, CAM_Y, 8);
    this.tcam.lookAt(0, CAM_Y, 0);

    this.tscene.add(new THREE.HemisphereLight(0xfff6e6, 0xc9b295, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 0.85);
    sun.position.set(2, 3, 4);
    this.tscene.add(sun);

    this.model = buildGoatMesh();
    this.tscene.add(this.model.root);

    this.shadow = scene.add
      .image(x, y + 1, 'goat-shadow')
      .setDepth(9)
      .setDisplaySize(60, 16)
      .setAlpha(0.72);

    this.root = scene.add.container(x, y).setDepth(10);
    this.img = scene.add.image(0, -FEET_OFFSET, 'goat3d').setDisplaySize(SPRITE_PX, SPRITE_PX);
    this.img.setOrigin(0.5);
    this.root.add(this.img);
  }

  setAimPower(power: number): void {
    this.aimPower = Math.min(1, Math.max(0, power));
  }

  setAimPull(pullX: number, pullY: number): void {
    this.aimPullX = pullX;
    this.aimPullY = pullY;
    if (pullX > 6) this.facing = -1;
    else if (pullX < -6) this.facing = 1;
  }

  face(direction: -1 | 1): void {
    this.facing = direction;
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  launchPulse(): void {
    this.sx = 0.88;
    this.sy = 1.18;
    this.grounded = false;
    this.state = 'jump';
    this.stateTime = 0;
    this.rollVariant();
  }

  landPulse(perfect: boolean): void {
    this.sx = perfect ? 1.22 : 1.16;
    this.sy = perfect ? 0.78 : 0.84;
    this.grounded = true;
    this.aimPower = 0;
    this.state = 'land';
    this.stateTime = 0;
    this.aimPullX = 0;
    this.aimPullY = 0;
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
    if (this.grounded) this.shadow.setPosition(this.x, this.y + 1);

    if (!this.grounded) {
      if (this.vx > 40) this.facing = 1;
      else if (this.vx < -40) this.facing = -1;
    }

    const stillLanding = (this.state as GoatState) === 'land' && this.stateTime < 0.2;
    const nextState: GoatState = stillLanding
      ? 'land'
      : !this.grounded
        ? this.vy > 35
          ? 'fall'
          : 'jump'
        : aiming
          ? 'crouch'
          : 'idle';
    if (nextState !== this.state) {
      this.state = nextState;
      this.stateTime = 0;
    }
    this.stateTime += dt;
    if ((this.state as GoatState) === 'land' && this.stateTime > 0.2) {
      this.state = this.grounded ? (aiming ? 'crouch' : 'idle') : 'fall';
      this.stateTime = 0;
    }

    const style = VARIANT_STYLES[this.variant] ?? VARIANT_STYLES[0];
    if (this.state === 'idle') this.bobT += dt;

    // Body pitch: lean into the launch while aiming, follow velocity aloft.
    let pitch = 0;
    let drop = 0;
    if (this.state === 'crouch') {
      const pullLen = Math.hypot(this.aimPullX, this.aimPullY);
      if (pullLen > 1) pitch = Math.atan2(this.aimPullY, -this.aimPullX) * 0.35;
      pitch = Math.max(-0.3, Math.min(0.3, pitch)) * (0.35 + this.aimPower * 0.65);
      drop = 0.16 + this.aimPower * 0.12;
    } else if (this.state === 'jump' || this.state === 'fall') {
      const speed = Math.hypot(this.vx, this.vy) || 1;
      pitch = Math.atan2(-this.vy / speed, this.vx / speed) * 0.8;
      pitch = Math.max(-0.5, Math.min(0.5, pitch));
    } else if (this.state === 'land') {
      drop = 0.1;
      pitch = -0.08;
    }

    const bob =
      this.state === 'idle' ? Math.sin(this.bobT * 3.2) * 0.05 * style.bounce : 0;

    const m = this.model;
    m.root.position.y = bob - 0;
    m.torso.position.y = 1.37 - drop + bob * 0.5;
    m.torso.rotation.z = pitch;
    m.headG.scale.setScalar(1 + (style.head - 1) * 0.06);
    m.tailG.rotation.z =
      this.state === 'jump' || this.state === 'fall' ? 0.3 : this.state === 'crouch' ? -0.15 : Math.sin(this.bobT * 2) * 0.08;

    // Legs fold in 3D; positive 2D swing maps to negative z rotation here.
    for (const rig of m.hips) {
      const back = rig.back;
      let rot = 0;
      let knee = 0;
      if (this.state === 'idle') {
        rot = Math.sin(this.bobT * 2.4 + rig.phase) * 0.04;
        knee = 0.08;
      } else if (this.state === 'crouch') {
        const load = 0.7 + this.aimPower * 0.6;
        rot = (back ? -0.3 : 0.2) * load;
        knee = (back ? 0.8 : -0.55) * load;
      } else if (this.state === 'jump') {
        rot = back ? 0.42 : -0.48;
        knee = back ? 0.38 : -0.85;
      } else if (this.state === 'fall') {
        rot = back ? -0.3 : -0.55;
        knee = back ? -1.05 : -1.25;
      } else if (this.state === 'land') {
        rot = back ? -0.26 : 0.26;
        knee = 0.42;
      }
      rig.hip.rotation.z = -rot;
      rig.knee.rotation.z = -knee;
    }

    // Squash/stretch anchored at the feet, mirrored for facing.
    if (aiming) {
      this.sx = 1 + this.aimPower * 0.17;
      this.sy = 1 - this.aimPower * 0.24;
    } else if ((this.state as GoatState) !== 'land') {
      this.sx += (1 - this.sx) * Math.min(1, dt * 11);
      this.sy += (1 - this.sy) * Math.min(1, dt * 11);
    }
    this.img.setFlipX(this.facing < 0);
    this.img.setScale(this.sx, this.sy);
    this.img.setY(-FEET_OFFSET * this.sy);

    this.render();
  }

  private render(): void {
    this.renderer.render(this.tscene, this.tcam);
    // three's framebuffer is already upright when copied to a 2D canvas.
    this.c2d.clearRect(0, 0, TEX, TEX);
    this.c2d.drawImage(this.renderer.domElement, 0, 0);
    this.tex.refresh();
  }

  private rollVariant(): void {
    const roll = Math.random() * 10000;
    if (roll < 9000) {
      if (!this.commonBag.length) {
        this.commonBag = [0, 1, 2];
        for (let i = this.commonBag.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.commonBag[i], this.commonBag[j]] = [this.commonBag[j], this.commonBag[i]];
        }
      }
      this.variant = this.commonBag.pop() ?? 0;
    } else if (roll < 9900) {
      this.variant = 3;
    } else if (roll < 9990) {
      this.variant = 4;
    } else {
      this.variant = 5;
    }
  }

  destroy(): void {
    this.root.destroy();
    this.shadow.destroy();
    this.tex.destroy();
    this.renderer.dispose();
  }
}
