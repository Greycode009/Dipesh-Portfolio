import * as THREE from 'three';
import { Builder } from './builder';
import type { Road } from './road';

export interface Cow {
  x: number;
  z: number;
  /** Radius the rickshaw stops at. */
  radius: number;
}

function createCow(colour: string) {
  const b = new Builder();
  b.box(0.72, 0.74, 1.6, colour, 0, 0.72, 0);
  b.box(0.4, 0.3, 0.4, colour, 0, 1.4, 0.45);
  for (const x of [-0.24, 0.24]) for (const z of [-0.62, 0.62]) b.box(0.17, 0.75, 0.17, '#d8cdb8', x, 0, z);
  b.box(0.36, 0.4, 0.62, colour, 0, 1.28, 1.02);
  b.box(0.28, 0.22, 0.16, '#5a4438', 0, 1.3, 1.36);
  for (const x of [-0.17, 0.17]) {
    b.box(0.06, 0.26, 0.06, '#3a332d', x, 1.66, 0.85);
    b.box(0.22, 0.1, 0.06, colour, x * 1.7, 1.5, 0.84);
  }
  b.box(0.06, 0.8, 0.06, '#d8cdb8', 0, 0.65, -0.84);
  b.garland([-0.3, 1.5, 0.72], [0.3, 1.5, 0.72], 0.42, ['#f4a826', '#e8791d'], 0.06);
  return b.finish();
}

/** Cows stand in the road, as they do, and stroll off it when honked at. */
export function createCows(road: Road, places: { s: number; offset: number }[]) {
  const object = new THREE.Group();
  const cows = places.map(({ s, offset }, i) => {
    const mesh = createCow(['#eee6d6', '#b98a5f', '#d9d2c4'][i % 3]);
    object.add(mesh);
    return { mesh, s, home: offset, offset, target: offset, wait: 0, x: 0, z: 0, radius: 1 };
  });

  return {
    object,
    cows: cows as Cow[],
    honk(x: number, z: number) {
      for (const cow of cows) {
        if (Math.hypot(cow.x - x, cow.z - z) > 20) continue;
        cow.target = -7.2;
        cow.wait = 14;
      }
    },
    step(dt: number, time: number) {
      cows.forEach((cow, i) => {
        cow.wait -= dt;
        if (cow.wait < 0) cow.target = cow.home;
        const left = cow.target - cow.offset;
        const walking = Math.abs(left) > 0.05;
        if (walking) cow.offset += Math.sign(left) * Math.min(Math.abs(left), dt * 2);
        const at = road.at(cow.s, cow.offset);
        cow.x = at.x;
        cow.z = at.z;
        // Side on to the traffic, facing the way it is walking.
        const facing = at.heading + (left < 0 || !walking ? -Math.PI / 2 : Math.PI / 2);
        cow.mesh.position.set(at.x, walking ? Math.abs(Math.sin(time * 7)) * 0.06 : 0, at.z);
        cow.mesh.rotation.y = facing + Math.sin(time * 0.6 + i * 2) * 0.06;
      });
    },
  };
}
