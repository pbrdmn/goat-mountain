/** Shared presentation constants and colour helpers for scenes and UI. */
import type Phaser from 'phaser';

export const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

/** Number colour -> CSS hex string, zero-padded. */
export const hex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

/** Per-channel RGB lerp between two packed 0xRRGGBB colours. */
export function lerpColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
}

export interface TextOpts {
  /** Font size in px (default 14). */
  size?: number;
  serif?: boolean;
  bold?: boolean;
  /** CSS colour string, e.g. hex(0xf5efe2). */
  color?: string;
  letterSpacing?: number;
  align?: 'left' | 'center' | 'right';
  /** Word-wrap width in px. */
  wrap?: number;
  stroke?: string;
  strokeThickness?: number;
  shadow?: Phaser.Types.GameObjects.Text.TextShadow;
  /** Passed to setOrigin; a number or [x, y] pair. */
  origin?: number | [number, number];
}

/**
 * The one Phaser text factory: storybook fonts, 2x resolution and optional
 * origin, so screens stop hand-rolling style objects. Depth, scroll factor
 * and interactivity stay with the caller.
 */
export function makeText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  opts: TextOpts = {}
): Phaser.GameObjects.Text {
  const text = scene.add.text(x, y, content, {
    fontFamily: opts.serif ? SERIF : FONT,
    fontSize: `${opts.size ?? 14}px`,
    fontStyle: opts.bold ? 'bold' : 'normal',
    color: opts.color ?? '#ffffff',
    align: opts.align ?? 'left',
    letterSpacing: opts.letterSpacing ?? 0,
    wordWrap: opts.wrap !== undefined ? { width: opts.wrap } : undefined,
    stroke: opts.stroke,
    strokeThickness: opts.strokeThickness ?? 0,
    shadow: opts.shadow,
  });
  if (typeof opts.origin === 'number') text.setOrigin(opts.origin);
  else if (opts.origin) text.setOrigin(opts.origin[0], opts.origin[1]);
  return text.setResolution(2);
}
