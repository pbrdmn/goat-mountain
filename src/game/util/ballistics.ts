import { GRAVITY, MAX_LAUNCH_SPEED } from '../constants';

/**
 * Can a goat standing at (fromX, fromY) reach a ledge top at (toX, toY)?
 * World Y grows downward, so "above" means toY < fromY.
 *
 * We sample plausible flight times and solve for the launch velocity needed
 * to pass through the target. If any solution fits inside the launch speed
 * budget, the jump is fair game.
 */
export function isReachable(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  margin = 0.92,
  maxSpeed = MAX_LAUNCH_SPEED
): boolean {
  const dx = toX - fromX;
  const dy = toY - fromY;

  for (let t = 0.35; t <= 1.8; t += 0.035) {
    const vx = dx / t;
    const vy = (dy - 0.5 * GRAVITY * t * t) / t;
    if (vy > -30) continue; // must actually launch upward
    const speed = Math.hypot(vx, vy);
    if (speed <= maxSpeed * margin) return true;
  }

  return false;
}
