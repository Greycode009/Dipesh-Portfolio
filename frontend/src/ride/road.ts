/**
 * The road is a loop: two straights joined by two half circles, driven
 * clockwise so the shops are on the left, the side Nepal drives on.
 *
 * Everything in the town is placed by two numbers: `s`, metres along the
 * middle of the road, and `offset`, metres to the side of it. Positive is
 * outside the loop, where the shops are.
 */
const RADIUS = 26;
const HALF_TURN = Math.PI * RADIUS;

/** How far from the middle of the road the rickshaw may go. */
export const VERGE = 5.6;

export interface RoadPoint {
  x: number;
  z: number;
  /** Heading of someone driving along the road here. */
  heading: number;
}

export interface Road {
  length: number;
  radius: number;
  half: number;
  at: (s: number, offset?: number) => RoadPoint;
  locate: (x: number, z: number) => { s: number; offset: number };
  /** Shortest signed distance along the loop from one point to another. */
  between: (from: number, to: number) => number;
}

export function createRoad(wantedLength: number): Road {
  const half = Math.max(24, (wantedLength - 2 * HALF_TURN) / 4);
  const straight = half * 2;
  const length = 2 * straight + 2 * HALF_TURN;
  const wrap = (s: number) => ((s % length) + length) % length;

  const at = (rawS: number, offset = 0): RoadPoint => {
    const s = wrap(rawS);
    let x: number;
    let z: number;
    let tx: number;
    let tz: number;

    if (s < straight) {
      [x, z, tx, tz] = [-half + s, -RADIUS, 1, 0];
    } else if (s < straight + HALF_TURN) {
      const a = -Math.PI / 2 + (s - straight) / RADIUS;
      x = half + Math.cos(a) * RADIUS;
      z = Math.sin(a) * RADIUS;
      [tx, tz] = [-Math.sin(a), Math.cos(a)];
    } else if (s < 2 * straight + HALF_TURN) {
      [x, z, tx, tz] = [half - (s - straight - HALF_TURN), RADIUS, -1, 0];
    } else {
      const a = Math.PI / 2 + (s - 2 * straight - HALF_TURN) / RADIUS;
      x = -half + Math.cos(a) * RADIUS;
      z = Math.sin(a) * RADIUS;
      [tx, tz] = [-Math.sin(a), Math.cos(a)];
    }

    return {
      x: x + tz * offset,
      z: z - tx * offset,
      heading: Math.atan2(tx, tz),
    };
  };

  const locate = (x: number, z: number) => {
    if (Math.abs(x) <= half) {
      return z < 0
        ? { s: x + half, offset: -z - RADIUS }
        : { s: straight + HALF_TURN + half - x, offset: z - RADIUS };
    }
    if (x > half) {
      const a = Math.atan2(z, x - half);
      return {
        s: straight + (a + Math.PI / 2) * RADIUS,
        offset: Math.hypot(x - half, z) - RADIUS,
      };
    }
    let a = Math.atan2(z, x + half);
    if (a < 0) a += Math.PI * 2;
    return {
      s: wrap(2 * straight + HALF_TURN + (a - Math.PI / 2) * RADIUS),
      offset: Math.hypot(x + half, z) - RADIUS,
    };
  };

  const between = (from: number, to: number) => {
    const ahead = wrap(to - from);
    return ahead > length / 2 ? ahead - length : ahead;
  };

  return { length, radius: RADIUS, half, at, locate, between };
}
