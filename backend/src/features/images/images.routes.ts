import { createHash } from 'node:crypto';
import express, { Router } from 'express';
import { AppError } from '@/shared/errors/AppError';
import { asyncHandler } from '@/shared/middleware/asyncHandler';
import { authenticate } from '@/shared/middleware/authenticate';
import { Image } from './image.model';

/** The admin shrinks pictures before sending, so this is rarely reached. */
const MAX_SIZE = '4mb';

/**
 * Goes by the bytes, not the label the browser sent. SVG is left out on
 * purpose: it can carry scripts.
 */
function detectType(data: Buffer) {
  const text = data.toString('latin1', 0, 12);
  if (text.startsWith('RIFF') && text.endsWith('WEBP'))
    return { contentType: 'image/webp', extension: 'webp' };
  if (text.startsWith('\xff\xd8\xff'))
    return { contentType: 'image/jpeg', extension: 'jpg' };
  if (text.startsWith('\x89PNG\r\n\x1a\n'))
    return { contentType: 'image/png', extension: 'png' };
  if (/^GIF8[79]a/.test(text))
    return { contentType: 'image/gif', extension: 'gif' };
  return null;
}

export const imagesRouter = Router();

imagesRouter.get(
  '/:name',
  asyncHandler(async (req, res) => {
    const image = await Image.findByPk(req.params.name);
    if (!image) throw AppError.notFound('Picture not found');

    res
      .set({
        'Content-Type': image.contentType,
        // The name is a hash of the contents, so it can never go stale.
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Cross-Origin-Resource-Policy': 'cross-origin',
      })
      .send(image.data);
  }),
);

imagesRouter.post(
  '/',
  // Before the body is read, so strangers cannot send megabytes.
  authenticate,
  express.raw({ type: 'image/*', limit: MAX_SIZE }),
  asyncHandler(async (req, res) => {
    const data: unknown = req.body;
    const type = Buffer.isBuffer(data) ? detectType(data) : null;
    if (!Buffer.isBuffer(data) || !type) {
      throw new AppError(400, 'Upload a JPG, PNG, WebP or GIF picture');
    }

    const hash = createHash('sha256').update(data).digest('hex').slice(0, 32);
    const name = `${hash}.${type.extension}`;
    await Image.findOrCreate({
      where: { name },
      defaults: { name, contentType: type.contentType, data },
    });
    // A path, not a full address, so it works on any domain the site is on.
    res.status(201).json({ url: `/images/${name}` });
  }),
);
