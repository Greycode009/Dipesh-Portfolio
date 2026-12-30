import * as THREE from 'three';
import { Builder } from './builder';

const GREEN = '#1f6b47';
const GREEN_DARK = '#17503a';
const MARIGOLD = '#f4a826';
const CANVAS = '#22262a';

export interface Rickshaw {
  object: THREE.Group;
  /** Turns the wheels, steers the front one and leans the body. */
  pose: (rolled: number, steer: number, lean: number, bounce: number) => void;
  lamp: THREE.SpotLight;
}

/** A side view cut out of a block as wide as the rickshaw. */
function sideShape(points: [number, number][], width: number) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  return new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.08,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
  })
    .rotateY(-Math.PI / 2)
    .translate((width - 0.08) / 2, 0, 0);
}

function createWheel() {
  const builder = new Builder();
  builder.add(new THREE.CylinderGeometry(0.29, 0.29, 0.15, 14).rotateZ(Math.PI / 2), '#1b1b1c');
  builder.add(new THREE.CylinderGeometry(0.16, 0.16, 0.17, 8).rotateZ(Math.PI / 2), '#c9ccc6');
  builder.add(new THREE.BoxGeometry(0.18, 0.08, 0.26), '#8b8f89');
  return builder.finish();
}

/** Three wheels, a canvas roof and a driver. Faces +z; sizes in metres. */
export function createRickshaw(night: boolean): Rickshaw {
  const b = new Builder();

  // Tub, driver's floor and the nose in front of the driver's knees.
  b.add(
    sideShape(
      [
        [-1.35, 0.36], [-1.42, 0.62], [-1.38, 1.02], [-0.42, 1.02], [-0.36, 0.5],
        [0.5, 0.48], [0.62, 1.04], [0.86, 1.08], [1.18, 0.86], [1.3, 0.56], [1.2, 0.36],
      ],
      1.3,
    ),
    GREEN,
  );
  b.box(1.36, 0.1, 2.5, GREEN_DARK, 0, 0.3, -0.1);
  b.box(1.4, 0.07, 1.0, MARIGOLD, 0, 0.8, -0.9);
  b.box(1.06, 0.5, 0.14, '#9c2f2f', 0, 1.0, -1.2);
  b.box(1.06, 0.14, 0.5, '#9c2f2f', 0, 1.0, -0.86);

  // Canvas roof, back and the frame that holds them.
  b.add(
    sideShape(
      [[-1.44, 1.66], [-1.36, 1.84], [-0.9, 1.93], [0.1, 1.92], [0.66, 1.8], [0.74, 1.7], [0, 1.76], [-1.3, 1.7]],
      1.42,
    ),
    CANVAS,
  );
  b.slab(1.3, 0.7, 0.05, CANVAS, 0, 1.02, -1.36, -0.03);
  b.box(0.6, 0.24, 0.02, '#8fa7a5', 0, 1.36, -1.42);
  for (const x of [-0.62, 0.62]) {
    b.slab(0.05, 0.76, 0.05, GREEN_DARK, x, 1.02, 0.84, -0.26);
    b.pole(0.025, 0.74, GREEN_DARK, x, 1.02, -0.38);
    b.box(0.03, 0.03, 0.9, '#c9ccc6', x, 1.34, -0.86);
    b.box(0.1, 0.16, 0.05, '#c9ccc6', x * 1.28, 1.34, 0.76);
  }
  b.box(1.26, 0.04, 0.04, GREEN_DARK, 0, 1.4, 0.76);

  // Front mudguard, bumper, plate.
  b.add(
    new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12, 1, false, 0, Math.PI)
      .rotateZ(Math.PI / 2)
      .rotateX(-Math.PI / 2)
      .translate(0, 0.34, 1.12),
    MARIGOLD,
  );
  b.box(1.1, 0.06, 0.06, '#c9ccc6', 0, 0.4, -1.5);
  b.box(0.42, 0.13, 0.02, '#f3f1e8', 0, 0.62, -1.46);

  // Marigolds across the windscreen, as for a festival.
  b.garland([-0.62, 1.74, 0.76], [0.62, 1.74, 0.76], 0.16, [MARIGOLD, '#e8791d'], 0.055);

  // The driver, in a Dhaka topi.
  b.box(0.42, 0.14, 0.4, '#3b3a36', 0, 0.86, -0.06);
  b.box(0.4, 0.46, 0.24, '#e9e4d6', 0, 0.98, -0.1);
  b.ball(0.135, '#9a6844', 0, 1.56, -0.07, 1);
  b.pole(0.135, 0.12, '#b5405a', 0, 1.6, -0.08, 0.11, 8);
  for (const x of [-0.22, 0.22]) {
    b.add(new THREE.BoxGeometry(0.09, 0.09, 0.56).rotateX(0.28).translate(x, 1.24, 0.2), '#e9e4d6');
    b.box(0.13, 0.13, 0.5, '#4d5a66', x * 0.6, 0.84, 0.2);
  }
  b.box(0.72, 0.04, 0.04, '#2c2c2c', 0, 1.14, 0.48);

  b.glowing(() => {
    b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12).rotateX(Math.PI / 2).translate(0, 0.86, 1.22), '#fff1c4');
    for (const x of [-0.5, 0.5]) b.box(0.14, 0.09, 0.03, '#d8432f', x, 0.86, -1.44);
  });

  const body = b.finish();
  const object = new THREE.Group();
  object.add(body);

  const front = new THREE.Group();
  front.position.set(0, 0.29, 1.12);
  const wheels = [createWheel(), createWheel(), createWheel()];
  front.add(wheels[0]);
  wheels[1].position.set(-0.6, 0.29, -0.86);
  wheels[2].position.set(0.6, 0.29, -0.86);
  object.add(front, wheels[1], wheels[2]);

  const lamp = new THREE.SpotLight('#ffe2a8', night ? 260 : 0, 34, 0.5, 0.7, 1.7);
  lamp.position.set(0, 0.95, 1.2);
  lamp.target.position.set(0, 0, 9);
  object.add(lamp, lamp.target);

  return {
    object,
    lamp,
    pose(rolled, steer, lean, bounce) {
      wheels.forEach((wheel) => {
        wheel.rotation.x = rolled;
      });
      front.rotation.y = -steer * 0.5;
      body.rotation.z = lean;
      body.position.y = bounce;
    },
  };
}
