import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  type ApiRequestLike,
  handleAdminStatusWebhook,
  handleAdvanceOrder,
  handleCancelOrder,
  handleCreateOrder,
  handleGetAdminOrders,
  handleGetBridgeStatus,
  handleGetOrderReceipt,
  handleGetOrders,
  handleSyncOrderToAdmin,
} from './api/_lib/ordersCore.ts';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/bridge/status', (_req, res) => {
    handleGetBridgeStatus(res);
  });

  app.get('/api/orders', (req, res) => {
    void handleGetOrders(req as unknown as ApiRequestLike, res);
  });

  app.get('/api/admin/orders', (req, res) => {
    handleGetAdminOrders(req as unknown as ApiRequestLike, res);
  });

  app.post('/api/orders', (req, res) => {
    void handleCreateOrder(req as unknown as ApiRequestLike, res);
  });

  app.post('/api/orders/status-webhook', (req, res) => {
    void handleAdminStatusWebhook(req as unknown as ApiRequestLike, res);
  });

  app.patch('/api/orders/status-webhook', (req, res) => {
    void handleAdminStatusWebhook(req as unknown as ApiRequestLike, res);
  });

  app.get('/api/orders/:orderId/receipt', (req, res) => {
    void handleGetOrderReceipt(
      req as unknown as ApiRequestLike,
      res,
      String(req.params.orderId || '')
    );
  });

  app.post('/api/orders/:orderId/receipt', (req, res) => {
    void handleGetOrderReceipt(
      req as unknown as ApiRequestLike,
      res,
      String(req.params.orderId || '')
    );
  });

  app.post('/api/orders/:orderId/sync-admin', (req, res) => {
    void handleSyncOrderToAdmin(
      req as unknown as ApiRequestLike,
      res,
      String(req.params.orderId || '')
    );
  });

  app.patch('/api/orders/:orderId/advance', (req, res) => {
    void handleAdvanceOrder(
      req as unknown as ApiRequestLike,
      res,
      String(req.params.orderId || '')
    );
  });

  app.patch('/api/orders/:orderId/cancel', (req, res) => {
    void handleCancelOrder(
      req as unknown as ApiRequestLike,
      res,
      String(req.params.orderId || '')
    );
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GEAR PRO STORE server running on port ${PORT}`);
  });
}

startServer();
