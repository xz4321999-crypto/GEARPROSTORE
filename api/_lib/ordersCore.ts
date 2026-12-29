import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

export interface OrderItemRecord {
  product: {
    id: string;
    name: string;
    brand: string;
    category: string;
    categoryLabelTh: string;
    categoryLabelEn: string;
    price: number;
    connectivity: string;
    specs: string[];
    descriptionTh: string;
    warranty: string;
    boxContents: string;
    image: string;
    isWirelessHeadset?: boolean;
    isBestseller?: boolean;
  };
  quantity: number;
}

export interface OrderTimelineEntry {
  label: string;
  time: string;
  detail: string;
}

export type ShippingStage = 'preparing' | 'shipped' | 'delivered' | 'cancelled';

export interface StoredOrderRecord {
  orderId: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: 'shipping' | 'pickup';
  address: string;
  customerNote?: string;
  paymentMethod: 'promptpay' | 'bank-transfer';
  items: OrderItemRecord[];
  subtotal: number;
  bundleDiscount: number;
  shippingFee: number;
  total: number;
  freeGiftName: string | null;
  status: 'confirmed' | 'cancelled';
  paymentStatus: 'paid' | 'cancelled';
  paidAt: string;
  paymentSlipDataUrl?: string;
  paymentSlipFileName?: string;
  shippingStage: ShippingStage;
  trackingNumber: string;
  statusHistory: OrderTimelineEntry[];
  cancelledAt?: string;
  cancelledAtMs?: number;
  cancelledBy?: 'customer' | 'admin';
  cancelReason?: string;
  ownerIp: string;
  ownerDeviceId: string;
}

export interface ApiRequestLike extends IncomingMessage {
  body?: unknown;
  ip?: string;
  query?: Record<string, string | string[] | undefined>;
  params?: Record<string, string | undefined>;
}

const DEVICE_COOKIE_NAME = 'gp_device';
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'gearpro-store-data')
  : path.resolve(process.cwd(), '.data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const RECEIPTS_DIR = path.resolve(DATA_DIR, 'receipts');
const SECRET_FILE = path.join(DATA_DIR, '.device-secret');
const DEFAULT_ADMIN_ORDER_API_URL = 'https://admingpt-swart.vercel.app/api/orders';
const CANCELLED_ORDER_RETENTION_MS = 10_000;

export const IS_EPHEMERAL_STORAGE = IS_VERCEL;

function pruneExpiredCancelledOrders(
  orders: StoredOrderRecord[],
  nowMs = Date.now()
): { orders: StoredOrderRecord[]; changed: boolean } {
  const kept = orders.filter((order) => {
    const isCancelled = order.status === 'cancelled' || order.shippingStage === 'cancelled';
    if (!isCancelled) return true;
    if (order.cancelledBy === 'admin') return true;
    if (typeof order.cancelledAtMs !== 'number') return false;
    return nowMs - order.cancelledAtMs < CANCELLED_ORDER_RETENTION_MS;
  });
  return { orders: kept, changed: kept.length !== orders.length };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function saveReceiptPdfToDisk(
  orderId: string,
  pdfAttachment: ReceiptPdfAttachment
): string | null {
  if (!/^GP-\d{6}$/.test(orderId)) return null;
  try {
    ensureDataDir();
    if (!fs.existsSync(RECEIPTS_DIR)) {
      fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
    }
    const baseName = path.basename(pdfAttachment.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const safeFileName = baseName.endsWith('.pdf') ? baseName : `GEARPRO-Receipt-RCP-${orderId}.pdf`;
    const resolvedPath = path.resolve(RECEIPTS_DIR, safeFileName);
    if (!resolvedPath.startsWith(RECEIPTS_DIR + path.sep)) {
      return null;
    }
    const pdfBuffer = Buffer.from(pdfAttachment.base64, 'base64');
    if (pdfBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return null;
    }
    const tempPath = `${resolvedPath}.tmp`;
    fs.writeFileSync(tempPath, pdfBuffer);
    fs.renameSync(tempPath, resolvedPath);
    return safeFileName;
  } catch {
    return null;
  }
}

function loadOrCreateSigningSecret(): string {
  if (process.env.DEVICE_COOKIE_SECRET && process.env.DEVICE_COOKIE_SECRET.trim().length >= 16) {
    return process.env.DEVICE_COOKIE_SECRET.trim();
  }
  if (IS_VERCEL) {
    const seed =
      process.env.ADMIN_CONNECTION_KEY?.trim() ||
      process.env.ADMIN_WEBHOOK_SECRET?.trim() ||
      process.env.VERCEL_PROJECT_ID?.trim();
    if (seed) {
      return crypto
        .createHmac('sha256', seed)
        .update('gearpro-device-cookie-signing-v1')
        .digest('hex');
    }
  }
  try {
    ensureDataDir();
    if (fs.existsSync(SECRET_FILE)) {
      const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (existing.length >= 32) {
        return existing;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const COOKIE_SIGNING_SECRET = loadOrCreateSigningSecret();

export function readOrdersFromDisk(): StoredOrderRecord[] {
  try {
    ensureDataDir();
    if (!fs.existsSync(ORDERS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeOrdersToDisk(orders: StoredOrderRecord[]): void {
  ensureDataDir();
  const tempFile = `${ORDERS_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(orders, null, 2), 'utf8');
  fs.renameSync(tempFile, ORDERS_FILE);
}

function getHeaderString(req: IncomingMessage, name: string): string | undefined {
  const val = req.headers[name.toLowerCase()];
  if (typeof val === 'string') return val;
  if (Array.isArray(val) && val.length > 0) return val[0];
  return undefined;
}

function normalizeIp(rawIp: string | undefined): string {
  if (!rawIp) return 'unknown';
  const trimmed = rawIp.trim();
  if (trimmed.startsWith('::ffff:')) {
    return trimmed.slice(7);
  }
  if (trimmed === '::1') {
    return '127.0.0.1';
  }
  return trimmed;
}

export function extractClientIp(req: ApiRequestLike): string {
  const xff = getHeaderString(req, 'x-forwarded-for');
  if (xff && xff.trim().length > 0) {
    return normalizeIp(xff.split(',')[0]);
  }
  const realIp = getHeaderString(req, 'x-real-ip');
  if (realIp && realIp.trim().length > 0) {
    return normalizeIp(realIp);
  }
  return normalizeIp(req.ip || req.socket?.remoteAddress);
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function signDeviceId(deviceId: string): string {
  const sig = crypto
    .createHmac('sha256', COOKIE_SIGNING_SECRET)
    .update(deviceId)
    .digest('base64url');
  return `${deviceId}.${sig}`;
}

function verifySignedDeviceId(token: string | undefined): string | null {
  if (!token) return null;
  const dotIdx = token.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const deviceId = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!/^[a-f0-9-]{16,64}$/i.test(deviceId)) return null;

  const expectedSig = crypto
    .createHmac('sha256', COOKIE_SIGNING_SECRET)
    .update(deviceId)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  return deviceId;
}

function appendSetCookieHeader(res: ServerResponse, cookieValue: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', cookieValue);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieValue]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieValue]);
  }
}

export function getOrIssueDeviceId(
  req: ApiRequestLike,
  res: ServerResponse
): { deviceId: string; signedToken: string } {
  const cookies = parseCookies(getHeaderString(req, 'cookie'));
  const rawCookieToken = cookies[DEVICE_COOKIE_NAME];
  const verifiedCookie = verifySignedDeviceId(rawCookieToken);
  if (verifiedCookie && rawCookieToken) {
    return { deviceId: verifiedCookie, signedToken: rawCookieToken };
  }

  const authHeader = getHeaderString(req, 'authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const rawBearerToken = authHeader.slice(7).trim();
    const verifiedBearer = verifySignedDeviceId(rawBearerToken);
    if (verifiedBearer) {
      const maxAgeSeconds = 60 * 60 * 24 * 365;
      appendSetCookieHeader(
        res,
        `${DEVICE_COOKIE_NAME}=${encodeURIComponent(rawBearerToken)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`
      );
      return { deviceId: verifiedBearer, signedToken: rawBearerToken };
    }
  }

  const newDeviceId = crypto.randomUUID();
  const signedToken = signDeviceId(newDeviceId);
  const maxAgeSeconds = 60 * 60 * 24 * 365;
  appendSetCookieHeader(
    res,
    `${DEVICE_COOKIE_NAME}=${encodeURIComponent(signedToken)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
  return { deviceId: newDeviceId, signedToken };
}

export function isAllowedMutationOrigin(req: ApiRequestLike): boolean {
  const requestedWith = getHeaderString(req, 'x-requested-with');
  if (requestedWith === 'XMLHttpRequest') {
    return true;
  }

  const origin = getHeaderString(req, 'origin');
  const host = getHeaderString(req, 'x-forwarded-host') || getHeaderString(req, 'host');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(req: ApiRequestLike): Promise<Record<string, unknown> | null> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try {
        const parsed = JSON.parse(req.body);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    }
    return req.body && typeof req.body === 'object'
      ? (req.body as Record<string, unknown>)
      : null;
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  const maxBytes = 4 * 1024 * 1024;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      return null;
    }
    chunks.push(buf);
  }
  if (chunks.length === 0) return null;
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function toPublicOrder(record: StoredOrderRecord) {
  const { ownerIp: _ownerIp, ownerDeviceId: _ownerDeviceId, ...publicOrder } = record;
  return publicOrder;
}

function formatThbServer(amount: number): string {
  return Math.round(amount).toLocaleString('en-US');
}

export function maskIpForDisplay(ip: string): string {
  if (!ip || ip === 'unknown') return 'ไม่ระบุ';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.xxx.${parts[3]}`;
    }
  }
  return ip;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  if (/^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) {
    return true;
  }
  return false;
}

const ALLOWED_ADMIN_HOST = 'admingpt-swart.vercel.app';

function resolveSafeAdminOrderEndpoint(): URL {
  const raw = process.env.ADMIN_ORDER_API_URL?.trim() || DEFAULT_ADMIN_ORDER_API_URL;
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol === 'https:' &&
      !isPrivateOrLocalHostname(parsed.hostname) &&
      parsed.hostname.toLowerCase() === ALLOWED_ADMIN_HOST
    ) {
      if (!parsed.pathname || parsed.pathname === '/') {
        parsed.pathname = '/api/orders';
      }
      return parsed;
    }
  } catch {
    // fallback to canonical target URL
  }
  return new URL(DEFAULT_ADMIN_ORDER_API_URL);
}

function readEnvSecret(...names: string[]): string | undefined {
  for (const name of names) {
    const raw = process.env[name]?.trim();
    if (raw && raw.length > 0) {
      return raw;
    }
  }
  return undefined;
}

function getAdminBridgeSecrets(): {
  connectionKey?: string;
  webhookSecret?: string;
  configured: boolean;
} {
  const connectionKey = readEnvSecret(
    'ADMIN_CONNECTION_KEY',
    'X_CONNECTION_KEY',
    'CONNECTION_KEY'
  );
  const webhookSecret = readEnvSecret(
    'WEBHOOK_SECRET',
    'ADMIN_WEBHOOK_SECRET',
    'X_WEBHOOK_SECRET'
  );
  return {
    connectionKey,
    webhookSecret,
    configured: Boolean(connectionKey || webhookSecret),
  };
}

function buildAdminBridgeHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const { connectionKey, webhookSecret } = getAdminBridgeSecrets();
  if (connectionKey) {
    headers['x-connection-key'] = connectionKey;
  }
  if (webhookSecret) {
    headers['x-webhook-secret'] = webhookSecret;
  }
  return headers;
}

function getSourceHostLabel(): string {
  const appUrl = process.env.APP_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (appUrl) {
    try {
      const normalized = appUrl.startsWith('http') ? appUrl : `https://${appUrl}`;
      return new URL(normalized).host;
    } catch {
      // ignore invalid URL
    }
  }
  return 'gg-six-sepia.vercel.app';
}

function getExpectedDispatchText(record: StoredOrderRecord): string {
  if (record.shippingStage === 'cancelled' || record.status === 'cancelled') {
    return 'ยกเลิกคำสั่งซื้อแล้ว (ไม่มีการจัดส่ง)';
  }
  if (record.deliveryMethod === 'pickup') {
    if (record.shippingStage === 'delivered') {
      return 'ลูกค้ารับสินค้าที่วิทยาลัยอาชีวศึกษาเอเซียเรียบร้อยแล้ว';
    }
    if (record.shippingStage === 'shipped') {
      return 'สินค้าพร้อมให้รับหน้าร้านแล้ว ที่อาคารบริการนักศึกษา วิทยาลัยอาชีวศึกษาเอเซีย';
    }
    return 'รอจัดเตรียมรับที่หน้าร้าน (แจ้งโอนก่อน 15:00 น. รับได้ภายในวันเดียวกัน)';
  }
  if (record.shippingStage === 'delivered') {
    return 'จัดส่งพัสดุถึงปลายทางสำเร็จแล้ว';
  }
  if (record.shippingStage === 'shipped') {
    return 'ส่งมอบให้ขนส่ง Flash / Kerry แล้ว (รอจัดส่งถึงปลายทาง 1–2 วันทำการ)';
  }
  return 'รอตัดรอบจัดส่งทุกวัน 15:00 น. (แจ้งโอนก่อน 15:00 น. ส่งภายในวันเดียว / หลัง 15:00 น. ส่งวันถัดไป)';
}

export function mapOrderForAdminConsole(record: StoredOrderRecord, nowDate = new Date()) {
  const orderDateTh = `${nowDate.toLocaleDateString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })} · ${nowDate.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
  const orderDateIso = nowDate.toISOString();
  const receiptDate = nowDate.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const expectedDispatchText = getExpectedDispatchText(record);
  const noteParts = [
    `รหัสติดตามพัสดุ: ${record.trackingNumber}`,
    `กำหนดจัดส่ง: ${expectedDispatchText}`,
    `แจ้งโอนเมื่อ: ${record.paidAt}`,
  ];
  if (record.customerNote) {
    noteParts.push(`หมายเหตุลูกค้า: ${record.customerNote}`);
  }
  if (record.freeGiftName) {
    noteParts.push(`ของแถม: ${record.freeGiftName}`);
  }
  if (record.cancelReason) {
    noteParts.push(`เหตุผลยกเลิก: ${record.cancelReason}`);
  }

  const orderStatusText =
    record.status === 'cancelled' || record.shippingStage === 'cancelled'
      ? 'ยกเลิกคำสั่งซื้อแล้ว'
      : record.shippingStage === 'delivered'
        ? record.deliveryMethod === 'pickup'
          ? 'รับสินค้าเรียบร้อยแล้ว'
          : 'จัดส่งสำเร็จแล้ว'
        : record.shippingStage === 'shipped'
          ? record.deliveryMethod === 'pickup'
            ? 'สินค้าพร้อมรับหน้าร้าน'
            : 'ส่งมอบขนส่งแล้ว'
          : 'รอจัดส่งสินค้า';

  const paymentMethodLabel =
    record.paymentMethod === 'promptpay'
      ? 'PromptPay QR'
      : 'โอนผ่านธนาคารกสิกรไทย';

  const mappedItems = record.items.map((item) => ({
    productId: item.product.id,
    productName: item.product.name,
    variant:
      item.product.connectivity ||
      item.product.categoryLabelTh ||
      item.product.brand ||
      'มาตรฐาน',
    price: item.product.price,
    quantity: item.quantity,
    subtotal: item.product.price * item.quantity,
    imageUrl: item.product.image,
    sku: item.product.id,
    name: item.product.name,
    category: item.product.categoryLabelTh || item.product.category,
    unitPriceTHB: item.product.price,
  }));

  return {
    orderId: record.orderId,
    id: record.orderId,
    order_code: record.orderId,
    receiptNumber: `RCP-${record.orderId}`,
    orderDate: orderDateIso,
    orderTimestamp: nowDate.getTime(),
    orderDateTh,
    receiptDate,
    sourceStore: 'https://gg-six-sepia.vercel.app/',
    source: 'gg-six-sepia.vercel.app',
    sourceHost: getSourceHostLabel(),
    customer: {
      fullName: record.customerName,
      phone: record.customerPhone,
      address: record.address,
      note: record.customerNote || '',
    },
    customerName: record.customerName,
    customerPhone: record.customerPhone,
    customerContact: record.customerPhone,
    deliveryMethod: record.deliveryMethod,
    shippingAddress: record.address,
    shippingMethod:
      record.deliveryMethod === 'pickup'
        ? 'รับสินค้าที่หน้าร้าน (วิทยาลัยอาชีวศึกษาเอเซีย · ตัดรอบ 15:00 น.)'
        : 'จัดส่งพัสดุ (Flash / Kerry · ตัดรอบ 15:00 น.)',
    expectedDispatchText,
    orderStatusText,
    items: mappedItems,
    summary: {
      subtotal: record.subtotal,
      shippingFee: record.shippingFee,
      discount: record.bundleDiscount,
      totalAmount: record.total,
    },
    payment: {
      method: paymentMethodLabel,
      slipUrl: record.paymentSlipDataUrl || null,
      status: record.paymentStatus,
      paidAt: record.paidAt,
    },
    paymentMethod: paymentMethodLabel,
    paymentStatus: record.paymentStatus,
    ...(record.paymentSlipFileName ? { paymentSlipFileName: record.paymentSlipFileName } : {}),
    ...(record.paymentSlipDataUrl
      ? {
          paymentSlipDataUrl: record.paymentSlipDataUrl,
          slipUrl: record.paymentSlipDataUrl,
        }
      : {}),
    subtotalTHB: record.subtotal,
    discountTHB: record.bundleDiscount,
    discountLabel: record.bundleDiscount > 0 ? 'ส่วนลด Bundle 15%' : undefined,
    shippingFeeTHB: record.shippingFee,
    totalTHB: record.total,
    totalAmount: record.total,
    freeGiftName: record.freeGiftName,
    notes: noteParts.join(' · '),
    trackingCode: record.trackingNumber,
    trackingNumber: record.trackingNumber,
    shippingStage: record.shippingStage,
    statusHistory: record.statusHistory,
  };
}

export interface ReceiptPdfAttachment {
  fileName: string;
  mimeType: 'application/pdf';
  base64: string;
}

export interface AdminSyncResult {
  attempted: boolean;
  synced: boolean;
  statusCode?: number;
  error?: string;
  syncedAt?: string;
  pdfAttached?: boolean;
  pdfFileName?: string;
}

function extractValidatedPdfAttachment(
  body: Record<string, unknown> | null,
  orderId: string
): ReceiptPdfAttachment | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const rawPdf =
    typeof body.receiptPdfBase64 === 'string'
      ? body.receiptPdfBase64.trim()
      : '';
  if (!rawPdf) return undefined;

  const cleanedBase64 = rawPdf.replace(/^data:application\/pdf;base64,/i, '').trim();
  if (!cleanedBase64.startsWith('JVBERi0') || cleanedBase64.length > 3_500_000) {
    return undefined;
  }

  const rawName =
    typeof body.receiptPdfFileName === 'string' && body.receiptPdfFileName.trim()
      ? body.receiptPdfFileName.trim().slice(0, 120)
      : `GEARPRO-Receipt-RCP-${orderId}.pdf`;
  const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');

  return {
    fileName: safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`,
    mimeType: 'application/pdf',
    base64: cleanedBase64,
  };
}

async function forwardOrderToAdminSite(
  record: StoredOrderRecord,
  pdfAttachment?: ReceiptPdfAttachment
): Promise<AdminSyncResult> {
  const endpoint = resolveSafeAdminOrderEndpoint();

  const { configured } = getAdminBridgeSecrets();
  if (!configured) {
    return {
      attempted: false,
      synced: false,
      statusCode: 503,
      error:
        'ระบบยังไม่ได้ตั้งค่า WEBHOOK_SECRET หรือ ADMIN_CONNECTION_KEY บนเซิร์ฟเวอร์ จึงยังไม่สามารถส่งคำสั่งซื้อไปยังระบบหลังบ้านได้',
    };
  }

  try {
    const basePayload = mapOrderForAdminConsole(record);
    const pdfDataUrl = pdfAttachment
      ? `data:application/pdf;base64,${pdfAttachment.base64}`
      : undefined;
    const fullPayload = pdfAttachment
      ? {
          ...basePayload,
          hasPdf: true,
          pdfFileName: pdfAttachment.fileName,
          pdfDataUrl,
          receiptPdfFileName: pdfAttachment.fileName,
          receiptPdfMimeType: pdfAttachment.mimeType,
          receiptPdfDataUrl: pdfDataUrl,
        }
      : basePayload;

    let response = await fetch(endpoint.toString(), {
      method: 'POST',
      headers: buildAdminBridgeHeaders(),
      body: JSON.stringify(fullPayload),
      signal: AbortSignal.timeout(8000),
    });

    let pdfAccepted = Boolean(pdfAttachment && response.ok);

    // If admin endpoint rejects attachment payload (400/413/422/500), retry with clean structured order data so the order never drops
    if (
      (pdfAttachment || basePayload.paymentSlipDataUrl) &&
      (response.status === 413 ||
        response.status === 400 ||
        response.status === 422 ||
        response.status >= 500)
    ) {
      const { paymentSlipDataUrl: _slip, slipUrl: _slipUrl, ...restPayload } = basePayload;
      const compactPayload = {
        ...restPayload,
        payment: {
          ...restPayload.payment,
          slipUrl: null,
        },
      };
      response = await fetch(endpoint.toString(), {
        method: 'POST',
        headers: buildAdminBridgeHeaders(),
        body: JSON.stringify(compactPayload),
        signal: AbortSignal.timeout(5000),
      });
      pdfAccepted = false;
    }

    let error: string | undefined;
    if (!response.ok) {
      try {
        const body = (await response.json()) as { error?: string };
        if (typeof body?.error === 'string') {
          error = body.error.slice(0, 180);
        }
      } catch {
        error = `เว็บแอดมินตอบกลับ HTTP ${response.status}`;
      }
    }
    return {
      attempted: true,
      synced: response.ok,
      statusCode: response.status,
      ...(response.ok ? { syncedAt: new Date().toLocaleString('th-TH') } : {}),
      ...(pdfAccepted && pdfAttachment
        ? { pdfAttached: true, pdfFileName: pdfAttachment.fileName }
        : {}),
      ...(error ? { error } : {}),
    };
  } catch {
    return {
      attempted: true,
      synced: false,
      error: 'ไม่สามารถเชื่อมต่อกับเว็บแอดมินได้ในขณะนี้',
    };
  }
}

async function forwardStageUpdateToAdminSite(record: StoredOrderRecord): Promise<void> {
  const { configured } = getAdminBridgeSecrets();
  if (!configured) return;
  const endpoint = resolveSafeAdminOrderEndpoint();
  try {
    const base = endpoint.toString().replace(/\/+$/, '');
    await fetch(`${base}/${encodeURIComponent(record.orderId)}/status`, {
      method: 'PATCH',
      headers: buildAdminBridgeHeaders(),
      body: JSON.stringify({
        paymentStatus: record.paymentStatus,
        shippingStage: record.shippingStage,
        expectedDispatchText: getExpectedDispatchText(record),
      }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Non-blocking sync
  }
}

async function forwardCancellationToAdminSite(
  orderId: string,
  reason?: string
): Promise<void> {
  const { configured } = getAdminBridgeSecrets();
  if (!configured) return;
  const endpoint = resolveSafeAdminOrderEndpoint();
  const base = endpoint.toString().replace(/\/+$/, '');
  const encodedId = encodeURIComponent(orderId);
  const headers = buildAdminBridgeHeaders();

  let deleted = false;
  try {
    const res = await fetch(`${base}/${encodedId}`, {
      method: 'DELETE',
      headers,
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      deleted = true;
    }
  } catch {
    // Try fallback query DELETE below
  }

  if (!deleted) {
    try {
      const res = await fetch(`${base}?order_code=${encodedId}`, {
        method: 'DELETE',
        headers,
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        deleted = true;
      }
    } catch {
      // Fallback to status PATCH below
    }
  }

  if (!deleted) {
    try {
      await fetch(`${base}/${encodedId}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          action: 'delete',
          deleted: true,
          paymentStatus: 'cancelled',
          fulfillmentStatus: 'cancelled',
          shippingStage: 'cancelled',
          orderStatus: 'ยกเลิก',
          orderStatusText: 'ยกเลิกคำสั่งซื้อโดยลูกค้า',
          ...(reason ? { cancelReason: reason } : {}),
        }),
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      // Non-blocking sync
    }
  }
}

function timingSafeSecretEquals(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function mapExternalStatusToShippingStage(
  candidate: Record<string, unknown>
): ShippingStage | null {
  const rawTokens = [
    candidate.shippingStage,
    candidate.fulfillmentStatus,
    candidate.orderStatus,
    candidate.status,
    candidate.orderStatusText,
    candidate.paymentStatus,
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim().toLowerCase());

  if (rawTokens.length === 0) return null;
  const joined = rawTokens.join(' ');

  if (
    joined.includes('cancelled') ||
    joined.includes('canceled') ||
    joined.includes('ยกเลิก')
  ) {
    return 'cancelled';
  }
  if (
    joined.includes('delivered') ||
    joined.includes('completed') ||
    joined.includes('จัดส่งสำเร็จ') ||
    joined.includes('ส่งสำเร็จ') ||
    joined.includes('รับสินค้าเรียบร้อย') ||
    joined.includes('ลูกค้ารับสินค้าครบถ้วน')
  ) {
    return 'delivered';
  }
  if (
    joined.includes('shipped') ||
    joined.includes('shipping') ||
    joined.includes('in_transit') ||
    joined.includes('กำลังจัดส่ง') ||
    joined.includes('อยู่ระหว่างจัดส่ง') ||
    joined.includes('ส่งมอบขนส่ง') ||
    joined.includes('พร้อมรับ')
  ) {
    return 'shipped';
  }
  if (
    joined.includes('preparing') ||
    joined.includes('pending') ||
    joined.includes('processing') ||
    joined.includes('รอดำเนินการ') ||
    joined.includes('รอจัดส่ง') ||
    joined.includes('กำลังตรวจสอบและแพ็ก')
  ) {
    return 'preparing';
  }
  return null;
}

function applyAdminStatusToRecord(
  record: StoredOrderRecord,
  adminData: Record<string, unknown>,
  nowDate = new Date()
): boolean {
  let changed = false;

  const incomingTracking =
    typeof adminData.trackingCode === 'string' && adminData.trackingCode.trim()
      ? adminData.trackingCode.trim().slice(0, 60)
      : typeof adminData.trackingNumber === 'string' && adminData.trackingNumber.trim()
        ? adminData.trackingNumber.trim().slice(0, 60)
        : null;
  if (incomingTracking && incomingTracking !== record.trackingNumber) {
    record.trackingNumber = incomingTracking;
    changed = true;
  }

  const mappedStage = mapExternalStatusToShippingStage(adminData);
  if (!mappedStage || mappedStage === record.shippingStage) {
    return changed;
  }

  const nowStr = nowDate.toLocaleString('th-TH');
  record.shippingStage = mappedStage;
  changed = true;

  if (mappedStage === 'cancelled') {
    const reason =
      typeof adminData.cancelReason === 'string' && adminData.cancelReason.trim()
        ? adminData.cancelReason.trim().slice(0, 240)
        : 'ยกเลิกคำสั่งซื้อโดยแอดมิน';
    record.status = 'cancelled';
    record.paymentStatus = 'cancelled';
    record.cancelledAt = record.cancelledAt || nowStr;
    record.cancelledBy = 'admin';
    record.cancelReason = reason;
    record.statusHistory.push({
      label: 'ยกเลิกคำสั่งซื้อ',
      time: nowStr,
      detail: `คำสั่งซื้อถูกยกเลิกโดยแอดมิน (${reason})`,
    });
  } else {
    record.status = 'confirmed';
    record.paymentStatus = 'paid';
    if (mappedStage === 'shipped') {
      record.statusHistory.push({
        label:
          record.deliveryMethod === 'pickup'
            ? 'พร้อมรับที่โรงเรียน'
            : 'กำลังจัดส่งพัสดุ',
        time: nowStr,
        detail:
          record.deliveryMethod === 'pickup'
            ? 'สินค้าพร้อมรับหน้าร้านที่วิทยาลัยอาชีวศึกษาเอเซีย'
            : `แอดมินอัปเดตสถานะกำลังจัดส่ง · เลขติดตามพัสดุ ${record.trackingNumber}`,
      });
    } else if (mappedStage === 'delivered') {
      record.statusHistory.push({
        label: 'จัดส่งสำเร็จ',
        time: nowStr,
        detail: 'ลูกค้ารับสินค้าครบถ้วน',
      });
    } else if (mappedStage === 'preparing') {
      record.statusHistory.push({
        label: 'ตรวจสอบ QC & แพ็กพัสดุ',
        time: nowStr,
        detail: 'จ่ายเงินแล้ว - กำลังตรวจสอบและแพ็กพัสดุ',
      });
    }
  }

  return changed;
}

export async function handleGetOrders(
  req: ApiRequestLike,
  res: ServerResponse
): Promise<void> {
  const { deviceId, signedToken } = getOrIssueDeviceId(req, res);
  const clientIp = extractClientIp(req);
  const rawOrders = readOrdersFromDisk();
  const { orders: activeOrders, changed: prunedChanged } = pruneExpiredCancelledOrders(rawOrders);
  let dirty = prunedChanged;

  const matchingIndexes = activeOrders
    .map((order, idx) => (order.ownerDeviceId === deviceId ? idx : -1))
    .filter((idx) => idx >= 0);

  if (matchingIndexes.length > 0 && getAdminBridgeSecrets().configured) {
    try {
      const endpoint = resolveSafeAdminOrderEndpoint();
      const adminRes = await fetch(endpoint.toString(), {
        method: 'GET',
        headers: buildAdminBridgeHeaders(),
        signal: AbortSignal.timeout(3500),
      });
      if (adminRes.ok) {
        const listJson = (await adminRes.json()) as { orders?: unknown[] } | unknown[];
        const adminList = Array.isArray(listJson)
          ? listJson
          : Array.isArray((listJson as { orders?: unknown[] })?.orders)
            ? (listJson as { orders: unknown[] }).orders
            : [];

        const adminById = new Map<string, Record<string, unknown>>();
        for (const entry of adminList) {
          if (!entry || typeof entry !== 'object') continue;
          const rec = entry as Record<string, unknown>;
          for (const key of [rec.id, rec.orderId, rec.order_code]) {
            if (typeof key === 'string' && key.trim()) {
              adminById.set(key.trim(), rec);
            }
          }
        }

        for (const idx of matchingIndexes) {
          const localOrder = activeOrders[idx];
          if (localOrder.cancelledBy === 'customer') continue;
          const remote = adminById.get(localOrder.orderId);
          if (remote && applyAdminStatusToRecord(localOrder, remote)) {
            activeOrders[idx] = localOrder;
            dirty = true;
          }
        }
      }
    } catch {
      // Non-blocking fallback: serve local verified state if admin API is temporarily unreachable
    }
  }

  if (dirty) {
    writeOrdersToDisk(activeOrders);
  }

  const scopedOrders = activeOrders
    .filter((order) => order.ownerDeviceId === deviceId)
    .map(toPublicOrder);

  sendJson(res, 200, {
    orders: scopedOrders,
    deviceToken: signedToken,
    clientIpMasked: maskIpForDisplay(clientIp),
    ephemeral: IS_EPHEMERAL_STORAGE,
  });
}

export async function handleCreateOrder(req: ApiRequestLike, res: ServerResponse): Promise<void> {
  if (!isAllowedMutationOrigin(req)) {
    sendJson(res, 403, { error: 'ไม่อนุญาตให้ส่งคำขอข้ามโดเมนโดยไม่ได้รับอนุญาต' });
    return;
  }

  const { deviceId, signedToken } = getOrIssueDeviceId(req, res);
  const clientIp = extractClientIp(req);

  const body = await readJsonBody(req);
  if (!body) {
    sendJson(res, 400, { error: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง' });
    return;
  }

  const customerName =
    typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 120) : '';
  const customerPhone =
    typeof body.customerPhone === 'string' ? body.customerPhone.trim().slice(0, 40) : '';
  const deliveryMethod =
    body.deliveryMethod === 'shipping' || body.deliveryMethod === 'pickup'
      ? body.deliveryMethod
      : null;
  const paymentMethod =
    body.paymentMethod === 'promptpay' || body.paymentMethod === 'bank-transfer'
      ? body.paymentMethod
      : null;
  const rawAddress = typeof body.address === 'string' ? body.address.trim().slice(0, 400) : '';
  const customerNote =
    typeof body.customerNote === 'string' ? body.customerNote.trim().slice(0, 400) : '';
  const transferConfirmed = body.transferConfirmed === true;
  const items = Array.isArray(body.items) ? body.items : [];

  if (!customerName || !customerPhone) {
    sendJson(res, 400, { error: 'กรุณากรอกชื่อ-นามสกุล และเบอร์โทรศัพท์ติดต่อ' });
    return;
  }
  if (!deliveryMethod || !paymentMethod) {
    sendJson(res, 400, { error: 'รูปแบบการจัดส่งหรือช่องทางชำระเงินไม่ถูกต้อง' });
    return;
  }
  if (deliveryMethod === 'shipping' && !rawAddress) {
    sendJson(res, 400, { error: 'กรุณากรอกที่อยู่สำหรับจัดส่งทั่วประเทศไทย' });
    return;
  }
  if (!transferConfirmed) {
    sendJson(res, 400, { error: 'กรุณายืนยันว่าโอนเงินเรียบร้อยแล้วก่อนส่งคำสั่งซื้อ' });
    return;
  }
  if (items.length === 0 || items.length > 50) {
    sendJson(res, 400, { error: 'กรุณาเพิ่มสินค้าอย่างน้อย 1 รายการ' });
    return;
  }

  const sanitizedItems: OrderItemRecord[] = [];
  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== 'object') {
      sendJson(res, 400, { error: 'รายการสินค้าไม่ถูกต้อง' });
      return;
    }
    const itemObj = rawItem as Record<string, unknown>;
    const prodObj =
      itemObj.product && typeof itemObj.product === 'object'
        ? (itemObj.product as Record<string, unknown>)
        : null;
    const qty = Number(itemObj.quantity);
    const price = prodObj ? Number(prodObj.price) : NaN;
    if (
      !prodObj ||
      typeof prodObj.id !== 'string' ||
      typeof prodObj.name !== 'string' ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 99 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      sendJson(res, 400, { error: 'ข้อมูลสินค้าในคำสั่งซื้อไม่ถูกต้อง' });
      return;
    }

    sanitizedItems.push({
      product: {
        id: prodObj.id.slice(0, 80),
        name: prodObj.name.slice(0, 160),
        brand: typeof prodObj.brand === 'string' ? prodObj.brand.slice(0, 80) : '',
        category: typeof prodObj.category === 'string' ? prodObj.category.slice(0, 40) : 'mice-pads',
        categoryLabelTh:
          typeof prodObj.categoryLabelTh === 'string' ? prodObj.categoryLabelTh.slice(0, 80) : '',
        categoryLabelEn:
          typeof prodObj.categoryLabelEn === 'string' ? prodObj.categoryLabelEn.slice(0, 80) : '',
        price,
        connectivity:
          typeof prodObj.connectivity === 'string' ? prodObj.connectivity.slice(0, 80) : '',
        specs: Array.isArray(prodObj.specs)
          ? prodObj.specs.filter((s): s is string => typeof s === 'string').slice(0, 10)
          : [],
        descriptionTh:
          typeof prodObj.descriptionTh === 'string' ? prodObj.descriptionTh.slice(0, 300) : '',
        warranty: typeof prodObj.warranty === 'string' ? prodObj.warranty.slice(0, 120) : '',
        boxContents:
          typeof prodObj.boxContents === 'string' ? prodObj.boxContents.slice(0, 200) : '',
        image: typeof prodObj.image === 'string' ? prodObj.image.slice(0, 300) : '',
        isWirelessHeadset: Boolean(prodObj.isWirelessHeadset),
        isBestseller: Boolean(prodObj.isBestseller),
      },
      quantity: qty,
    });
  }

  const subtotal = sanitizedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const mouseItem = sanitizedItems.find((i) => i.product.id === 'logitech-g-pro-x-superlight-2');
  const keyboardItem = sanitizedItems.find((i) => i.product.id === 'keychron-k2-max');
  const bundleCount =
    mouseItem && keyboardItem ? Math.min(mouseItem.quantity, keyboardItem.quantity) : 0;
  const bundleUnitPrice =
    (mouseItem?.product.price ?? 0) + (keyboardItem?.product.price ?? 0);
  const bundleDiscount = Math.min(subtotal, Math.round(bundleCount * bundleUnitPrice * 0.15));
  const afterDiscount = Math.max(0, subtotal - bundleDiscount);
  const shippingFee =
    deliveryMethod === 'pickup' || afterDiscount >= 2500 ? 0 : 50;
  const total = afterDiscount + shippingFee;
  const hasWirelessHeadset = sanitizedItems.some(
    (item) => item.product.isWirelessHeadset && item.quantity > 0
  );
  const freeGiftName = hasWirelessHeadset
    ? 'SteelSeries QcK Gaming Mousepad (แถมฟรีจากโปรหูฟังไร้สาย)'
    : null;

  const existingOrders = readOrdersFromDisk();
  const existingIds = new Set(existingOrders.map((o) => o.orderId));

  const nowStr = new Date().toLocaleString('th-TH');
  const paidAt =
    typeof body.paidAt === 'string' && body.paidAt.trim().length > 0
      ? body.paidAt.trim().slice(0, 60)
      : nowStr;
  let orderNum = crypto.randomInt(100000, 1000000);
  let orderId = `GP-${orderNum}`;
  while (existingIds.has(orderId)) {
    orderNum = crypto.randomInt(100000, 1000000);
    orderId = `GP-${orderNum}`;
  }
  const trackingNumber =
    deliveryMethod === 'pickup' ? `PICKUP-${orderNum}` : `GP-TH${orderNum}`;
  const address =
    deliveryMethod === 'pickup'
      ? 'วิทยาลัยอาชีวศึกษาเอเซีย (ร้านอยู่ภายในโรงเรียน)'
      : rawAddress;

  const rawSlipDataUrl =
    typeof body.paymentSlipDataUrl === 'string' ? body.paymentSlipDataUrl.trim() : '';
  const paymentSlipDataUrl =
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(rawSlipDataUrl) &&
    rawSlipDataUrl.length <= 700_000
      ? rawSlipDataUrl
      : undefined;
  const rawSlipFileName =
    typeof body.paymentSlipFileName === 'string' ? body.paymentSlipFileName.trim().slice(0, 120) : '';
  const paymentSlipFileName =
    paymentSlipDataUrl && rawSlipFileName
      ? rawSlipFileName.replace(/[^a-zA-Z0-9._\-\u0E00-\u0E7F ]/g, '_')
      : paymentSlipDataUrl
        ? `slip-${orderId}.jpg`
        : undefined;

  const newRecord: StoredOrderRecord = {
    orderId,
    createdAt: nowStr,
    customerName,
    customerPhone,
    deliveryMethod,
    address,
    ...(customerNote ? { customerNote } : {}),
    paymentMethod,
    items: sanitizedItems,
    subtotal,
    bundleDiscount,
    shippingFee,
    total,
    freeGiftName,
    status: 'confirmed',
    paymentStatus: 'paid',
    paidAt,
    ...(paymentSlipDataUrl ? { paymentSlipDataUrl } : {}),
    ...(paymentSlipFileName ? { paymentSlipFileName } : {}),
    shippingStage: 'preparing',
    trackingNumber,
    statusHistory: [
      {
        label: 'จ่ายเงินแล้ว',
        time: paidAt,
        detail:
          paymentMethod === 'promptpay'
            ? `ยืนยันการโอนผ่าน PromptPay QR จำนวน ฿${formatThbServer(total)}${paymentSlipFileName ? ' (แนบสลิปแล้ว)' : ''}`
            : `ยืนยันการโอนผ่านบัญชีธนาคารกสิกรไทย จำนวน ฿${formatThbServer(total)}${paymentSlipFileName ? ' (แนบสลิปแล้ว)' : ''}`,
      },
      {
        label: 'รับข้อมูลเข้าสู่ระบบจัดส่ง',
        time: nowStr,
        detail:
          deliveryMethod === 'pickup'
            ? `บันทึกคำสั่งซื้อสำหรับรับที่ ${address}`
            : 'ทีมคลังสินค้ากำลังตรวจสอบ QC และแพ็กพัสดุกันกระแทก',
      },
    ],
    ownerIp: clientIp,
    ownerDeviceId: deviceId,
  };

  const adminSync = await forwardOrderToAdminSite(newRecord);
  if (!adminSync.synced) {
    const failureStatus =
      adminSync.statusCode && adminSync.statusCode >= 400 && adminSync.statusCode < 600
        ? adminSync.statusCode
        : 502;
    sendJson(res, failureStatus, {
      error:
        adminSync.error ||
        'ไม่สามารถส่งข้อมูลคำสั่งซื้อไปยังระบบหลังบ้านได้ กรุณากดลองส่งใหม่อีกครั้ง',
      adminSync,
    });
    return;
  }

  existingOrders.unshift(newRecord);
  writeOrdersToDisk(existingOrders);

  sendJson(res, 201, {
    order: toPublicOrder(newRecord),
    deviceToken: signedToken,
    clientIpMasked: maskIpForDisplay(clientIp),
    adminSync,
    ephemeral: IS_EPHEMERAL_STORAGE,
  });
}

function reconstructEphemeralOrder(
  fallbackOrder: Record<string, unknown> | null,
  orderId: string,
  clientIp: string,
  deviceId: string
): StoredOrderRecord | null {
  if (!fallbackOrder || fallbackOrder.orderId !== orderId || !Array.isArray(fallbackOrder.items)) {
    return null;
  }

  const sanitizedItems: OrderItemRecord[] = [];
  for (const rawItem of fallbackOrder.items.slice(0, 50)) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const itemObj = rawItem as Record<string, unknown>;
    const prodObj =
      itemObj.product && typeof itemObj.product === 'object'
        ? (itemObj.product as Record<string, unknown>)
        : null;
    const qty = Number(itemObj.quantity);
    const price = prodObj ? Number(prodObj.price) : NaN;
    if (
      !prodObj ||
      typeof prodObj.id !== 'string' ||
      typeof prodObj.name !== 'string' ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 99 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      continue;
    }
    sanitizedItems.push({
      product: {
        id: prodObj.id.slice(0, 80),
        name: prodObj.name.slice(0, 160),
        brand: typeof prodObj.brand === 'string' ? prodObj.brand.slice(0, 80) : '',
        category: typeof prodObj.category === 'string' ? prodObj.category.slice(0, 40) : 'mice-pads',
        categoryLabelTh:
          typeof prodObj.categoryLabelTh === 'string' ? prodObj.categoryLabelTh.slice(0, 80) : '',
        categoryLabelEn:
          typeof prodObj.categoryLabelEn === 'string' ? prodObj.categoryLabelEn.slice(0, 80) : '',
        price,
        connectivity:
          typeof prodObj.connectivity === 'string' ? prodObj.connectivity.slice(0, 80) : '',
        specs: Array.isArray(prodObj.specs)
          ? prodObj.specs.filter((s): s is string => typeof s === 'string').slice(0, 10)
          : [],
        descriptionTh:
          typeof prodObj.descriptionTh === 'string' ? prodObj.descriptionTh.slice(0, 300) : '',
        warranty: typeof prodObj.warranty === 'string' ? prodObj.warranty.slice(0, 120) : '',
        boxContents:
          typeof prodObj.boxContents === 'string' ? prodObj.boxContents.slice(0, 200) : '',
        image: typeof prodObj.image === 'string' ? prodObj.image.slice(0, 300) : '',
        isWirelessHeadset: Boolean(prodObj.isWirelessHeadset),
        isBestseller: Boolean(prodObj.isBestseller),
      },
      quantity: qty,
    });
  }

  if (sanitizedItems.length === 0) return null;

  const deliveryMethod = fallbackOrder.deliveryMethod === 'pickup' ? 'pickup' : 'shipping';
  const paymentMethod =
    fallbackOrder.paymentMethod === 'bank-transfer' ? 'bank-transfer' : 'promptpay';
  const subtotal = sanitizedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const mouseItem = sanitizedItems.find((i) => i.product.id === 'logitech-g-pro-x-superlight-2');
  const keyboardItem = sanitizedItems.find((i) => i.product.id === 'keychron-k2-max');
  const bundleCount =
    mouseItem && keyboardItem ? Math.min(mouseItem.quantity, keyboardItem.quantity) : 0;
  const bundleUnitPrice =
    (mouseItem?.product.price ?? 0) + (keyboardItem?.product.price ?? 0);
  const bundleDiscount = Math.min(subtotal, Math.round(bundleCount * bundleUnitPrice * 0.15));
  const afterDiscount = Math.max(0, subtotal - bundleDiscount);
  const shippingFee = deliveryMethod === 'pickup' || afterDiscount >= 2500 ? 0 : 50;
  const total = afterDiscount + shippingFee;
  const orderNum = orderId.replace('GP-', '');
  const shippingStage: ShippingStage =
    fallbackOrder.shippingStage === 'shipped' ||
    fallbackOrder.shippingStage === 'delivered' ||
    fallbackOrder.shippingStage === 'cancelled'
      ? fallbackOrder.shippingStage
      : 'preparing';
  const isCancelled = fallbackOrder.status === 'cancelled' || shippingStage === 'cancelled';

  const statusHistory: OrderTimelineEntry[] = Array.isArray(fallbackOrder.statusHistory)
    ? fallbackOrder.statusHistory
        .filter(
          (entry): entry is Record<string, unknown> =>
            Boolean(entry && typeof entry === 'object')
        )
        .slice(-10)
        .map((entry) => ({
          label: typeof entry.label === 'string' ? entry.label.slice(0, 80) : '',
          time: typeof entry.time === 'string' ? entry.time.slice(0, 60) : '',
          detail: typeof entry.detail === 'string' ? entry.detail.slice(0, 240) : '',
        }))
    : [];

  return {
    orderId,
    createdAt:
      typeof fallbackOrder.createdAt === 'string'
        ? fallbackOrder.createdAt.slice(0, 60)
        : new Date().toLocaleString('th-TH'),
    customerName:
      typeof fallbackOrder.customerName === 'string'
        ? fallbackOrder.customerName.trim().slice(0, 120)
        : 'ลูกค้า',
    customerPhone:
      typeof fallbackOrder.customerPhone === 'string'
        ? fallbackOrder.customerPhone.trim().slice(0, 40)
        : '-',
    deliveryMethod,
    address:
      deliveryMethod === 'pickup'
        ? 'วิทยาลัยอาชีวศึกษาเอเซีย (ร้านอยู่ภายในโรงเรียน)'
        : typeof fallbackOrder.address === 'string'
          ? fallbackOrder.address.trim().slice(0, 400)
          : '-',
    paymentMethod,
    items: sanitizedItems,
    subtotal,
    bundleDiscount,
    shippingFee,
    total,
    freeGiftName: sanitizedItems.some((i) => i.product.isWirelessHeadset)
      ? 'SteelSeries QcK Gaming Mousepad (แถมฟรีจากโปรหูฟังไร้สาย)'
      : null,
    status: isCancelled ? 'cancelled' : 'confirmed',
    paymentStatus: isCancelled ? 'cancelled' : 'paid',
    paidAt:
      typeof fallbackOrder.paidAt === 'string'
        ? fallbackOrder.paidAt.slice(0, 60)
        : new Date().toLocaleString('th-TH'),
    shippingStage,
    trackingNumber:
      typeof fallbackOrder.trackingNumber === 'string' && fallbackOrder.trackingNumber.trim()
        ? fallbackOrder.trackingNumber.trim().slice(0, 40)
        : deliveryMethod === 'pickup'
          ? `PICKUP-${orderNum}`
          : `GP-TH${orderNum}`,
    statusHistory,
    ...(typeof fallbackOrder.cancelledAt === 'string'
      ? { cancelledAt: fallbackOrder.cancelledAt.slice(0, 60) }
      : {}),
    ...(typeof fallbackOrder.cancelReason === 'string'
      ? { cancelReason: fallbackOrder.cancelReason.slice(0, 240) }
      : {}),
    ownerIp: clientIp,
    ownerDeviceId: deviceId,
  };
}

export async function handleAdvanceOrder(
  req: ApiRequestLike,
  res: ServerResponse,
  rawOrderId: string
): Promise<void> {
  if (!isAllowedMutationOrigin(req)) {
    sendJson(res, 403, { error: 'ไม่อนุญาตให้ส่งคำขอข้ามโดเมนโดยไม่ได้รับอนุญาต' });
    return;
  }

  const { deviceId } = getOrIssueDeviceId(req, res);
  const clientIp = extractClientIp(req);
  const orderId = String(rawOrderId || '');
  if (!/^GP-\d{6}$/.test(orderId)) {
    sendJson(res, 400, { error: 'รูปแบบหมายเลขคำสั่งซื้อไม่ถูกต้อง' });
    return;
  }

  const allOrders = readOrdersFromDisk();
  let index = allOrders.findIndex(
    (order) => order.orderId === orderId && order.ownerDeviceId === deviceId
  );

  if (index === -1 && IS_EPHEMERAL_STORAGE) {
    const body = await readJsonBody(req);
    const fallbackOrder =
      body && body.order && typeof body.order === 'object'
        ? (body.order as Record<string, unknown>)
        : null;
    const restored = reconstructEphemeralOrder(fallbackOrder, orderId, clientIp, deviceId);
    if (restored) {
      allOrders.unshift(restored);
      index = 0;
    }
  }

  if (index === -1) {
    sendJson(res, 404, { error: 'ไม่พบคำสั่งซื้อสำหรับเครื่องและ IP นี้' });
    return;
  }

  const order = allOrders[index];
  if (order.shippingStage === 'cancelled' || order.status === 'cancelled') {
    sendJson(res, 400, { error: 'คำสั่งซื้อนี้ถูกยกเลิกแล้ว' });
    return;
  }

  const nowStr = new Date().toLocaleString('th-TH');
  if (order.shippingStage === 'preparing') {
    order.shippingStage = 'shipped';
    order.statusHistory.push({
      label:
        order.deliveryMethod === 'pickup'
          ? 'สินค้าพร้อมรับหน้าร้าน'
          : 'ส่งมอบให้ขนส่งแล้ว',
      time: nowStr,
      detail:
        order.deliveryMethod === 'pickup'
          ? 'กรุณาแสดงรหัสรับสินค้าที่อาคารบริการนักศึกษา วิทยาลัยอาชีวศึกษาเอเซีย'
          : `จัดส่งออกแล้ว รหัสติดตามพัสดุ ${order.trackingNumber}`,
    });
  } else if (order.shippingStage === 'shipped') {
    order.shippingStage = 'delivered';
    order.statusHistory.push({
      label:
        order.deliveryMethod === 'pickup'
          ? 'รับสินค้าเรียบร้อย'
          : 'จัดส่งสำเร็จ',
      time: nowStr,
      detail: 'ลูกค้ารับสินค้าครบถ้วนเรียบร้อยแล้ว',
    });
  }

  allOrders[index] = order;
  writeOrdersToDisk(allOrders);

  await forwardStageUpdateToAdminSite(order);

  sendJson(res, 200, { order: toPublicOrder(order) });
}

export async function handleCancelOrder(
  req: ApiRequestLike,
  res: ServerResponse,
  rawOrderId: string
): Promise<void> {
  if (!isAllowedMutationOrigin(req)) {
    sendJson(res, 403, { error: 'ไม่อนุญาตให้ส่งคำขอข้ามโดเมนโดยไม่ได้รับอนุญาต' });
    return;
  }

  const { deviceId } = getOrIssueDeviceId(req, res);
  const clientIp = extractClientIp(req);
  const orderId = String(rawOrderId || '');
  if (!/^GP-\d{6}$/.test(orderId)) {
    sendJson(res, 400, { error: 'รูปแบบหมายเลขคำสั่งซื้อไม่ถูกต้อง' });
    return;
  }

  const body = await readJsonBody(req);
  const rawReason =
    body && typeof body.reason === 'string'
      ? body.reason.trim().slice(0, 240)
      : 'ยกเลิกโดยลูกค้า';
  const reason = rawReason || 'ยกเลิกโดยลูกค้า';

  const allOrders = readOrdersFromDisk();
  let index = allOrders.findIndex(
    (order) => order.orderId === orderId && order.ownerDeviceId === deviceId
  );

  if (index === -1 && IS_EPHEMERAL_STORAGE) {
    const fallbackOrder =
      body && body.order && typeof body.order === 'object'
        ? (body.order as Record<string, unknown>)
        : null;
    const restored = reconstructEphemeralOrder(fallbackOrder, orderId, clientIp, deviceId);
    if (restored) {
      allOrders.unshift(restored);
      index = 0;
    }
  }

  if (index === -1) {
    sendJson(res, 404, { error: 'ไม่พบคำสั่งซื้อสำหรับเครื่องและ IP นี้' });
    return;
  }

  const order = allOrders[index];
  if (order.status === 'cancelled' || order.shippingStage === 'cancelled') {
    sendJson(res, 400, { error: 'คำสั่งซื้อนี้ถูกยกเลิกไปแล้ว' });
    return;
  }
  const nowMs = Date.now();
  const cancelledAt = new Date(nowMs).toLocaleString('th-TH');
  order.status = 'cancelled';
  order.paymentStatus = 'cancelled';
  order.shippingStage = 'cancelled';
  order.cancelledAt = cancelledAt;
  order.cancelledAtMs = nowMs;
  order.cancelledBy = 'customer';
  order.cancelReason = reason;
  order.statusHistory.push({
    label: 'ยกเลิกคำสั่งซื้อ',
    time: cancelledAt,
    detail: `ยกเลิกคำสั่งซื้อ (เหตุผล: ${reason})`,
  });

  allOrders[index] = order;
  const { orders: pruned } = pruneExpiredCancelledOrders(allOrders, nowMs);
  writeOrdersToDisk(pruned);

  const cleanupTimer = setTimeout(() => {
    try {
      const current = readOrdersFromDisk();
      const { orders: nextOrders, changed } = pruneExpiredCancelledOrders(current);
      if (changed) {
        writeOrdersToDisk(nextOrders);
      }
    } catch {
      // Non-blocking cleanup
    }
  }, CANCELLED_ORDER_RETENTION_MS + 250);
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  await forwardCancellationToAdminSite(orderId, reason);

  sendJson(res, 200, { order: toPublicOrder(order) });
}

export function handleGetBridgeStatus(res: ServerResponse): void {
  const endpoint = resolveSafeAdminOrderEndpoint();
  const { configured } = getAdminBridgeSecrets();
  sendJson(res, 200, {
    ok: true,
    configured,
    targetHost: endpoint?.host || null,
    ephemeral: IS_EPHEMERAL_STORAGE,
  });
}

export async function handleSyncOrderToAdmin(
  req: ApiRequestLike,
  res: ServerResponse,
  rawOrderId: string
): Promise<void> {
  if (!isAllowedMutationOrigin(req)) {
    sendJson(res, 403, { error: 'ไม่อนุญาตให้ส่งคำขอข้ามโดเมนโดยไม่ได้รับอนุญาต' });
    return;
  }

  const { deviceId } = getOrIssueDeviceId(req, res);
  const clientIp = extractClientIp(req);
  const orderId = String(rawOrderId || '');
  if (!/^GP-\d{6}$/.test(orderId)) {
    sendJson(res, 400, { error: 'รูปแบบหมายเลขคำสั่งซื้อไม่ถูกต้อง' });
    return;
  }

  const body = await readJsonBody(req);
  const allOrders = readOrdersFromDisk();
  let targetOrder = allOrders.find(
    (order) => order.orderId === orderId && order.ownerDeviceId === deviceId
  );

  if (!targetOrder && IS_EPHEMERAL_STORAGE) {
    const fallbackOrder =
      body && body.order && typeof body.order === 'object'
        ? (body.order as Record<string, unknown>)
        : null;
    targetOrder = reconstructEphemeralOrder(fallbackOrder, orderId, clientIp, deviceId) || undefined;
  }

  if (!targetOrder) {
    sendJson(res, 404, { error: 'ไม่พบคำสั่งซื้อสำหรับเครื่องและ IP นี้' });
    return;
  }

  const pdfAttachment = extractValidatedPdfAttachment(body, orderId);
  const savedPdfFileName = pdfAttachment ? saveReceiptPdfToDisk(orderId, pdfAttachment) : null;
  const adminSync = await forwardOrderToAdminSite(targetOrder, pdfAttachment);
  sendJson(res, adminSync.synced ? 200 : 502, {
    adminSync,
    ...(savedPdfFileName ? { savedPdfFileName } : {}),
  });
}

function resolveSafeAdminReceiptEndpoint(orderId: string): URL {
  const baseOrderUrl = resolveSafeAdminOrderEndpoint();
  const receiptUrl = new URL(baseOrderUrl.origin);
  receiptUrl.pathname = '/api/receipt';
  receiptUrl.searchParams.set('order_code', orderId);
  return receiptUrl;
}

function mergeAdminReceiptIntoOrder(
  baseRecord: StoredOrderRecord,
  adminRaw: Record<string, unknown>
): {
  order: ReturnType<typeof toPublicOrder>;
  receiptNumber: string;
  receiptDate?: string;
  notes?: string;
} {
  const candidate =
    (adminRaw.receipt && typeof adminRaw.receipt === 'object'
      ? (adminRaw.receipt as Record<string, unknown>)
      : null) ||
    (adminRaw.order && typeof adminRaw.order === 'object'
      ? (adminRaw.order as Record<string, unknown>)
      : null) ||
    (adminRaw.data && typeof adminRaw.data === 'object'
      ? (adminRaw.data as Record<string, unknown>)
      : null) ||
    adminRaw;

  const publicBase = toPublicOrder(baseRecord);

  const rawItems = Array.isArray(candidate.items) ? candidate.items : null;
  const mergedItems = rawItems
    ? rawItems
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it, idx) => {
          const sku =
            typeof it.sku === 'string' && it.sku.trim()
              ? it.sku.trim()
              : publicBase.items[idx]?.product.id || `item-${idx + 1}`;
          const existingMatch = publicBase.items.find((p) => p.product.id === sku);
          const name =
            typeof it.name === 'string' && it.name.trim()
              ? it.name.trim().slice(0, 160)
              : existingMatch?.product.name || 'สินค้า';
          const category =
            typeof it.category === 'string' && it.category.trim()
              ? it.category.trim().slice(0, 80)
              : existingMatch?.product.categoryLabelTh || '';
          const qty = Number.isFinite(Number(it.quantity)) ? Math.max(1, Number(it.quantity)) : 1;
          const unitPrice = Number.isFinite(Number(it.unitPriceTHB ?? it.price))
            ? Number(it.unitPriceTHB ?? it.price)
            : existingMatch?.product.price || 0;

          return {
            product: existingMatch
              ? { ...existingMatch.product, name, price: unitPrice }
              : {
                  id: sku,
                  name,
                  brand: '',
                  category: 'mice-pads' as const,
                  categoryLabelTh: category,
                  categoryLabelEn: '',
                  price: unitPrice,
                  connectivity: '',
                  specs: [],
                  descriptionTh: '',
                  warranty: '',
                  boxContents: '',
                  image: '',
                },
            quantity: qty,
          };
        })
    : publicBase.items;

  const paymentStatus: 'paid' | 'cancelled' =
    candidate.paymentStatus === 'cancelled' || candidate.status === 'cancelled'
      ? 'cancelled'
      : publicBase.paymentStatus;

  const mergedOrder: ReturnType<typeof toPublicOrder> = {
    ...publicBase,
    customerName:
      typeof candidate.customerName === 'string' && candidate.customerName.trim()
        ? candidate.customerName.trim().slice(0, 120)
        : publicBase.customerName,
    customerPhone:
      typeof candidate.customerPhone === 'string' && candidate.customerPhone.trim()
        ? candidate.customerPhone.trim().slice(0, 40)
        : typeof candidate.customerContact === 'string' && candidate.customerContact.trim()
          ? candidate.customerContact.trim().slice(0, 40)
          : publicBase.customerPhone,
    address:
      typeof candidate.shippingAddress === 'string' && candidate.shippingAddress.trim()
        ? candidate.shippingAddress.trim().slice(0, 400)
        : publicBase.address,
    items: mergedItems.length > 0 ? mergedItems : publicBase.items,
    subtotal: Number.isFinite(Number(candidate.subtotalTHB))
      ? Number(candidate.subtotalTHB)
      : publicBase.subtotal,
    bundleDiscount: Number.isFinite(Number(candidate.discountTHB))
      ? Number(candidate.discountTHB)
      : publicBase.bundleDiscount,
    shippingFee: Number.isFinite(Number(candidate.shippingFeeTHB))
      ? Number(candidate.shippingFeeTHB)
      : publicBase.shippingFee,
    total: Number.isFinite(Number(candidate.totalTHB))
      ? Number(candidate.totalTHB)
      : publicBase.total,
    paymentStatus,
    status: paymentStatus === 'cancelled' ? 'cancelled' : 'confirmed',
    trackingNumber:
      typeof candidate.trackingNumber === 'string' && candidate.trackingNumber.trim()
        ? candidate.trackingNumber.trim().slice(0, 40)
        : publicBase.trackingNumber,
    createdAt:
      typeof candidate.orderDate === 'string' && candidate.orderDate.trim()
        ? candidate.orderDate.trim().slice(0, 80)
        : publicBase.createdAt,
  };

  const receiptNumber =
    typeof candidate.receiptNumber === 'string' && candidate.receiptNumber.trim()
      ? candidate.receiptNumber.trim().slice(0, 60)
      : `RCP-${baseRecord.orderId}`;

  return {
    order: mergedOrder,
    receiptNumber,
    receiptDate:
      typeof candidate.receiptDate === 'string' && candidate.receiptDate.trim()
        ? candidate.receiptDate.trim().slice(0, 80)
        : undefined,
    notes:
      typeof candidate.notes === 'string' && candidate.notes.trim()
        ? candidate.notes.trim().slice(0, 400)
        : undefined,
  };
}

export async function handleGetOrderReceipt(
  req: ApiRequestLike,
  res: ServerResponse,
  rawOrderId: string
): Promise<void> {
  if (req.method === 'POST' && !isAllowedMutationOrigin(req)) {
    sendJson(res, 403, { error: 'ไม่อนุญาตให้ส่งคำขอข้ามโดเมนโดยไม่ได้รับอนุญาต' });
    return;
  }

  const { deviceId } = getOrIssueDeviceId(req, res);
  const clientIp = extractClientIp(req);
  const orderId = String(rawOrderId || '');
  if (!/^GP-\d{6}$/.test(orderId)) {
    sendJson(res, 400, { error: 'รูปแบบหมายเลขคำสั่งซื้อไม่ถูกต้อง' });
    return;
  }

  const allOrders = readOrdersFromDisk();
  let targetOrder = allOrders.find(
    (order) => order.orderId === orderId && order.ownerDeviceId === deviceId
  );

  if (!targetOrder && req.method === 'POST') {
    const body = await readJsonBody(req);
    const fallbackOrder =
      body && body.order && typeof body.order === 'object'
        ? (body.order as Record<string, unknown>)
        : null;
    targetOrder = reconstructEphemeralOrder(fallbackOrder, orderId, clientIp, deviceId) || undefined;
  }

  if (!targetOrder) {
    sendJson(res, 404, { error: 'ไม่พบคำสั่งซื้อสำหรับเครื่องและ IP นี้' });
    return;
  }

  const { configured } = getAdminBridgeSecrets();
  const receiptEndpoint = resolveSafeAdminReceiptEndpoint(orderId);
  const ordersEndpoint = resolveSafeAdminOrderEndpoint();

  if (configured) {
    // 1. Primary lookup: https://admingpt-swart.vercel.app/api/receipt?order_code=GP-XXXXXX
    try {
      const receiptRes = await fetch(receiptEndpoint.toString(), {
        method: 'GET',
        headers: buildAdminBridgeHeaders(),
        signal: AbortSignal.timeout(6000),
      });

      if (receiptRes.ok) {
        const contentType = (receiptRes.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('application/pdf')) {
          const pdfBuf = Buffer.from(await receiptRes.arrayBuffer());
          const pdfBase64 = pdfBuf.toString('base64');
          if (pdfBase64.startsWith('JVBERi0') && pdfBase64.length <= 5_000_000) {
            sendJson(res, 200, {
              source: 'admin-receipt-api',
              sourceLabel: 'ดึงไฟล์ใบเสร็จรับเงินจาก admingpt-swart.vercel.app',
              receiptNumber: `RCP-${orderId}`,
              order: toPublicOrder(targetOrder),
              adminPdfBase64: pdfBase64,
              adminPdfFileName: `GEARPRO-Receipt-RCP-${orderId}.pdf`,
            });
            return;
          }
        } else if (contentType.includes('application/json')) {
          const json = (await receiptRes.json()) as Record<string, unknown>;
          const merged = mergeAdminReceiptIntoOrder(targetOrder, json);
          sendJson(res, 200, {
            source: 'admin-receipt-api',
            sourceLabel: 'ดึงข้อมูลใบเสร็จจาก admingpt-swart.vercel.app (/api/receipt)',
            ...merged,
          });
          return;
        }
      }
    } catch {
      // Fallback to /api/orders lookup below
    }

    // 2. Fallback lookup against live admin orders list: GET https://admingpt-swart.vercel.app/api/orders
    try {
      const listRes = await fetch(ordersEndpoint.toString(), {
        method: 'GET',
        headers: buildAdminBridgeHeaders(),
        signal: AbortSignal.timeout(6000),
      });
      if (listRes.ok) {
        const listJson = (await listRes.json()) as { orders?: unknown[] } | unknown[];
        const adminList = Array.isArray(listJson)
          ? listJson
          : Array.isArray((listJson as { orders?: unknown[] })?.orders)
            ? (listJson as { orders: unknown[] }).orders
            : [];
        const matched = adminList.find((entry): entry is Record<string, unknown> => {
          if (!entry || typeof entry !== 'object') return false;
          const rec = entry as Record<string, unknown>;
          return (
            rec.id === orderId ||
            rec.order_code === orderId ||
            rec.receiptNumber === `RCP-${orderId}`
          );
        });
        if (matched) {
          const merged = mergeAdminReceiptIntoOrder(targetOrder, matched);
          sendJson(res, 200, {
            source: 'admin-orders-api',
            sourceLabel: 'ดึงข้อมูลใบเสร็จจากเว็บแอดมิน (admingpt-swart.vercel.app)',
            ...merged,
          });
          return;
        }
      }
    } catch {
      // Fallback to verified local store order below
    }
  }

  sendJson(res, 200, {
    source: 'store-order',
    sourceLabel: 'ข้อมูลใบเสร็จรับเงินจากคำสั่งซื้อหน้าร้าน',
    receiptNumber: `RCP-${orderId}`,
    order: toPublicOrder(targetOrder),
  });
}

function verifyAdminWebhookRequest(req: ApiRequestLike, res: ServerResponse): boolean {
  const {
    connectionKey: expectedConnectionKey,
    webhookSecret: expectedWebhookSecret,
  } = getAdminBridgeSecrets();
  if (!expectedConnectionKey && !expectedWebhookSecret) {
    sendJson(res, 503, {
      error: 'ยังไม่ได้ตั้งค่า WEBHOOK_SECRET หรือ ADMIN_CONNECTION_KEY บนเซิร์ฟเวอร์',
    });
    return false;
  }

  const providedConnectionKey = (getHeaderString(req, 'x-connection-key') || '').trim();
  const providedWebhookSecret = (getHeaderString(req, 'x-webhook-secret') || '').trim();
  const authHeader = (getHeaderString(req, 'authorization') || '').trim();
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  const keyOk =
    Boolean(expectedConnectionKey) &&
    ((Boolean(providedConnectionKey) &&
      timingSafeSecretEquals(providedConnectionKey, expectedConnectionKey!)) ||
      (Boolean(bearerToken) && timingSafeSecretEquals(bearerToken, expectedConnectionKey!)));
  const secretOk =
    Boolean(expectedWebhookSecret) &&
    ((Boolean(providedWebhookSecret) &&
      timingSafeSecretEquals(providedWebhookSecret, expectedWebhookSecret!)) ||
      (Boolean(bearerToken) && timingSafeSecretEquals(bearerToken, expectedWebhookSecret!)));

  if (!keyOk && !secretOk) {
    sendJson(res, 401, {
      error: 'Unauthorized: Header x-webhook-secret หรือ x-connection-key ไม่ถูกต้อง',
    });
    return false;
  }
  return true;
}

export async function handleAdminStatusWebhook(
  req: ApiRequestLike,
  res: ServerResponse
): Promise<void> {
  if (!verifyAdminWebhookRequest(req, res)) {
    return;
  }

  const body = await readJsonBody(req);
  if (!body) {
    sendJson(res, 400, { error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' });
    return;
  }

  const rawOrderId =
    typeof body.orderId === 'string'
      ? body.orderId.trim()
      : typeof body.order_code === 'string'
        ? body.order_code.trim()
        : typeof body.id === 'string'
          ? body.id.trim()
          : '';
  const normalizedOrderId = rawOrderId.replace(/^#/, '');
  if (!normalizedOrderId) {
    sendJson(res, 400, { error: 'กรุณาระบุ orderId หรือ order_code' });
    return;
  }

  const mappedStage = mapExternalStatusToShippingStage(body);
  if (!mappedStage) {
    sendJson(res, 400, {
      error:
        'ค่าสถานะไม่ถูกต้อง (รองรับ รอดำเนินการ/preparing, กำลังจัดส่ง/shipped, จัดส่งสำเร็จ/delivered, ยกเลิก/cancelled)',
    });
    return;
  }

  const allOrders = readOrdersFromDisk();
  const idx = allOrders.findIndex((o) => o.orderId === normalizedOrderId);
  if (idx === -1) {
    sendJson(res, 404, { error: `ไม่พบคำสั่งซื้อ ${normalizedOrderId} ในระบบหน้าร้าน` });
    return;
  }

  const record = allOrders[idx];
  const updated = applyAdminStatusToRecord(record, body);
  if (updated) {
    allOrders[idx] = record;
    writeOrdersToDisk(allOrders);
  }

  sendJson(res, 200, {
    ok: true,
    updated,
    order: toPublicOrder(record),
  });
}

export function handleGetAdminOrders(req: ApiRequestLike, res: ServerResponse): void {
  if (!verifyAdminWebhookRequest(req, res)) {
    return;
  }

  const allOrders = readOrdersFromDisk();
  sendJson(res, 200, {
    orders: allOrders.map((record) => mapOrderForAdminConsole(record)),
  });
}
