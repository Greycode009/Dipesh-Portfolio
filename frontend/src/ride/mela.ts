import * as THREE from 'three';
import { Builder } from './builder';
import { createSign, loadPicture } from './signs';

export interface StallSign {
  title: string;
  image: string | null;
}

export interface Mela {
  object: THREE.Group;
  animate: (time: number) => void;
  /** Names the stalls once the fun projects have loaded. */
  setStalls: (signs: StallSign[]) => void;
}

const BRIGHT = ['#c8412f', '#f4a826', '#2f6690', '#7a4069'];
const WHEEL = 6.4;
const HUB = 8.2;
const CABINS = 8;
const STALLS = [-5.1, -1.7, 1.7, 5.1];
const BOARD = { width: 2.9, height: 1.65 };

/** The part of the fair that never moves. Drawn into the town's own mesh. */
export function drawMela(b: Builder) {
  // Trampled ground, and the frame that carries the wheel.
  b.pole(9.5, 0.06, '#d3b382', 0, 0, -8, 9.5, 24);
  for (const z of [-12.9, -15.1]) {
    for (const side of [-1, 1]) {
      b.add(
        new THREE.CylinderGeometry(0.13, 0.16, 9.2, 6)
          .rotateZ(side * 0.46)
          .translate(side * 2.05, HUB / 2, z),
        '#4d5a66',
      );
    }
  }
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 2.6, 10).rotateX(Math.PI / 2).translate(0, HUB, -14), '#4d5a66');
  b.box(2.4, 0.5, 2, '#7a5536', 0, 0, -14);

  STALLS.forEach((x, i) => {
    const colour = BRIGHT[i];
    b.at(x, 0, -4, 0, () => {
      b.box(2.9, 0.95, 0.7, colour, 0, 0, 0.7);
      b.box(3, 0.07, 0.85, '#f1eadb', 0, 0.95, 0.7);
      b.box(2.9, 2.5, 0.08, '#e6d9bd', 0, 0, -1.3);
      for (const side of [-1.42, 1.42]) b.pole(0.05, 2.7, '#7a5536', side, 0, 1);
      for (let k = 0; k < 6; k += 1) {
        b.slab(0.5, 1.2, 0.05, k % 2 ? '#f3eee0' : colour, (k - 2.5) * 0.5, 2.4, 1.6, -1.15);
      }
      // Prizes on the counter.
      for (let k = 0; k < 5; k += 1) b.ball(0.15, BRIGHT[(k + i) % 4], (k - 2) * 0.5, 1.17, 0.7, 1);
      b.box(BOARD.width + 0.14, BOARD.height + 0.14, 0.1, '#2c2f2b', 0, 2.93, 0.34);
      // Balloons tied to the corner.
      if (i % 3 === 0) {
        const side = i ? 1.7 : -1.7;
        [0, 1, 2].forEach((k) => {
          b.ball(0.28, BRIGHT[k], side + (k - 1) * 0.3, 3.1 + (k % 2) * 0.45, 1.3, 1);
          b.box(0.02, 1.9, 0.02, '#8b8f89', side + (k - 1) * 0.12, 1.1, 1.3);
        });
      }
    });
  });

  // Bunting and bulbs over the way in.
  for (const x of [-6.6, 6.6]) b.pole(0.1, 6, '#7a5536', x, 0, 0.3);
  b.box(6.2, 1.5, 0.14, '#5a1a14', 0, 5.05, 0.28);
  for (const [from, to] of [[-6.6, -3.1], [3.1, 6.6]] as const) {
    for (let k = 1; k < 7; k += 1) {
      const t = k / 7;
      b.add(
        new THREE.ConeGeometry(0.22, 0.5, 3).rotateX(Math.PI).translate(from + (to - from) * t, 5.6 - Math.sin(t * Math.PI) * 0.5, 0.3),
        BRIGHT[k % 4],
      );
    }
  }
  b.box(6.2, 0.07, 0.07, '#7a5536', 0, 5.8, 0.2);
  for (const x of [-4.8, 4.8]) b.box(3.6, 0.05, 0.05, '#7a5536', x, 5.95, 0.3);
  b.glowing(() => {
    b.garland([-3.1, 5, 0.42], [3.1, 5, 0.42], 0, ['#ffe9a8', '#ffb35c'], 0.09);
    b.garland([-3.1, 6.6, 0.42], [3.1, 6.6, 0.42], 0, ['#ffb35c', '#ffe9a8'], 0.09);
  });
}

/** The turning wheel, and signs that arrive after the town is built. */
export function createMela(): Mela {
  const object = new THREE.Group();

  const rim = new Builder();
  for (const z of [-0.75, 0.75]) {
    rim.add(new THREE.TorusGeometry(WHEEL, 0.1, 5, 40).translate(0, 0, z), '#c8412f');
    rim.add(new THREE.TorusGeometry(WHEEL * 0.6, 0.06, 5, 32).translate(0, 0, z), '#f4a826');
    for (let i = 0; i < CABINS; i += 1) {
      rim.add(
        new THREE.BoxGeometry(0.1, WHEEL, 0.1)
          .translate(0, WHEEL / 2, 0)
          .rotateZ((i / CABINS) * Math.PI * 2)
          .translate(0, 0, z),
        '#f1eadb',
      );
    }
  }
  rim.glowing(() => {
    for (let i = 0; i < 32; i += 1) {
      const a = (i / 32) * Math.PI * 2;
      rim.ball(0.13, i % 2 ? '#ffe9a8' : '#ffb35c', Math.cos(a) * WHEEL, Math.sin(a) * WHEEL, 0.9);
    }
  });
  const wheel = rim.finish();
  wheel.position.set(0, HUB, -14);
  object.add(wheel);

  const cabins = Array.from({ length: CABINS }, (_, i) => {
    const b = new Builder();
    b.box(1.1, 0.62, 1.1, BRIGHT[i % 4], 0, -1.35, 0);
    b.box(1.3, 0.1, 1.3, BRIGHT[(i + 1) % 4], 0, -0.1, 0);
    for (const x of [-0.5, 0.5]) b.box(0.06, 1.2, 0.06, '#f1eadb', x, -1.3, 0);
    const cabin = b.finish();
    object.add(cabin);
    return cabin;
  });

  const title = createSign('मेला', 6, 1.4, { paper: '#c8412f', ink: '#fbf3df', small: 'Things I made for fun' });
  title.position.set(0, 5.8, 0.37);
  object.add(title);

  const signs = STALLS.map((x, i) => {
    const sign = createSign('', BOARD.width, BOARD.height, { paper: BRIGHT[i], ink: '#fbf3df' });
    sign.position.set(x, 3.83, -3.6);
    object.add(sign);
    return sign;
  });

  return {
    object,
    animate(time) {
      const turn = time * 0.16;
      wheel.rotation.z = turn;
      cabins.forEach((cabin, i) => {
        const a = turn + (i / CABINS) * Math.PI * 2;
        cabin.position.set(Math.cos(a) * WHEEL, HUB + Math.sin(a) * WHEEL, -14);
        cabin.rotation.z = Math.sin(time * 0.9 + i) * 0.05;
      });
    },
    setStalls(items) {
      signs.forEach((sign, i) => {
        const item = items[i];
        if (!item) return;
        const named = createSign(item.title, BOARD.width, BOARD.height, { paper: BRIGHT[i], ink: '#fbf3df' });
        const material = sign.material as THREE.MeshBasicMaterial;
        material.map?.dispose();
        material.dispose();
        sign.material = named.material;
        named.geometry.dispose();
        if (item.image) loadPicture(item.image, sign, BOARD.width / BOARD.height);
      });
    },
  };
}
