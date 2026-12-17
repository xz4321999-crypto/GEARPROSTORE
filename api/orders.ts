import type { ServerResponse } from 'node:http';
import {
  type ApiRequestLike,
  handleCreateOrder,
  handleGetOrders,
  sendJson,
} from './_lib/ordersCore.ts';

export default async function handler(req: ApiRequestLike, res: ServerResponse): Promise<void> {
  if (req.method === 'GET') {
    await handleGetOrders(req, res);
    return;
  }
  if (req.method === 'POST') {
    await handleCreateOrder(req, res);
    return;
  }
  sendJson(res, 405, { error: 'Method Not Allowed' });
}
