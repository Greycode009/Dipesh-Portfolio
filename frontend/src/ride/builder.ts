import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Colour = THREE.ColorRepresentation;

/**
 * Collects simple coloured shapes and turns them into one mesh, so a whole
 * street costs the graphics card about as much as a single box.
 *
 * `y` is always the bottom of the shape.
 */
export class Builder {
  private solid: THREE.BufferGeometry[] = [];
  private glow: THREE.BufferGeometry[] = [];
  private frame = new THREE.Matrix4();
  private lit = false;

  /** Everything built inside `draw` is relative to this place. */
  at(x: number, y: number, z: number, turn: number, draw: () => void) {
    const before = this.frame.clone();
    this.frame.multiply(
      new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z),
    );
    draw();
    this.frame = before;
  }

  /** Shapes built inside `draw` shine by themselves: lamps, lit windows. */
  glowing(draw: () => void) {
    this.lit = true;
    draw();
    this.lit = false;
  }

  add(shape: THREE.BufferGeometry, colour: Colour) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    if (geometry !== shape) shape.dispose();
    geometry.deleteAttribute('uv');
    geometry.applyMatrix4(this.frame);

    const { r, g, b } = new THREE.Color(colour);
    const count = geometry.attributes.position.count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) colours.set([r, g, b], i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    (this.lit ? this.glow : this.solid).push(geometry);
  }

  box(w: number, h: number, d: number, colour: Colour, x = 0, y = 0, z = 0) {
    this.add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), colour);
  }

  /** A box leaning forwards (+) or back around its bottom edge. */
  slab(w: number, h: number, d: number, colour: Colour, x: number, y: number, z: number, tilt: number) {
    this.add(
      new THREE.BoxGeometry(w, h, d)
        .translate(0, h / 2, 0)
        .rotateX(tilt)
        .translate(x, y, z),
      colour,
    );
  }

  pole(radius: number, h: number, colour: Colour, x = 0, y = 0, z = 0, top = radius, sides = 7) {
    this.add(
      new THREE.CylinderGeometry(top, radius, h, sides).translate(x, y + h / 2, z),
      colour,
    );
  }

  ball(radius: number, colour: Colour, x: number, y: number, z: number, detail = 0) {
    this.add(
      new THREE.IcosahedronGeometry(radius, detail).translate(x, y, z),
      colour,
    );
  }

  /** A sagging string of flowers or lamps between two points. */
  garland(from: THREE.Vector3Tuple, to: THREE.Vector3Tuple, sag: number, colours: Colour[], radius = 0.13) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const count = Math.ceil(length / (radius * 2.1));
    for (let i = 0; i <= count; i += 1) {
      const t = i / count;
      this.ball(
        radius,
        colours[i % colours.length],
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * sag,
        from[2] + (to[2] - from[2]) * t,
      );
    }
  }

  finish(): THREE.Group {
    const group = new THREE.Group();
    if (this.solid.length) {
      const mesh = new THREE.Mesh(
        mergeGeometries(this.solid),
        new THREE.MeshLambertMaterial({ vertexColors: true }),
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (this.glow.length) {
      group.add(
        new THREE.Mesh(
          mergeGeometries(this.glow),
          new THREE.MeshBasicMaterial({ vertexColors: true }),
        ),
      );
    }
    [...this.solid, ...this.glow].forEach((geometry) => geometry.dispose());
    return group;
  }
}

/** The same "random" numbers every time, so the town never changes shape. */
export function seeded(seed: number) {
  let state = seed;
  return (min = 0, max = 1) => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return min + (state / 4294967296) * (max - min);
  };
}
