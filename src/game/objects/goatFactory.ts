import Phaser from 'phaser';
import { Goat } from './Goat';
import { Goat3d } from './goat3d';
import { GoatSheet, sheetGoatAvailable } from './GoatSheet';

/** Any goat implementation shares this surface for the scenes. */
export type GoatLike = Goat | Goat3d | GoatSheet;

/** ?g3d=1 swaps the painted puppet for the low-poly three.js goat. */
export const goat3dEnabled = (): boolean =>
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('g3d');

/** ?puppet forces the painted rig even when sheet poses exist. */
export const puppetForced = (): boolean =>
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('puppet');

export function createGoat(
  scene: Phaser.Scene,
  x: number,
  y: number,
  goatId: string
): GoatLike {
  if (goat3dEnabled()) return new Goat3d(scene, x, y, goatId);
  if (!puppetForced() && sheetGoatAvailable(scene)) {
    return new GoatSheet(scene, x, y, goatId);
  }
  return new Goat(scene, x, y, goatId);
}
