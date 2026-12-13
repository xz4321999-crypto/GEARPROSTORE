import type { ServerResponse } from 'node:http';
import {
  type ApiRequestLike,
  handleGetBridgeStatus,
  sendJson,
} from '../_lib/ordersCore.ts';

export default function handler(req: ApiRequestLike, res: ServerResponse): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }
  handleGetBridgeStatus(res);
}
