import type { ServerResponse } from 'node:http';
import {
  type ApiRequestLike,
  handleAdvanceOrder,
  sendJson,
} from '../../_lib/ordersCore.ts';

export default async function handler(req: ApiRequestLike, res: ServerResponse): Promise<void> {
  if (req.method !== 'PATCH') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }
  const queryId = Array.isArray(req.query?.orderId)
    ? req.query?.orderId[0]
    : req.query?.orderId;
  const urlMatch = req.url?.match(/\/api\/orders\/([^/?]+)\/advance/);
  const rawOrderId = queryId || (urlMatch ? decodeURIComponent(urlMatch[1]) : '');
  await handleAdvanceOrder(req, res, String(rawOrderId));
}
