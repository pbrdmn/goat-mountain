import Phaser from 'phaser';
import { Goat } from './Goat';
import { Goat3d } from './goat3d';

/** Either goat implementation shares this surface for the scenes. */
export type GoatLike = Goat | Goat3d;

/** ?g3d=1 swaps the painted puppet for the low-poly three.js goat. */
export const goat3dEnabled = (): boolean =>
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('g3d');

export function createGoat(
  scene: Phaser.Scene,
  x: number,
  y: number,
  goatId: string
): GoatLike {
  return goat3dEnabled() ? new Goat3d(scene, x, y, goatId) : new Goat(scene, x, y, goatId);
}
