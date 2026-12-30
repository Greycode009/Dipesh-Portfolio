import * as THREE from 'three';
import { Builder, seeded } from './builder';
import { createMela, drawMela, type StallSign } from './mela';
import type { Road } from './road';
import { createSign, loadPicture } from './signs';
import type { Stop, TownPlan } from './stops';

/** Shop fronts stand this far from the middle of the road. */
const FRONT = 8.6;
const LANE = 4.6;

const WALLS = ['#e7c9a0', '#d99a7c', '#a9c4b4', '#e6d9bd', '#c9a5a0', '#9fb6c9', '#e3b56c', '#d8cdbb'];
const SHOPS = ['#1f6b47', '#b5472f', '#2f6690', '#c97b1c', '#7a4069', '#3f7d6e'];
const CLOTH = ['#c8412f', '#e9e4d6', '#2f6690', '#f4a826', '#7a4069', '#5b8a4a', '#d9738a'];
const FLOWERS = ['#f4a826', '#e8791d', '#f7c04a'];
const WOOD = '#7a5536';
const BRICK = '#a4533a';

export interface Town {
  object: THREE.Group;
  animate: (time: number) => void;
  setStalls: (signs: StallSign[]) => void;
}

/** A flat strip that follows the road. */
function strip(road: Road, from: number, to: number, y: number, colour: string) {
  const steps = Math.ceil(road.length / 2);
  const positions: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const s = (i / steps) * road.length;
    const inner = road.at(s, from);
    const outer = road.at(s, to);
    positions.push(inner.x, y, inner.z, outer.x, y, outer.z);
    if (i < steps) {
      const a = i * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({ color: colour, side: THREE.DoubleSide }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

type Random = ReturnType<typeof seeded>;

function person(b: Builder, random: Random, x: number, z: number, turn: number, sitting = false) {
  const top = CLOTH[Math.floor(random(0, CLOTH.length))];
  b.at(x, 0, z, turn, () => {
    const hip = sitting ? 0.45 : 0.82;
    if (sitting) {
      b.box(0.32, 0.15, 0.48, '#3f4650', 0, 0.42, 0.18);
      b.box(0.3, 0.45, 0.14, '#3f4650', 0, 0, 0.38);
    } else {
      b.box(0.3, 0.82, 0.2, '#3f4650');
    }
    b.box(0.42, 0.56, 0.24, top, 0, hip, 0);
    for (const side of [-0.26, 0.26]) b.box(0.1, 0.5, 0.13, top, side, hip + 0.04, 0.04);
    b.ball(0.14, '#93613f', 0, hip + 0.72, 0, 1);
    b.box(0.25, 0.11, 0.25, '#231c18', 0, hip + 0.77, -0.02);
  });
}

function tree(b: Builder, random: Random, x: number, z: number, size: number) {
  const leaf = random() > 0.5 ? '#4d7a3c' : '#5f8a43';
  b.pole(size * 0.055, size * 0.5, '#6b4a34', x, 0, z, size * 0.035);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + random();
    const out = i === 0 ? 0 : size * 0.17;
    b.ball(
      size * random(0.2, 0.26),
      leaf,
      x + Math.cos(a) * out,
      size * random(0.56, 0.74),
      z + Math.sin(a) * out,
      1,
    );
  }
}

/** A concrete town house: shutters below, balcony, water tank on the roof. */
function house(b: Builder, random: Random, width: number, depth: number, floors: number, night: boolean, plain = false) {
  const wall = WALLS[Math.floor(random(0, WALLS.length))];
  const height = floors * 3;
  b.box(width, height, depth, wall, 0, 0, -depth / 2);
  b.box(width + 0.3, 0.7, depth + 0.3, wall, 0, height, -depth / 2);
  b.box(width - 0.2, 0.06, depth - 0.2, '#8d8578', 0, height + 0.68, -depth / 2);

  const columns = Math.max(2, Math.round(width / 2.6));
  for (let floor = plain ? 0 : 1; floor < floors; floor += 1) {
    b.box(width + 0.24, 0.18, 0.3, '#efe8d8', 0, floor * 3 - 0.05, 0.05);
    for (let c = 0; c < columns; c += 1) {
      const x = (c + 0.5) * (width / columns) - width / 2;
      const lit = random() < (night ? 0.55 : 0.28);
      b.box(1.24, 1.5, 0.08, '#f1eadb', x, floor * 3 + 0.8, 0.02);
      const pane = () => b.box(1, 1.26, 0.1, lit ? '#ffd58a' : '#3d4f55', x, floor * 3 + 0.92, 0.04);
      if (lit) b.glowing(pane);
      else pane();
    }
  }
  if (plain) return;

  // Rolled shutters at street level, one of them open and lit.
  const shutters = Math.max(1, Math.round(width / 3.4));
  const open = Math.floor(random(0, shutters));
  for (let i = 0; i < shutters; i += 1) {
    const w = width / shutters - 0.7;
    const x = (i + 0.5) * (width / shutters) - width / 2;
    if (i === open) {
      b.glowing(() => b.box(w, 2.3, 0.05, night ? '#f2b765' : '#d99c55', x, 0.15, 0.02));
      b.box(w * 0.8, 0.9, 0.5, WOOD, x, 0, 0.35);
      for (let k = 0; k < 4; k += 1) {
        b.box(w * 0.15, 0.3, 0.3, CLOTH[Math.floor(random(0, CLOTH.length))], x + (k - 1.5) * w * 0.19, 0.9, 0.35);
      }
    } else {
      b.box(w, 2.3, 0.08, ['#6f8790', '#7d8f7a', '#8a7a6b'][i % 3], x, 0.15, 0.02);
      for (let k = 0; k < 7; k += 1) b.box(w, 0.03, 0.12, '#59666b', x, 0.35 + k * 0.3, 0.02);
    }
  }
  b.slab(width - 0.3, 1.3, 0.07, SHOPS[Math.floor(random(0, SHOPS.length))], 0, 2.75, 0.05, 1.25);

  if (floors > 2) {
    b.box(width * 0.6, 0.14, 1.1, '#efe8d8', 0, 5.9, 0.55);
    b.box(width * 0.6, 0.07, 0.07, '#4a4f4c', 0, 6.9, 1.05);
    for (let i = 0; i <= 8; i += 1) b.box(0.05, 0.95, 0.05, '#4a4f4c', (i / 8 - 0.5) * width * 0.6, 6, 1.05);
  }

  // Water tank, and washing on the line.
  const tank = random(-0.3, 0.3) * width;
  b.box(1.2, 0.7, 1.2, '#b9b0a0', tank, height + 0.7, -depth * 0.6);
  b.pole(0.6, 1.2, '#1d1f22', tank, height + 1.4, -depth * 0.6, 0.55, 10);
  if (random() > 0.4) {
    const y = height + 2.2;
    for (const x of [-width * 0.4, width * 0.4]) b.box(0.07, 1.6, 0.07, '#8b8f89', x, height + 0.7, -0.8);
    for (let i = 0; i < 5; i += 1) {
      b.box(width * 0.1, random(0.5, 0.95), 0.03, CLOTH[Math.floor(random(0, CLOTH.length))], (i - 2) * width * 0.15, y - 0.95, -0.8);
    }
  }
}

/** One shop per project, with its screenshot painted on the roof board. */
function projectShop(b: Builder, group: THREE.Group, stop: Stop, index: number, night: boolean) {
  const colour = SHOPS[index % SHOPS.length];
  b.box(7.4, 3.3, 4.4, '#e6d9bd', 0, 0, -2.4);
  b.box(7.9, 0.24, 5, '#cfc3a8', 0, 3.3, -2.3);
  b.glowing(() => b.box(6.2, 2.3, 0.06, night ? '#f6bf6e' : '#e0a55c', 0, 0.3, -0.18));
  b.box(6.2, 0.95, 0.7, colour, 0, 0, 0.3);
  b.box(6.4, 0.08, 0.86, '#f1eadb', 0, 0.95, 0.3);
  // Goods on the shelves behind the counter.
  for (let i = 0; i < 9; i += 1) {
    b.box(0.42, 0.36 + (i % 3) * 0.12, 0.25, CLOTH[(i * 3 + index) % CLOTH.length], (i - 4) * 0.62, 1.7, -0.04);
  }
  b.box(6, 0.06, 0.34, WOOD, 0, 1.64, -0.04);
  // Striped awning.
  for (let i = 0; i < 10; i += 1) {
    b.slab(0.76, 1.55, 0.06, i % 2 ? '#f3eee0' : colour, (i - 4.5) * 0.76, 2.35, 1.5, -1.2);
  }
  for (const x of [-3.6, 3.6]) b.pole(0.05, 2.4, '#59665f', x, 0, 1.45);

  // The board on the roof.
  b.box(6.9, 4.1, 0.16, '#2c2f2b', 0, 4.65, -0.12);
  for (const x of [-2.8, 0, 2.8]) b.box(0.14, 1.3, 0.14, '#59665f', x, 3.4, -0.3);
  b.glowing(() => {
    for (const x of [-2.2, 0, 2.2]) b.box(0.5, 0.08, 0.2, '#fff0c9', x, 8.95, 0.35);
  });
  for (const x of [-2.2, 0, 2.2]) b.box(0.05, 0.05, 0.5, '#59665f', x, 8.9, 0.1);

  const board = createSign(stop.project!.technologies.slice(0, 2).join(' + ') || stop.sign, 6.6, 3.8, { paper: '#fbf3df', ink: colour });
  board.position.set(0, 6.7, -0.02);
  const name = createSign(stop.sign, 6.6, 0.95, { paper: colour, ink: '#fbf3df' });
  name.position.set(0, 3.95, 0.2);
  b.box(6.7, 1.05, 0.1, '#2c2f2b', 0, 3.43, 0.13);
  group.add(board, name);
  if (stop.project!.image) loadPicture(stop.project!.image, board, 6.6 / 3.8);
}

function teaStall(b: Builder, group: THREE.Group, stop: Stop, random: Random) {
  // Tin roof on bamboo, open at the front.
  for (const x of [-3.2, 3.2]) {
    b.pole(0.08, 3.3, '#b08d57', x, 0, 1.2);
    b.pole(0.08, 2.6, '#b08d57', x, 0, -3);
  }
  for (let i = 0; i < 14; i += 1) {
    b.slab(0.54, 5, 0.05, i % 2 ? '#a8653f' : '#96583a', (i - 6.5) * 0.54, 3.4, 1.6, -1.42);
  }
  b.box(6.4, 2.5, 0.12, '#c9a877', 0, 0, -3);
  b.box(5.8, 0.07, 0.4, WOOD, 0, 1.7, -2.75);
  for (let i = 0; i < 11; i += 1) b.pole(0.12, 0.3, CLOTH[i % CLOTH.length], (i - 5) * 0.5, 1.77, -2.75);
  // Clay stove, kettle and a row of glasses.
  b.box(3.4, 0.9, 1, BRICK, -0.9, 0, -0.5);
  b.glowing(() => b.box(0.5, 0.3, 0.05, '#ff7a2a', -1.7, 0.25, 0.02));
  b.pole(0.32, 0.4, '#c3c6c1', -1.7, 0.9, -0.5, 0.2, 10);
  b.box(0.06, 0.06, 0.4, '#c3c6c1', -1.7, 1.15, -0.05);
  b.pole(0.4, 0.3, '#4c4f4d', -0.7, 0.9, -0.5, 0.42, 10);
  for (let i = 0; i < 6; i += 1) b.pole(0.06, 0.15, '#c4762f', 0.1 + i * 0.17, 0.9, -0.25, 0.07);
  // Benches with regulars.
  for (const [x, z] of [[2.4, 0.4], [1.9, 2.1]] as const) {
    b.box(2.2, 0.08, 0.42, WOOD, x, 0.42, z);
    for (const side of [-0.9, 0.9]) b.box(0.08, 0.42, 0.36, WOOD, x + side, 0, z);
  }
  person(b, random, 2, 0.4, 0.2, true);
  person(b, random, 2.9, 0.4, -0.3, true);
  person(b, random, 1.6, 2.1, 2.9, true);
  person(b, random, -0.9, -1.6, 0);
  b.garland([-3.3, 3.2, 1.7], [0, 3.2, 1.7], 0.5, FLOWERS, 0.1);
  b.garland([0, 3.2, 1.7], [3.3, 3.2, 1.7], 0.5, FLOWERS, 0.1);
  b.glowing(() => {
    for (const x of [-1.7, 1.6]) b.ball(0.13, '#ffe3a0', x, 2.7, 0, 1);
  });

  const sign = createSign(stop.sign, 5.6, 1.3, { paper: '#b5472f', ink: '#fbf3df', small: 'Tea, and a bit about me' });
  sign.position.set(0, 4.35, 1.7);
  b.box(5.75, 1.45, 0.1, WOOD, 0, 3.62, 1.62);
  group.add(sign);
}

function workshop(b: Builder, group: THREE.Group, stop: Stop, random: Random, night: boolean) {
  b.box(8, 3.8, 0.2, '#9fb0a6', 0, 0, -4.6);
  for (const x of [-3.9, 3.9]) b.box(0.2, 3.8, 4.8, '#8c9e94', x, 0, -2.3);
  b.box(8.3, 0.2, 5.6, '#6e7d76', 0, 3.8, -2.2);
  b.glowing(() => b.box(2.6, 0.08, 0.14, night ? '#fff6da' : '#ffeec2', 0, 3.6, -2));
  // Tools on the wall, tyres, a bench and a rickshaw waiting for its wheel.
  for (let i = 0; i < 10; i += 1) b.box(0.12, 0.5 + (i % 3) * 0.2, 0.06, i % 2 ? '#c9ccc6' : '#c8412f', (i - 4.5) * 0.5, 1.9, -4.45);
  for (let i = 0; i < 4; i += 1) {
    b.add(new THREE.TorusGeometry(0.36, 0.13, 6, 12).rotateX(Math.PI / 2).translate(3.1, 0.14 + i * 0.25, 0.4), '#202122');
  }
  b.add(new THREE.TorusGeometry(0.36, 0.13, 6, 12).rotateY(0.5).translate(2.2, 0.48, 0.6), '#202122');
  b.box(2.4, 0.9, 0.8, WOOD, -2.4, 0, -3.8);
  b.box(0.5, 0.35, 0.35, '#c8412f', -2.8, 0.9, -3.8);
  b.at(0.6, 0.12, -2.2, -0.5, () => {
    b.box(1.3, 0.7, 2.5, '#2f6690', 0, 0.35, 0);
    b.box(1.4, 0.1, 2.2, '#22262a', 0, 1.75, -0.2);
    for (const x of [-0.6, 0.6]) for (const z of [-1.1, 0.7]) b.box(0.05, 0.75, 0.05, '#22262a', x, 1.03, z);
    b.box(0.5, 0.35, 0.5, BRICK, 0, 0, 1);
  });
  person(b, random, -1.2, -1.2, 1.6);

  const sign = createSign(stop.sign, 6.8, 1.3, { paper: '#2f6690', ink: '#fbf3df', small: 'The tools I use' });
  sign.position.set(0, 4.75, 0.72);
  b.box(7, 1.45, 0.1, '#2c2f2b', 0, 4.02, 0.64);
  group.add(sign);
}

function newsStand(b: Builder, group: THREE.Group, stop: Stop, random: Random) {
  b.box(4.6, 2.9, 2.2, '#3f7d6e', 0, 0, -1.4);
  b.glowing(() => b.box(4, 1.3, 0.05, '#e9b66b', 0, 1.35, -0.28));
  b.box(4.6, 0.1, 1, '#f1eadb', 0, 1.1, 0.1);
  b.slab(5.2, 1.7, 0.08, '#c97b1c', 0, 2.9, 1.5, -1.25);
  // Papers on the counter, in the rack and pegged on a line.
  for (let i = 0; i < 6; i += 1) b.box(0.55, 0.08 + (i % 3) * 0.06, 0.6, i % 2 ? '#f3f0e6' : '#ded8c8', (i - 2.5) * 0.7, 1.2, 0.15);
  for (let i = 0; i < 12; i += 1) {
    b.box(0.5, 0.62, 0.03, ['#f3f0e6', '#c8412f', '#f4a826', '#9fb6c9'][i % 4], ((i % 6) - 2.5) * 0.66, 0.12 + Math.floor(i / 6) * 0.0 + (i > 5 ? 1.75 : 0.22), i > 5 ? -0.2 : 0.62);
  }
  b.box(4.2, 0.12, 0.1, WOOD, 0, 0.2, 0.58);
  person(b, random, 0.4, -0.75, 0);
  person(b, random, 3.2, 1.1, -2.2);

  const sign = createSign(stop.sign, 4.9, 1.2, { paper: '#fbf3df', ink: '#1f4a3f', small: 'Posts from my blog' });
  sign.position.set(0, 4, 0.02);
  b.box(5.05, 1.35, 0.1, '#1f4a3f', 0, 3.33, -0.06);
  group.add(sign);
}

function noticeBoard(b: Builder, group: THREE.Group, stop: Stop, random: Random) {
  // A platform round an old tree, the usual place to stop and talk.
  b.pole(3.2, 0.5, '#b8a88c', 0, 0, -3.2, 3.1, 14);
  tree(b, random, 0, -3.4, 9.5);
  person(b, random, -2.1, -0.9, 0.4, true);
  person(b, random, 2, -0.8, -0.5, true);

  for (const x of [-2.3, 2.3]) b.box(0.18, 3.5, 0.18, WOOD, x, 0, 0.9);
  b.box(4.8, 2.1, 0.12, '#c49a63', 0, 1.1, 0.9);
  b.slab(5.2, 0.9, 0.08, '#a8653f', 0, 3.4, 1.35, -1.1);
  for (let i = 0; i < 13; i += 1) {
    b.box(
      random(0.42, 0.66), random(0.4, 0.62), 0.02,
      ['#fbf7ea', '#f7d774', '#f2b5a7', '#bcd8c8', '#c5d6e6'][i % 5],
      ((i % 7) - 3) * 0.64 + random(-0.05, 0.05),
      i > 6 ? 1.24 : 1.96 + random(0, 0.1),
      0.98,
    );
  }
  const sign = createSign(stop.sign, 3.6, 0.85, { paper: '#7a4069', ink: '#fbf3df', small: 'Leave a note' });
  sign.position.set(0, 4.35, 1.02);
  b.box(3.72, 0.97, 0.08, '#2c2f2b', 0, 3.87, 0.95);
  group.add(sign);
}

function postOffice(b: Builder, group: THREE.Group, stop: Stop, random: Random, night: boolean) {
  b.box(7, 3.6, 4.4, '#d8644a', 0, 0, -2.6);
  b.box(7.4, 0.3, 4.9, '#f1eadb', 0, 3.6, -2.5);
  b.box(7.2, 0.4, 4.6, '#f1eadb', 0, 0, -2.6);
  const pane = night ? '#ffd58a' : '#e8c07c';
  for (const x of [-2.3, 2.3]) {
    b.box(1.5, 1.7, 0.1, '#f1eadb', x, 1.1, -0.38);
    b.glowing(() => b.box(1.2, 1.4, 0.12, pane, x, 1.25, -0.36));
  }
  b.box(1.5, 2.5, 0.1, '#5a3324', 0, 0.4, -0.38);
  b.box(2.1, 0.2, 0.9, '#cfc3a8', 0, 0, 0.1);
  // The letter box out front.
  b.pole(0.42, 1.5, '#c1281f', 2.6, 0, 1.4, 0.42, 14);
  b.ball(0.43, '#c1281f', 2.6, 1.5, 1.4, 1);
  b.box(0.45, 0.07, 0.06, '#1b1b1c', 2.6, 1.22, 1.8);
  b.box(0.36, 0.28, 0.04, '#f3f1e8', 2.6, 0.75, 1.82);
  person(b, random, -2.4, 1.2, 0.7);

  const sign = createSign(stop.sign, 5.8, 1.25, { paper: '#c1281f', ink: '#fbf3df', small: 'Send me a message' });
  sign.position.set(0, 4.65, -0.02);
  b.box(5.95, 1.4, 0.1, '#5a1a14', 0, 3.95, -0.1);
  group.add(sign);
}

/** The middle of the loop: temple, pond, fields and trees. */
function middle(b: Builder, random: Random, road: Road) {
  b.at(0, 0, 0, 0, () => {
    b.box(11, 0.5, 11, '#b8a88c');
    b.box(8.6, 0.5, 8.6, '#c9b99b', 0, 0.5);
    b.box(6.4, 0.5, 6.4, '#b8a88c', 0, 1);
    b.box(4, 3, 4, BRICK, 0, 1.5);
    for (const [x, z] of [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]]) b.box(0.26, 2.7, 0.26, WOOD, x, 1.5, z);
    for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      b.at(0, 0, 0, turn, () => {
        b.box(1.3, 2, 0.12, '#d9a13a', 0, 1.6, 2.02);
        b.box(0.95, 1.8, 0.14, '#5a3324', 0, 1.6, 2.04);
        b.garland([-2.6, 4.1, 2.75], [2.6, 4.1, 2.75], 0.5, FLOWERS, 0.12);
      });
    }
    const roof = (size: number, h: number, y: number) =>
      b.add(new THREE.CylinderGeometry(size * 0.42, size, h, 4).rotateY(Math.PI / 4).translate(0, y + h / 2, 0), '#8c3f2c');
    roof(5, 1.7, 4.2);
    b.box(2.6, 1.3, 2.6, BRICK, 0, 5.8);
    roof(3.4, 1.8, 7);
    b.pole(0.5, 0.7, '#e3aa35', 0, 8.7, 0, 0.3, 8);
    b.ball(0.36, '#f2bf4b', 0, 9.7, 0, 1);
    b.pole(0.09, 1.1, '#f2bf4b', 0, 9.9, 0, 0.01);
    b.box(0.08, 7, 0.08, '#8b8f89', 4.4, 0.5, 4.4);
    b.box(1.3, 0.8, 0.04, '#c8412f', 5.05, 6.6, 4.4);
  });

  const pond = -road.half * 0.72;
  b.pole(6.6, 0.12, '#b8a88c', pond, 0, 0, 6.6, 22);
  b.pole(5.9, 0.14, '#6f9ea6', pond, 0, 0, 5.9, 22);
  for (let i = 0; i < 9; i += 1) {
    const [x, z] = [pond + random(-4, 4), random(-3.6, 3.6)];
    b.pole(0.5, 0.05, '#5b8a4a', x, 0.13, z, 0.5, 8);
    if (i % 3 === 0) b.ball(0.2, '#e58ba5', x, 0.3, z);
  }

  // Mustard and young rice in strips.
  const field = road.half * 0.72;
  for (let i = -3; i <= 3; i += 1) {
    for (let k = 0; k < 9; k += 1) {
      b.box(1.5, random(0.35, 0.6), 0.75, i % 2 ? '#d9b63a' : '#7fa348', field + i * 1.75, 0, (k - 4) * 1.5);
    }
  }
  for (const [x, z, size] of [[-9, 11, 7], [10, -12, 8], [-10, -11, 6.5], [9, 12, 6]] as const) tree(b, random, x, z, size);
}

/** Poles and the tangle of wires every Nepali street has. */
function wires(b: Builder, road: Road, stops: Stop[]) {
  const points: number[] = [];
  const count = stops.length;
  // Halfway between two shops, so no pole stands in front of one.
  const spot = (i: number) => stops[0].s + ((i + 0.5) / count) * road.length;
  for (let i = 0; i < count; i += 1) {
    const here = road.at(spot(i), -7.4);
    const next = road.at(spot(i + 1), -7.4);
    b.pole(0.13, 8, '#8d8a82', here.x, 0, here.z, 0.09);
    b.at(here.x, 0, here.z, here.heading, () => {
      b.box(1.7, 0.1, 0.1, '#5f5c55', 0, 7.4, 0);
      b.box(1.1, 0.1, 0.1, '#5f5c55', 0, 6.8, 0);
      b.box(0.06, 0.06, 1.1, '#5f5c55', 0, 6.2, 0);
    });
    // Street lamp leaning over the road.
    const lamp = road.at(spot(i), -6.1);
    b.at(lamp.x, 0, lamp.z, lamp.heading, () => {
      b.box(1.4, 0.07, 0.07, '#5f5c55', -0.6, 6.45, 0);
      b.glowing(() => b.box(0.5, 0.1, 0.24, '#ffe6ad', 0, 6.36, 0));
    });
    for (let w = 0; w < 6; w += 1) {
      const spread = ((w % 3) - 1) * 0.7;
      const top = w < 3 ? 7.45 : 6.85;
      const sag = 0.5 + w * 0.13;
      const wire = (t: number) => {
        points.push(
          here.x + (next.x - here.x) * t + Math.cos(here.heading) * spread,
          top - Math.sin(t * Math.PI) * sag,
          here.z + (next.z - here.z) * t - Math.sin(here.heading) * spread,
        );
      };
      for (let k = 0; k < 8; k += 1) {
        wire(k / 8);
        wire((k + 1) / 8);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#2b2a2c' }));
}

function gate(b: Builder, group: THREE.Group, plan: TownPlan) {
  const here = plan.road.at(plan.gate);
  const holder = new THREE.Group();
  holder.position.set(here.x, 0, here.z);
  holder.rotation.y = here.heading;
  b.at(here.x, 0, here.z, here.heading, () => {
    for (const x of [-7.1, 7.1]) {
      b.box(1.2, 6.6, 1.2, BRICK, x, 0, 0);
      b.box(1.6, 0.4, 1.6, '#f1eadb', x, 0, 0);
      b.box(1.6, 0.3, 1.6, '#f1eadb', x, 6.6, 0);
      b.add(new THREE.ConeGeometry(1.2, 1.2, 4).rotateY(Math.PI / 4).translate(x, 7.5, 0), '#8c3f2c');
      b.ball(0.2, '#f2bf4b', x, 8.2, 0, 1);
    }
    b.box(13.2, 1.9, 0.5, BRICK, 0, 5.3, 0);
    for (const z of [-0.55, 0.55]) {
      for (const x of [-4.3, 0, 4.3]) b.garland([x - 2.1, 5.3, z], [x + 2.1, 5.3, z], 0.75, FLOWERS, 0.13);
    }
  });
  for (const side of [1, -1]) {
    const sign = createSign('नेपालगन्जमा स्वागत छ', 11.6, 1.6, { paper: '#1f6b47', ink: '#fbf3df', small: 'Welcome to Nepalgunj' });
    sign.position.set(0, 6.25, side * 0.27);
    sign.rotation.y = side > 0 ? 0 : Math.PI;
    holder.add(sign);
  }
  group.add(holder);
}

export function createTown(plan: TownPlan, night: boolean): Town {
  const { road, stops } = plan;
  const object = new THREE.Group();
  const random = seeded(77);
  const b = new Builder();

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(460, 40).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#a7a05c' }),
  );
  ground.receiveShadow = true;
  object.add(
    ground,
    strip(road, -8.2, 22, 0.02, '#c2a57c'),
    strip(road, -LANE, LANE, 0.05, '#6d6a68'),
    strip(road, LANE, LANE + 0.35, 0.07, '#d8cfba'),
    strip(road, -LANE - 0.35, -LANE, 0.07, '#d8cfba'),
  );
  for (let s = 0; s < road.length; s += 5) {
    const mark = road.at(s);
    b.at(mark.x, 0.06, mark.z, mark.heading, () => b.box(0.16, 0.02, 2, '#e8dfc8'));
  }

  const mela = createMela();
  const gap = road.length / stops.length;
  stops.forEach((stop, index) => {
    const front = road.at(stop.s, FRONT);
    // Shops are built facing +z, so turn them to look across the road.
    const facing = front.heading - Math.PI / 2;
    const group = new THREE.Group();
    group.position.set(front.x, 0, front.z);
    group.rotation.y = facing;
    b.at(front.x, 0, front.z, facing, () => {
      if (stop.kind === 'project') projectShop(b, group, stop, index, night);
      if (stop.kind === 'about') teaStall(b, group, stop, random);
      if (stop.kind === 'skills') workshop(b, group, stop, random, night);
      if (stop.kind === 'blog') newsStand(b, group, stop, random);
      if (stop.kind === 'chat') noticeBoard(b, group, stop, random);
      if (stop.kind === 'mela') drawMela(b);
      if (stop.kind === 'contact') postOffice(b, group, stop, random, night);
    });
    if (stop.kind === 'mela') group.add(mela.object);
    object.add(group);

    // Two houses in each gap, except where the welcome gate stands.
    for (const side of [0.36, 0.64]) {
      const s = stop.s + gap * side;
      const place = road.at(s, FRONT + 0.6);
      b.at(place.x, 0, place.z, place.heading - Math.PI / 2, () =>
        house(b, random, 6.9, 7, 2 + Math.floor(random(0, 2.6)), night),
      );
      if (random() > 0.35) {
        const spot = road.at(s + random(-2, 2), 7.4);
        b.at(spot.x, 0, spot.z, spot.heading - Math.PI / 2, () => person(b, random, 0, 0, random(-1.2, 1.2)));
      }
    }
    // Taller ones behind, and trees between.
    for (const side of [0.1, 0.52, 0.86]) {
      const place = road.at(stop.s + gap * side, 27 + random(0, 6));
      b.at(place.x, 0, place.z, place.heading - Math.PI / 2, () =>
        house(b, random, random(7, 9.5), 7, 3 + Math.floor(random(0, 2.8)), night, true),
      );
    }
    const shade = road.at(stop.s + gap * 0.26, FRONT + random(6, 9));
    tree(b, random, shade.x, shade.z, random(7, 9.5));
  });

  middle(b, random, road);
  gate(b, object, plan);
  object.add(wires(b, road, stops), b.finish());

  // The Churia hills, far to the north.
  const hills = new Builder();
  for (let i = 0; i < 17; i += 1) {
    const x = (i - 8) * 48 + random(-14, 14);
    const h = random(20, 46);
    hills.add(new THREE.ConeGeometry(h * 2, h, 5).rotateY(random(0, 3)).translate(x, h / 2 - 4, -330 - random(0, 40)), night ? '#1c2540' : '#a98a94');
  }
  const range = hills.finish();
  (range.children[0] as THREE.Mesh).material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  range.children[0].castShadow = false;
  object.add(range);

  // Kites, and steam off the kettle.
  const kites = ['#c8412f', '#f4a826', '#2f6690'].map((colour, i) => {
    const kite = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.8).rotateZ(Math.PI / 4),
      new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide }),
    );
    kite.userData = { x: (i - 1) * 26, y: 24 + i * 5, z: -14 + i * 9 };
    object.add(kite);
    return kite;
  });
  const stall = stops.find((stop) => stop.kind === 'about')!;
  const kettle = road.at(stall.s, FRONT);
  const steam = Array.from({ length: 6 }, () => {
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.16, 1),
      new THREE.MeshBasicMaterial({ color: '#fff6e6', transparent: true, depthWrite: false }),
    );
    object.add(puff);
    return puff;
  });
  const outX = Math.cos(kettle.heading);
  const outZ = -Math.sin(kettle.heading);

  return {
    object,
    setStalls: mela.setStalls,
    animate(time) {
      mela.animate(time);
      kites.forEach((kite, i) => {
        const { x, y, z } = kite.userData as { x: number; y: number; z: number };
        kite.position.set(x + Math.sin(time * 0.3 + i) * 7, y + Math.sin(time * 0.7 + i * 2) * 2, z);
        kite.rotation.set(0.4, Math.sin(time * 0.5 + i) * 0.5, Math.sin(time * 1.1 + i) * 0.3);
      });
      steam.forEach((puff, i) => {
        const age = (time * 0.35 + i / steam.length) % 1;
        const along = -1.7 * Math.sin(kettle.heading);
        const alongZ = -1.7 * Math.cos(kettle.heading);
        puff.position.set(
          kettle.x + along + outX * 0.5 + Math.sin(time + i) * 0.12,
          1.4 + age * 1.9,
          kettle.z + alongZ + outZ * 0.5,
        );
        puff.scale.setScalar(0.6 + age * 1.6);
        (puff.material as THREE.MeshBasicMaterial).opacity = (1 - age) * 0.4;
      });
    },
  };
}
