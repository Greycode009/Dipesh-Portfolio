import * as THREE from 'three';
import { seeded } from './builder';

interface Light {
  top: string;
  middle: string;
  low: string;
  fog: string;
  sun: string;
  sunPower: number;
  above: string;
  below: string;
  fill: number;
}

const EVENING: Light = {
  top: '#5b7fa6', middle: '#f0b98a', low: '#ffd79a', fog: '#e9bd93',
  sun: '#ffc27d', sunPower: 3.1, above: '#e2e0e6', below: '#c9a17a', fill: 2.7,
};
const NIGHT: Light = {
  top: '#0b1226', middle: '#1d2947', low: '#4a4157', fog: '#1c2540',
  sun: '#9db4e8', sunPower: 0.75, above: '#8193c4', below: '#75604f', fill: 1.9,
};

/** Low sun in the west, or a moon when the site is in its dark theme. */
export function createSky(scene: THREE.Scene, night: boolean, shadowSize: number) {
  const light = night ? NIGHT : EVENING;
  scene.fog = new THREE.Fog(light.fog, 60, 330);
  scene.background = new THREE.Color(light.fog);

  // A dome coloured from the horizon up.
  const dome = new THREE.SphereGeometry(430, 32, 24);
  const heights = dome.attributes.position;
  const colours = new Float32Array(heights.count * 3);
  const [low, middle, top] = [light.low, light.middle, light.top].map((c) => new THREE.Color(c));
  const mixed = new THREE.Color();
  for (let i = 0; i < heights.count; i += 1) {
    const h = Math.max(0, heights.getY(i) / 430);
    if (h < 0.18) mixed.lerpColors(low, middle, h / 0.18);
    else mixed.lerpColors(middle, top, Math.min(1, (h - 0.18) / 0.5));
    mixed.toArray(colours, i * 3);
  }
  dome.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const sky = new THREE.Mesh(
    dome,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  sky.renderOrder = -2;
  scene.add(sky);

  const towards = new THREE.Vector3(-0.8, night ? 0.6 : 0.34, 0.42).normalize();
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(night ? 13 : 24, 40),
    new THREE.MeshBasicMaterial({ color: night ? '#eef1fb' : '#fff0c2', fog: false, depthWrite: false }),
  );
  disc.position.copy(towards).multiplyScalar(420);
  disc.lookAt(0, 0, 0);
  disc.renderOrder = -1;
  sky.add(disc);

  if (night) {
    const points: number[] = [];
    const random = seeded(5);
    for (let i = 0; i < 420; i += 1) {
      const turn = random(0, Math.PI * 2);
      const y = random(0.14, 0.98);
      const flat = Math.sqrt(1 - y * y);
      points.push(Math.cos(turn) * flat * 415, y * 415, Math.sin(turn) * flat * 415);
    }
    const stars = new THREE.BufferGeometry();
    stars.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    sky.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#dfe6ff', size: 1.7, fog: false, sizeAttenuation: false })));
  }

  const sun = new THREE.DirectionalLight(light.sun, light.sunPower);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.normalBias = 0.12;
  const reach = 46;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 190 });
  scene.add(sun, sun.target, new THREE.HemisphereLight(light.above, light.below, light.fill));

  return {
    /** Shadows are only drawn near the rickshaw, so they travel with it. */
    follow(x: number, z: number) {
      // Whole steps, or shadow edges shimmer while driving.
      const step = (reach * 2) / shadowSize * 8;
      const sx = Math.round(x / step) * step;
      const sz = Math.round(z / step) * step;
      sun.target.position.set(sx, 0, sz);
      sun.position.set(sx + towards.x * 90, towards.y * 90, sz + towards.z * 90);
      sky.position.set(x, 0, z);
    },
  };
}
