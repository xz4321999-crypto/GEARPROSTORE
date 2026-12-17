import type { ServerResponse } from 'node:http';
import {
  type ApiRequestLike,
  handleAdminStatusWebhook,
  sendJson,
} from '../_lib/ordersCore.ts';

export default async function handler(req: ApiRequestLike, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST' && req.method !== 'PATCH') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }
  await handleAdminStatusWebhook(req, res);
}
