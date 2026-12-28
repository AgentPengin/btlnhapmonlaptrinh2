export interface Point { x: number; y: number }

/** Seat 0 at 12 o'clock, clockwise every 45 degrees. */
export function seatAngle(seat: number): number {
  return -Math.PI / 2 + (seat * Math.PI) / 4;
}

export function seatPos(cx: number, cy: number, radius: number, seat: number): Point {
  const a = seatAngle(seat);
  return { x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius };
}

export function seatAtPoint(
  cx: number, cy: number, radius: number, point: Point, hitRadius: number,
): number | null {
  let best: number | null = null;
  let bestDist = hitRadius;
  for (let seat = 0; seat < 8; seat += 1) {
    const pos = seatPos(cx, cy, radius, seat);
    const dist = Math.hypot(point.x - pos.x, point.y - pos.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = seat;
    }
  }
  return best;
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
