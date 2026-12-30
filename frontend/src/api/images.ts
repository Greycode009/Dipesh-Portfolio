import { request } from './client';

/** Twice the widest space a picture fills, for sharp screens. */
const MAX_WIDTH = 1600;
const MAX_HEIGHT = 2400;
const QUALITY = 0.84;

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const ACCEPTED_IMAGES = ACCEPTED.join(',');

/** A link to a picture elsewhere, or one uploaded here. */
export const isImageUrl = (value: string) =>
  /^(https?:\/\/|\/images\/)./.test(value.trim());

/**
 * Redraws the picture at the size the site needs. A phone photo drops from
 * megabytes to around 100 KB, and loses the location the phone wrote into it.
 */
async function shrink(file: File): Promise<Blob> {
  // Redrawing would keep only the first frame of an animation.
  if (file.type === 'image/gif') return file;

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('That picture could not be opened. Try a JPG or PNG.');
  });
  const scale = Math.min(
    1,
    MAX_WIDTH / bitmap.width,
    MAX_HEIGHT / bitmap.height,
  );
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(new Error('That picture could not be converted.')),
        type,
        QUALITY,
      ),
    );

  const webp = await encode('image/webp');
  // Safari cannot write WebP and hands back a PNG, which is huge for a photo.
  return webp.type === 'image/webp' || file.type === 'image/png'
    ? webp
    : encode('image/jpeg');
}

/** Stores a picture in the database and returns the path to use for it. */
export async function uploadImage(file: File): Promise<string> {
  if (!ACCEPTED.includes(file.type)) {
    throw new Error('Choose a JPG, PNG, WebP or GIF picture.');
  }
  const { url } = await request<{ url: string }>('/api/images', {
    method: 'POST',
    body: await shrink(file),
    auth: true,
  });
  return url;
}
