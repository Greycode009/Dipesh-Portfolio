import * as THREE from 'three';
import { createCows } from './cows';
import { createRickshaw } from './rickshaw';
import { VERGE } from './road';
import { createSky } from './sky';
import { createSound } from './sound';
import type { Stop, TownPlan } from './stops';
import { createTown } from './town';

const MAX_SPEED = 15;
const POWER = 11;
const BRAKE = 24;
const REVERSE = 5;
const STEERING = 2.1;
const GRIP = 7;
/** Metres either side of a shop where its doorbell works. */
const REACH = 8;
const STEP = 1 / 60;
/** Keep left. */
const LANE = 2.4;

export interface RideEvents {
  onNearby: (stop: Stop | null) => void;
  /** The rickshaw reached a stop it was sent to. */
  onArrive: (stop: Stop) => void;
  onFirstMove: () => void;
}

const KEYS: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};

const clamp = THREE.MathUtils.clamp;
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Throws when the browser cannot draw 3D. */
export function createRide(canvas: HTMLCanvasElement, plan: TownPlan, night: boolean, events: RideEvents) {
  const phone = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.3, 900);
  const { road, stops } = plan;
  const sky = createSky(scene, night, phone ? 1024 : 2048);
  const town = createTown(plan, night);
  const rickshaw = createRickshaw(night);
  const cows = createCows(road, [
    { s: stops[1].s + road.length / stops.length / 2, offset: 1.6 },
    { s: stops[Math.floor(stops.length * 0.55)].s + road.length / stops.length / 2, offset: -1.4 },
    { s: stops[stops.length - 2].s + road.length / stops.length / 2, offset: 2.6 },
  ]);
  scene.add(town.object, rickshaw.object, cows.object);
  const sound = createSound();

  // ------------------------------------------------------------- state
  const start = road.at(plan.gate - 9.5, LANE);
  const position = new THREE.Vector3(start.x, 0, start.z);
  const velocity = new THREE.Vector3();
  const front = new THREE.Vector3();
  const side = new THREE.Vector3();
  let heading = start.heading;
  let speed = 0;
  let steer = 0;
  let rolled = 0;
  let shake = 0;
  let time = 0;
  let moved = false;
  let paused = false;
  let soundOn = false;
  let nearby: Stop | null = null;
  let destination: Stop | null = null;
  let viewing: Stop | null = null;
  const held = new Set<string>();
  const stick = { x: 0, y: 0 };

  function wish() {
    const x = Number(held.has('right')) - Number(held.has('left')) + stick.x;
    const y = Number(held.has('up')) - Number(held.has('down')) + stick.y;
    return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
  }

  /** Steers along the left lane towards the stop it was sent to. */
  function autopilot(stop: Stop) {
    const here = road.locate(position.x, position.z);
    let left = road.between(here.s, stop.s);
    if (left < -REACH) left += road.length;
    const aim = road.at(here.s + 7, LANE);
    const want = Math.atan2(aim.x - position.x, aim.z - position.z);
    const off = Math.atan2(Math.sin(want - heading), Math.cos(want - heading));
    const pace = Math.min(MAX_SPEED, Math.sqrt(Math.max(0, left) * 2 * 7)) * (Math.abs(off) > 0.8 ? 0.35 : 1);
    if (left < 0.8 && Math.abs(speed) < 1.5) {
      destination = null;
      events.onArrive(stop);
    }
    return { x: clamp(-off * 2.4, -1, 1), y: left < 0.8 ? -Math.sign(speed) : clamp((pace - speed) * 0.7, -1, 1) };
  }

  /** Pushes the rickshaw out of something solid and takes the speed off. */
  function bump(nx: number, nz: number, depth: number) {
    position.x += nx * depth;
    position.z += nz * depth;
    const into = velocity.x * nx + velocity.z * nz;
    if (into >= 0) return;
    velocity.x -= nx * into * 1.25;
    velocity.z -= nz * into * 1.25;
    if (into < -4) shake = Math.min(1, -into / MAX_SPEED);
  }

  function step(dt: number) {
    const input = paused ? { x: 0, y: 0 } : wish();
    if (!paused && (input.x || input.y)) {
      destination = null;
      if (!moved && input.y) {
        moved = true;
        events.onFirstMove();
      }
    }
    const { x, y } = destination ? autopilot(destination) : input;

    front.set(Math.sin(heading), 0, Math.cos(heading));
    side.set(front.z, 0, -front.x);
    speed = velocity.dot(front);
    const slide = velocity.dot(side);
    if (y > 0) speed += (speed < 0 ? BRAKE : POWER * (1.05 - Math.max(0, speed) / MAX_SPEED)) * y * dt;
    else if (y < 0) speed += (speed > 0.2 ? BRAKE : speed > -REVERSE ? POWER * 0.6 : 0) * y * dt;
    else speed *= Math.exp(-(paused ? 4 : 1.1) * dt);
    steer += (x - steer) * ease(9, dt);
    const turning = Math.min(1, Math.abs(speed) / 3) * (1 - 0.45 * Math.min(1, Math.abs(speed) / MAX_SPEED));
    heading -= steer * STEERING * turning * Math.sign(speed || 1) * dt;
    velocity.copy(front).multiplyScalar(speed).addScaledVector(side, slide * Math.exp(-GRIP * dt));
    position.addScaledVector(velocity, dt);
    rolled += (speed / 0.29) * dt;

    // The verge keeps the rickshaw on the street.
    const here = road.locate(position.x, position.z);
    const over = Math.abs(here.offset) - VERGE;
    if (over > 0) {
      const out = road.at(here.s).heading;
      const way = -Math.sign(here.offset);
      bump(Math.cos(out) * way, -Math.sin(out) * way, over);
    }
    cows.step(dt, time);
    for (const cow of cows.cows) {
      const dx = position.x - cow.x;
      const dz = position.z - cow.z;
      const apart = Math.hypot(dx, dz) || 1;
      const touch = cow.radius + 1;
      if (apart < touch) {
        bump(dx / apart, dz / apart, touch - apart);
        // Autopilot does not get to wait behind a cow all evening.
        if (destination) cows.honk(position.x, position.z);
      } else if (destination && apart < 16) cows.honk(position.x, position.z);
    }

    let closest: Stop | null = null;
    let best = REACH;
    for (const stop of stops) {
      const away = Math.abs(road.between(here.s, stop.s));
      if (away < best) [closest, best] = [stop, away];
    }
    if (closest !== nearby) {
      nearby = closest;
      events.onNearby(nearby);
    }
  }

  // ------------------------------------------------------------ camera
  const eye = new THREE.Vector3();
  const target = new THREE.Vector3();
  const wantEye = new THREE.Vector3();
  const wantTarget = new THREE.Vector3();
  let panel = 0;
  let settled = false;

  function look(dt: number) {
    const narrow = camera.aspect < 0.9;
    if (viewing) {
      // Across the road, square to the shop.
      const from = road.at(viewing.s, narrow ? -15 : -6.5);
      const shop = road.at(viewing.s, 8.6);
      wantEye.set(from.x, 4.6, from.z);
      wantTarget.set(shop.x, narrow ? 3.4 : 4.4, shop.z);
    } else {
      const back = narrow ? 9.5 : 8;
      const fx = Math.sin(heading);
      const fz = Math.cos(heading);
      // Lean the view towards a shop as the rickshaw pulls up to it.
      const glance = nearby && moved ? clamp(1 - Math.abs(speed) / 7, 0, 1) : 0;
      const shop = nearby ? road.at(nearby.s, 8.6) : null;
      wantEye.set(position.x - fx * back, 3.9 + glance * 0.6, position.z - fz * back);
      wantTarget.set(position.x + fx * 7, 2, position.z + fz * 7);
      if (shop) {
        const inner = road.at(road.locate(position.x, position.z).s - 6, -5.5);
        wantEye.lerp(new THREE.Vector3(inner.x, 4.6, inner.z), glance * 0.75);
        wantTarget.lerp(new THREE.Vector3(shop.x, 3.6, shop.z), glance * 0.75);
      }
    }
    if (!settled) {
      // Opening move: start high above the gate and settle behind the driver.
      const above = road.at(plan.gate - 32, -3);
      eye.set(above.x, 15, above.z);
      target.copy(wantTarget);
      settled = true;
    }
    const rate = moved || viewing || destination ? 3.6 : 1.5;
    eye.lerp(wantEye, ease(rate, dt));
    target.lerp(wantTarget, ease(rate * 1.4, dt));
    camera.position.copy(eye);
    if (shake > 0.01) {
      camera.position.y += Math.sin(time * 70) * shake * 0.16;
      shake *= Math.exp(-7 * dt);
    }
    camera.lookAt(target);

    const fov = (narrow ? 64 : 52) + (Math.abs(speed) / MAX_SPEED) * 8;
    camera.fov += (fov - camera.fov) * ease(4, dt);
    // Slide the picture out from behind the open panel.
    panel += ((viewing ? 1 : 0) - panel) * ease(5, dt);
    const { x: w, y: h } = size;
    const wide = w >= 768;
    camera.setViewOffset(w, h, wide ? panel * Math.min(260, w * 0.18) : 0, wide ? 0 : panel * h * 0.22, w, h);
  }

  // -------------------------------------------------------------- loop
  const size = new THREE.Vector2(1, 1);
  const resize = () => {
    const box = canvas.parentElement!;
    size.set(Math.max(1, box.clientWidth), Math.max(1, box.clientHeight));
    renderer.setSize(size.x, size.y, false);
    camera.aspect = size.x / size.y;
    camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement!);
  resize();

  let last = performance.now();
  let owed = 0;
  renderer.setAnimationLoop((now: number) => {
    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = now;
    owed += dt;
    time += dt;
    while (owed >= STEP) {
      step(STEP);
      owed -= STEP;
    }
    const pace = Math.abs(speed) / MAX_SPEED;
    rickshaw.object.position.copy(position);
    rickshaw.object.rotation.y = heading;
    rickshaw.pose(rolled, steer, steer * pace * 0.1, Math.sin(time * 34) * 0.006 + Math.sin(rolled * 1.7) * pace * 0.018);
    town.animate(time);
    sky.follow(position.x, position.z);
    sound.drive(Math.abs(speed), soundOn && !paused);
    look(dt);
    renderer.render(scene, camera);
  });

  // ------------------------------------------------------------- input
  const horn = () => {
    sound.horn();
    cows.honk(position.x, position.z);
  };
  const typing = (event: KeyboardEvent) =>
    event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [role="dialog"]');
  const onKeyDown = (event: KeyboardEvent) => {
    if (typing(event) || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = KEYS[event.code];
    if (key) {
      held.add(key);
      event.preventDefault();
    } else if (event.code === 'KeyH' && !event.repeat) horn();
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (KEYS[event.code]) held.delete(KEYS[event.code]);
  };
  const letGo = () => held.clear();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', letGo);

  return {
    horn,
    setStick(x: number, y: number) {
      stick.x = x;
      stick.y = y;
    },
    /** Sends the rickshaw to a stop by itself. */
    driveTo(id: string) {
      destination = stops.find((stop) => stop.id === id) ?? null;
      if (destination && !moved) {
        moved = true;
        events.onFirstMove();
      }
    },
    setViewing(stop: Stop | null) {
      viewing = stop;
      paused = stop !== null;
      held.clear();
      stick.x = 0;
      stick.y = 0;
      if (paused) sound.setEngine(false);
    },
    setStalls: town.setStalls,
    setSound(on: boolean) {
      soundOn = on;
      sound.setEngine(on);
    },
    /** For tests and for looking around while developing. */
    debug: {
      scene, camera, renderer,
      state: () => ({ ...road.locate(position.x, position.z), x: position.x, z: position.z, heading, speed, nearby: nearby?.id ?? null, destination: destination?.id ?? null }),
      place(s: number, offset = LANE) {
        const at = road.at(s, offset);
        position.set(at.x, 0, at.z);
        velocity.set(0, 0, 0);
        heading = at.heading;
        moved = true;
      },
    },
    stop() {
      renderer.setAnimationLoop(null);
      watcher.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', letGo);
      sound.close();
      scene.traverse((item) => {
        const mesh = item as THREE.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material as THREE.MeshBasicMaterial | undefined;
        material?.map?.dispose();
        material?.dispose();
      });
      renderer.dispose();
    },
  };
}

export type RideGame = ReturnType<typeof createRide>;
