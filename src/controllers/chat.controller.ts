import type { Request, Response } from 'express';

import { sendSuccess } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import { paramString } from '../utils/validators.js';
import {
  clearMessages,
  clearPlaceMessages,
  deleteMessage,
  deletePlaceMessage,
  blockContact,
  blockPlaceContact,
  getBlockStatus,
  getPlaceBlockStatus,
  listConversations,
  listMessages,
  listPlaceMessages,
  markConversationRead,
  markPlaceConversationRead,
  sendMessage,
  sendPlaceMessage,
  unblockContact,
  unblockPlaceContact,
  updateMessage,
  updatePlaceMessage,
} from '../services/chat.service.js';
import type { SendMessagePayload } from '../validators/chat.validation.js';

/** Query `?tenant_id=` dipakai pemilik tempat saat membalas penyewa tertentu. */
function tenantIdQuery(req: Request): string | undefined {
  const value = req.query.tenant_id;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

/** GET /api/chat/conversations */
export const getConversations = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const conversations = await listConversations(req.user!.id);
  sendSuccess(res, 200, 'Daftar percakapan', { conversations });
});

/** GET /api/chat/:bookingId/messages */
export const getMessages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const messages = await listMessages(paramString(req.params.bookingId), req.user!.id);
  sendSuccess(res, 200, 'Daftar pesan', { messages });
});

/** POST /api/chat/:bookingId/messages */
export const postMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const payload = req.body as SendMessagePayload;
  const message = await sendMessage(paramString(req.params.bookingId), req.user!.id, payload.body);
  sendSuccess(res, 201, 'Pesan terkirim', { message });
});

/** PATCH /api/chat/:bookingId/messages/:messageId */
export const editMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const payload = req.body as SendMessagePayload;
  const message = await updateMessage(
    paramString(req.params.bookingId),
    paramString(req.params.messageId),
    req.user!.id,
    payload.body,
  );
  sendSuccess(res, 200, 'Pesan berhasil diedit', { message });
});

/** DELETE /api/chat/:bookingId/messages/:messageId */
export const removeMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await deleteMessage(
    paramString(req.params.bookingId),
    paramString(req.params.messageId),
    req.user!.id,
  );
  sendSuccess(res, 200, 'Pesan berhasil dihapus');
});

/** DELETE /api/chat/:bookingId/messages */
export const clearConversation = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await clearMessages(paramString(req.params.bookingId), req.user!.id);
  sendSuccess(res, 200, 'Chat dibersihkan');
});

/** POST /api/chat/:bookingId/block */
export const block = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await blockContact(paramString(req.params.bookingId), req.user!.id);
  sendSuccess(res, 200, 'Kontak diblokir');
});

/** DELETE /api/chat/:bookingId/block */
export const unblock = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await unblockContact(paramString(req.params.bookingId), req.user!.id);
  sendSuccess(res, 200, 'Blokir dibuka');
});

/** GET /api/chat/:bookingId/block-status */
export const blockStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const status = await getBlockStatus(paramString(req.params.bookingId), req.user!.id);
  sendSuccess(res, 200, 'Status blokir', status);
});

export const markRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const total = await markConversationRead(paramString(req.params.bookingId), req.user!.id);
  sendSuccess(res, 200, 'Chat ditandai dibaca', { total });
});

// ---------------------------------------------------------------------------
// Chat per tempat (tanpa booking)
// ---------------------------------------------------------------------------

/** GET /api/chat/place/:placeId/messages */
export const getPlaceMessages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const messages = await listPlaceMessages(
    paramString(req.params.placeId),
    req.user!.id,
    tenantIdQuery(req),
  );
  sendSuccess(res, 200, 'Daftar pesan', { messages });
});

/** POST /api/chat/place/:placeId/messages */
export const postPlaceMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const payload = req.body as SendMessagePayload;
  const message = await sendPlaceMessage(
    paramString(req.params.placeId),
    req.user!.id,
    payload.body,
    tenantIdQuery(req),
  );
  sendSuccess(res, 201, 'Pesan terkirim', { message });
});

/** PATCH /api/chat/place/:placeId/messages/:messageId */
export const editPlaceMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const payload = req.body as SendMessagePayload;
  const message = await updatePlaceMessage(
    paramString(req.params.placeId),
    paramString(req.params.messageId),
    req.user!.id,
    payload.body,
    tenantIdQuery(req),
  );
  sendSuccess(res, 200, 'Pesan berhasil diedit', { message });
});

/** DELETE /api/chat/place/:placeId/messages/:messageId */
export const removePlaceMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await deletePlaceMessage(
    paramString(req.params.placeId),
    paramString(req.params.messageId),
    req.user!.id,
    tenantIdQuery(req),
  );
  sendSuccess(res, 200, 'Pesan berhasil dihapus');
});

/** DELETE /api/chat/place/:placeId/messages */
export const clearPlaceConversation = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await clearPlaceMessages(
    paramString(req.params.placeId),
    req.user!.id,
    tenantIdQuery(req),
  );
  sendSuccess(res, 200, 'Chat dibersihkan');
});

/** POST /api/chat/place/:placeId/block */
export const blockPlace = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await blockPlaceContact(paramString(req.params.placeId), req.user!.id, tenantIdQuery(req));
  sendSuccess(res, 200, 'Kontak diblokir');
});

/** DELETE /api/chat/place/:placeId/block */
export const unblockPlace = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await unblockPlaceContact(paramString(req.params.placeId), req.user!.id, tenantIdQuery(req));
  sendSuccess(res, 200, 'Blokir dibuka');
});

/** GET /api/chat/place/:placeId/block-status */
export const placeBlockStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const status = await getPlaceBlockStatus(
    paramString(req.params.placeId),
    req.user!.id,
    tenantIdQuery(req),
  );
  sendSuccess(res, 200, 'Status blokir', status);
});

/** POST /api/chat/place/:placeId/read */
export const markPlaceRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const total = await markPlaceConversationRead(
    paramString(req.params.placeId),
    req.user!.id,
    tenantIdQuery(req),
  );
  sendSuccess(res, 200, 'Chat ditandai dibaca', { total });
});
