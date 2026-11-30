import { Router } from 'express';

import { authenticate } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams } from '../middlewares/validate.middleware.js';
import {
  block,
  blockPlace,
  blockStatus,
  clearConversation,
  clearPlaceConversation,
  editMessage,
  editPlaceMessage,
  getConversations,
  getMessages,
  getPlaceMessages,
  markPlaceRead,
  markRead,
  placeBlockStatus,
  postMessage,
  postPlaceMessage,
  removeMessage,
  removePlaceMessage,
  unblock,
  unblockPlace,
} from '../controllers/chat.controller.js';
import {
  bookingIdParamSchema,
  chatMessageParamSchema,
  placeChatMessageParamSchema,
  placeIdParamSchema,
  sendMessageSchema,
} from '../validators/chat.validation.js';

const chatRouter = Router();

chatRouter.use(authenticate);

chatRouter.get('/conversations', getConversations);

// Chat dari halaman detail tempat, tanpa harus punya pesanan.
// Didaftarkan sebelum `/:bookingId` agar tidak tertukar.
chatRouter.get(
  '/place/:placeId/messages',
  validateParams(placeIdParamSchema),
  getPlaceMessages,
);
chatRouter.post(
  '/place/:placeId/read',
  validateParams(placeIdParamSchema),
  markPlaceRead,
);
chatRouter.get(
  '/place/:placeId/block-status',
  validateParams(placeIdParamSchema),
  placeBlockStatus,
);
chatRouter.post(
  '/place/:placeId/block',
  validateParams(placeIdParamSchema),
  blockPlace,
);
chatRouter.delete(
  '/place/:placeId/block',
  validateParams(placeIdParamSchema),
  unblockPlace,
);
chatRouter.patch(
  '/place/:placeId/messages/:messageId',
  validateParams(placeChatMessageParamSchema),
  validateBody(sendMessageSchema),
  editPlaceMessage,
);
chatRouter.delete(
  '/place/:placeId/messages',
  validateParams(placeIdParamSchema),
  clearPlaceConversation,
);
chatRouter.delete(
  '/place/:placeId/messages/:messageId',
  validateParams(placeChatMessageParamSchema),
  removePlaceMessage,
);
chatRouter.post(
  '/place/:placeId/messages',
  validateParams(placeIdParamSchema),
  validateBody(sendMessageSchema),
  postPlaceMessage,
);

chatRouter.get('/:bookingId/messages', validateParams(bookingIdParamSchema), getMessages);
chatRouter.post('/:bookingId/read', validateParams(bookingIdParamSchema), markRead);
chatRouter.get(
  '/:bookingId/block-status',
  validateParams(bookingIdParamSchema),
  blockStatus,
);
chatRouter.post('/:bookingId/block', validateParams(bookingIdParamSchema), block);
chatRouter.delete('/:bookingId/block', validateParams(bookingIdParamSchema), unblock);
chatRouter.patch(
  '/:bookingId/messages/:messageId',
  validateParams(chatMessageParamSchema),
  validateBody(sendMessageSchema),
  editMessage,
);
chatRouter.delete(
  '/:bookingId/messages',
  validateParams(bookingIdParamSchema),
  clearConversation,
);
chatRouter.delete(
  '/:bookingId/messages/:messageId',
  validateParams(chatMessageParamSchema),
  removeMessage,
);
chatRouter.post(
  '/:bookingId/messages',
  validateParams(bookingIdParamSchema),
  validateBody(sendMessageSchema),
  postMessage,
);

export default chatRouter;
