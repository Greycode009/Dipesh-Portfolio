import * as THREE from 'three';

interface SignStyle {
  paper: string;
  ink: string;
  /** Second, smaller line. */
  small?: string;
}

/** A hand-painted board: a picture of text on a flat panel. */
export function createSign(
  text: string,
  width: number,
  height: number,
  { paper, ink, small }: SignStyle,
): THREE.Mesh {
  const canvas = document.createElement('canvas');
  const scale = Math.min(110, 1024 / width);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d')!;

  context.fillStyle = paper;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = ink;
  context.lineWidth = canvas.height * 0.035;
  const inset = canvas.height * 0.07;
  context.strokeRect(inset, inset, canvas.width - inset * 2, canvas.height - inset * 2);

  context.fillStyle = ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const write = (line: string, size: number, y: number, weight: number) => {
    const font = (px: number) =>
      `${weight} ${px}px "Anek Latin", "Anek Devanagari", "Nirmala UI", sans-serif`;
    context.font = font(size);
    const room = canvas.width * 0.88;
    const wide = context.measureText(line).width;
    if (wide > room) context.font = font((size * room) / wide);
    context.fillText(line, canvas.width / 2, y);
  };
  write(text, canvas.height * (small ? 0.44 : 0.56), canvas.height * (small ? 0.4 : 0.54), 700);
  if (small) write(small, canvas.height * 0.2, canvas.height * 0.76, 500);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map }),
  );
}

/** Pins a picture to a board once it arrives. A missing one changes nothing. */
export function loadPicture(url: string, board: THREE.Mesh, aspect: number) {
  new THREE.TextureLoader().setCrossOrigin('anonymous').load(url, (map) => {
    const { width, height } = map.image as HTMLImageElement;
    const shape = width / height;
    // Fill the board, and crop a tall screenshot from the bottom.
    if (shape > aspect) {
      map.repeat.x = aspect / shape;
      map.offset.x = (1 - map.repeat.x) / 2;
    } else {
      map.repeat.y = shape / aspect;
      map.offset.y = 1 - map.repeat.y;
    }
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const material = board.material as THREE.MeshBasicMaterial;
    material.map?.dispose();
    material.map = map;
    material.needsUpdate = true;
  });
}
