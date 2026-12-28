import { describe, expect, it } from 'vitest';
import { seatAngle, seatAtPoint, seatPos } from '../../src/ui/geometry.ts';

describe('table geometry', () => {
  it('places seat 0 at 12 o clock and seat 2 at 3 o clock', () => {
    expect(seatPos(100, 100, 50, 0)).toEqual({ x: 100, y: 50 });
    const east = seatPos(100, 100, 50, 2);
    expect(Math.round(east.x)).toBe(150);
    expect(Math.round(east.y)).toBe(100);
    expect(seatAngle(4)).toBeCloseTo(Math.PI / 2);
  });

  it('hit-tests the nearest seat', () => {
    expect(seatAtPoint(100, 100, 50, { x: 102, y: 48 }, 30)).toBe(0);
    expect(seatAtPoint(100, 100, 50, { x: 100, y: 100 }, 30)).toBeNull();
  });
});
