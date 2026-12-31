import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AppError } from '@/shared/errors/AppError';
import { asyncHandler } from '@/shared/middleware/asyncHandler';
import { authenticate } from '@/shared/middleware/authenticate';
import { validateBody } from '@/shared/middleware/validate';
import { ContactMessage } from './contactMessage.model';
import { createMessageSchema, updateMessageSchema } from './messages.validation';

const sendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'You have sent several messages already. Try again in an hour.' },
});

/** Anyone can write; everything else needs the admin. */
export const messagesRouter = Router();

const findOrFail = async (id: string) => {
  const message = await ContactMessage.findByPk(id);
  if (!message) throw AppError.notFound('Message not found');
  return message;
};

messagesRouter.post(
  '/',
  sendLimiter,
  validateBody(createMessageSchema),
  asyncHandler(async (req, res) => {
    const { fax_only: trap, ...message } = req.body;
    // A bot gets the same answer, so it has nothing to learn from.
    if (!trap) await ContactMessage.create(message);
    res.status(201).json({ ok: true });
  }),
);

messagesRouter.get(
  '/',
  authenticate,
  asyncHandler(async (_req, res) => {
    res.json(
      await ContactMessage.findAll({
        order: [
          ['createdAt', 'DESC'],
          ['id', 'DESC'],
        ],
      }),
    );
  }),
);

messagesRouter.patch(
  '/:id',
  authenticate,
  validateBody(updateMessageSchema),
  asyncHandler(async (req, res) => {
    const message = await findOrFail(req.params.id);
    res.json(await message.update({ read: req.body.read }));
  }),
);

messagesRouter.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const message = await findOrFail(req.params.id);
    await message.destroy();
    res.status(204).end();
  }),
);
