import { Router } from 'express';
import { AppError } from '@/shared/errors/AppError';
import { asyncHandler } from '@/shared/middleware/asyncHandler';
import {
  authenticate,
  optionalAuthenticate,
} from '@/shared/middleware/authenticate';
import { validateBody } from '@/shared/middleware/validate';
import { Post } from './post.model';
import { createPostSchema, updatePostSchema } from './posts.validation';

/**
 * Not the shared CRUD router: posts are read by slug, ordered by date, and a
 * draft must not be readable by guessing its address.
 */
export const postsRouter = Router();

const findOrFail = async (id: string) => {
  const post = await Post.findByPk(id);
  if (!post) throw AppError.notFound('Post not found');
  return post;
};

postsRouter.get(
  '/',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    res.json(
      await Post.findAll({
        where: req.admin ? undefined : { status: 'published' },
        // Visitors get the list only; each body is fetched when opened.
        attributes: req.admin ? undefined : { exclude: ['body'] },
        order: [
          ['date', 'DESC'],
          ['id', 'DESC'],
        ],
      }),
    );
  }),
);

postsRouter.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const post = await Post.findOne({
      where: { slug: req.params.slug, status: 'published' },
    });
    if (!post) throw AppError.notFound('Post not found');
    res.json(post);
  }),
);

postsRouter.post(
  '/',
  authenticate,
  validateBody(createPostSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json(await Post.create(req.body));
  }),
);

postsRouter.patch(
  '/:id',
  authenticate,
  validateBody(updatePostSchema),
  asyncHandler(async (req, res) => {
    const post = await findOrFail(req.params.id);
    res.json(await post.update(req.body));
  }),
);

postsRouter.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const post = await findOrFail(req.params.id);
    await post.destroy();
    res.status(204).end();
  }),
);
