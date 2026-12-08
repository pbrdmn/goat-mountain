/** Shared presentation constants and colour helpers for scenes and UI. */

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
