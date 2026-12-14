import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  FileText,
  History,
  MapPin,
  Package,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import { STORE_ASSETS, STORE_CONTACT } from '../data/catalog';
import { AdminSyncStatus, CartItem, OrderReceipt, PageId, Product, ShippingStage } from '../types';
import { formatThb } from '../utils/promotions';
import { CancelOrderModal } from '../components/CancelOrderModal';
import { ProductVisual, StoreImage } from '../components/ProductVisual';
import { ReceiptPdfDocument } from '../components/ReceiptPdfDocument';
import { downloadReceiptPdfBlob, generateReceiptPdfFromElement } from '../utils/receiptPdf';

interface TrackingPageProps {
  orders: OrderReceipt[];
  isLoading?: boolean;
  clientIpMasked?: string | null;
  highlightedOrderId: string | null;
  onAdvanceShippingStage: (orderId: string) => Promise<void> | void;
  onCancelOrder: (orderId: string, reason: string) => Promise<void> | void;
  onRetryAdminSync?: (
    order: OrderReceipt,
    pdfAttachment?: { base64: string; fileName: string }
  ) => Promise<AdminSyncStatus>;
  onReorderItems?: (items: CartItem[]) => void;
  onNavigate: (page: PageId) => void;
}

const STAGE_INDEX: Record<ShippingStage, number> = {
  preparing: 1,
  shipped: 2,
  delivered: 3,
  cancelled: -1,
};

const getStageBadgeText = (order: OrderReceipt): string => {
  if (order.shippingStage === 'cancelled' || order.status === 'cancelled') {
    return 'ยกเลิกคำสั่งซื้อแล้ว';
  }
  if (order.shippingStage === 'delivered') {
    return order.deliveryMethod === 'pickup' ? 'รับสินค้าหน้าร้านเรียบร้อย' : 'จัดส่งพัสดุสำเร็จ';
  }
  if (order.shippingStage === 'shipped') {
    return order.deliveryMethod === 'pickup'
      ? 'สินค้าพร้อมรับที่โรงเรียนแล้ว'
      : 'อยู่ระหว่างจัดส่งพัสดุ';
  }
  return 'จ่ายเงินแล้ว · กำลังตรวจสอบและแพ็กพัสดุ';
};

const getExpectedDispatchSchedule = (order: OrderReceipt): string => {
  if (order.shippingStage === 'cancelled' || order.status === 'cancelled') {
    return 'คำสั่งซื้อถูกยกเลิกแล้ว ไม่มีการจัดส่ง';
  }
  if (order.deliveryMethod === 'pickup') {
    if (order.shippingStage === 'delivered') {
      return 'ลูกค้ารับสินค้าที่วิทยาลัยอาชีวศึกษาเอเซียเรียบร้อยแล้ว';
    }
    if (order.shippingStage === 'shipped') {
      return 'สินค้าพร้อมให้รับหน้าร้านแล้วที่อาคารบริการนักศึกษา วิทยาลัยอาชีวศึกษาเอเซีย';
    }
    return 'รอจัดเตรียมสินค้าเพื่อรับที่หน้าร้าน (ตัดรอบ 15:00 น. รับได้ภายในวันเดียวกัน)';
  }
  if (order.shippingStage === 'delivered') {
    return 'จัดส่งพัสดุถึงปลายทางสำเร็จแล้ว';
  }
  if (order.shippingStage === 'shipped') {
    return 'ส่งมอบให้ขนส่ง Flash / Kerry แล้ว (รอรับพัสดุภายใน 1–2 วันทำการ)';
  }
  return 'รอตัดรอบจัดส่งทุกวันเวลา 15:00 น. (แจ้งโอนก่อน 15:00 น. ส่งออกภายในวันเดียว · หลัง 15:00 น. ส่งวันถัดไป)';
};

export const TrackingPage: React.FC<TrackingPageProps> = ({
  orders,
  isLoading = false,
  clientIpMasked = null,
  highlightedOrderId,
  onAdvanceShippingStage,
  onCancelOrder,
  onRetryAdminSync,
  onReorderItems,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [cancelTargetOrder, setCancelTargetOrder] = useState<OrderReceipt | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [retryingOrderId, setRetryingOrderId] = useState<string | null>(null);
  const [retryResults, setRetryResults] = useState<Record<string, AdminSyncStatus>>({});
  const [pdfRenderOrder, setPdfRenderOrder] = useState<OrderReceipt | null>(null);
  const [downloadingPdfOrderId, setDownloadingPdfOrderId] = useState<string | null>(null);
  const trackingPdfRef = useRef<HTMLDivElement>(null);

  const handleDownloadOrderPdf = async (order: OrderReceipt) => {
    setDownloadingPdfOrderId(order.orderId);
    setPdfRenderOrder(order);
    await new Promise((resolve) => window.setTimeout(resolve, 180));
    try {
      if (!trackingPdfRef.current) return;
      const pdf = await generateReceiptPdfFromElement(
        trackingPdfRef.current,
        `GEARPRO-Receipt-RCP-${order.orderId}.pdf`
      );
      downloadReceiptPdfBlob(pdf.blob, pdf.fileName);
    } finally {
      setDownloadingPdfOrderId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderId.toLowerCase().includes(q) ||
        o.trackingNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.items.some(
          (item) =>
            item.product.name.toLowerCase().includes(q) ||
            item.product.brand.toLowerCase().includes(q) ||
            item.product.categoryLabelTh.toLowerCase().includes(q)
        )
    );
  }, [orders, searchQuery]);

  const purchasedItemsHistory = useMemo(() => {
    const map = new Map<
      string,
      {
        product: Product;
        totalQuantity: number;
        activeQuantity: number;
        totalSpent: number;
        orderRefs: { orderId: string; createdAt: string; quantity: number; isCancelled: boolean }[];
      }
    >();

    for (const order of orders) {
      const isCancelled = order.shippingStage === 'cancelled' || order.status === 'cancelled';
      for (const item of order.items) {
        const existing = map.get(item.product.id);
        const lineTotal = item.product.price * item.quantity;
        if (existing) {
          existing.totalQuantity += item.quantity;
          if (!isCancelled) {
            existing.activeQuantity += item.quantity;
            existing.totalSpent += lineTotal;
          }
          existing.orderRefs.push({
            orderId: order.orderId,
            createdAt: order.createdAt,
            quantity: item.quantity,
            isCancelled,
          });
        } else {
          map.set(item.product.id, {
            product: item.product,
            totalQuantity: item.quantity,
            activeQuantity: isCancelled ? 0 : item.quantity,
            totalSpent: isCancelled ? 0 : lineTotal,
            orderRefs: [
              {
                orderId: order.orderId,
                createdAt: order.createdAt,
                quantity: item.quantity,
                isCancelled,
              },
            ],
          });
        }
      }
    }

    return Array.from(map.values());
  }, [orders]);

  const paidCount = orders.filter((o) => o.paymentStatus === 'paid').length;
  const inTransitCount = orders.filter(
    (o) => o.shippingStage === 'preparing' || o.shippingStage === 'shipped'
  ).length;
  const completedCount = orders.filter((o) => o.shippingStage === 'delivered').length;
  const activeOrders = orders.filter(
    (o) => o.shippingStage !== 'cancelled' && o.status !== 'cancelled'
  );
  const totalPurchasedUnits = activeOrders.reduce(
    (sum, o) => sum + o.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0
  );
  const totalPurchasedSpend = activeOrders.reduce((sum, o) => sum + o.total, 0);

  const handleCopyTracking = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1500);
  };

  const handleAdvanceClick = async (orderId: string) => {
    setActionError(null);
    try {
      await onAdvanceShippingStage(orderId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'ไม่สามารถอัปเดตสถานะการจัดส่งได้');
    }
  };

  const handleCancelConfirm = async (orderId: string, reason: string) => {
    setActionError(null);
    try {
      await onCancelOrder(orderId, reason);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'ไม่สามารถยกเลิกคำสั่งซื้อได้');
    } finally {
      setCancelTargetOrder(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-6 rounded-xl border border-[#D6B45A] bg-[#152A42] p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          <StoreImage
            src={STORE_ASSETS.logo}
            alt="GEAR PRO STORE"
            loading="eager"
            compact
            className="h-16 w-16 shrink-0 rounded-xl border-2 border-[#D6B45A] object-cover sm:h-20 sm:w-20"
          />
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#00E5FF]">
              SHIPPING &amp; ORDER TRACKING · สถานะการจัดส่ง
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              ตรวจสอบสถานะคำสั่งซื้อและการจัดส่ง
            </h1>
            <p className="mt-1 text-xs text-[#CBD5E1] sm:text-sm">
              ติดตามข้อมูลผู้รับ การชำระเงิน และความคืบหน้าการจัดส่งสินค้าจาก GEAR PRO STORE
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-right">
          <div className="space-y-1 text-[#CBD5E1]">
            <p className="font-semibold text-white">
              คำสั่งซื้อของเครื่องนี้ <span className="font-mono-num text-[#D6B45A]">{orders.length}</span> รายการ
            </p>
            <p className="font-mono-num">
              จ่ายเงินแล้ว {paidCount} · กำลังดำเนินการ {inTransitCount} · สำเร็จ {completedCount}
            </p>
            <p className="inline-flex items-center gap-1.5 text-[11px] text-[#00E5FF]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>
                แสดงเฉพาะคำสั่งซื้อจากเครื่องและ IP นี้เท่านั้น
                {clientIpMasked ? ` (${clientIpMasked})` : ''}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Search Bar & Quick Actions */}
      <div className="mt-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาเลขคำสั่งซื้อ (GP-...), ชื่อสินค้า, รหัสพัสดุ หรือชื่อผู้รับ"
            className="h-11 w-full rounded-lg border border-[#D6B45A]/50 bg-[#152A42] pr-4 pl-10 text-sm text-white placeholder-[#94A3B8] focus:border-[#00E5FF] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => onNavigate(PageId.Checkout)}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D6B45A] bg-gradient-to-r from-[#2196F3] to-[#D946EF] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-all hover:brightness-110"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>ไปหน้าคำสั่งซื้อ</span>
        </button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#EF4444]/60 bg-[#450A0A]/50 px-4 py-3 text-xs text-[#FECACA]"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="shrink-0 cursor-pointer font-semibold text-white/85 hover:text-white"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Loading / Empty State */}
      {isLoading && orders.length === 0 ? (
        <section className="mt-8 rounded-xl border border-[#D6B45A]/45 bg-[#152A42] px-6 py-14 text-center">
          <p className="text-sm font-semibold text-[#00E5FF]">
            กำลังตรวจสอบคำสั่งซื้อสำหรับเครื่องและ IP นี้...
          </p>
        </section>
      ) : orders.length === 0 ? (
        <section className="mt-8 rounded-xl border border-[#D6B45A]/60 bg-[#152A42] px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#00E5FF]/50 bg-[#0B192C] text-[#00E5FF]">
            <Truck className="h-8 w-8" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-white">
            ยังไม่มีคำสั่งซื้อจากเครื่องและ IP นี้
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#CBD5E1]">
            ระบบจะแสดงเฉพาะคำสั่งซื้อที่ถูกส่งจากคอมพิวเตอร์เครื่องนี้และ IP นี้เท่านั้น
            เครื่องอื่นจะไม่เห็นรายการจัดส่งของคุณ จนกว่าจะมีการสั่งซื้อและยืนยันจากเครื่องนั้นเอง
          </p>
          <button
            type="button"
            onClick={() => onNavigate(PageId.Checkout)}
            className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D6B45A] bg-gradient-to-r from-[#2196F3] to-[#D946EF] px-6 py-2.5 text-sm font-bold text-white hover:brightness-110"
          >
            <span>เริ่มสั่งซื้อสินค้าเลย</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      ) : filteredOrders.length === 0 ? (
        <section className="mt-8 rounded-xl border border-white/15 bg-[#152A42] px-6 py-12 text-center">
          <p className="text-base font-semibold text-white">
            ไม่พบคำสั่งซื้อที่ตรงกับ &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-3 text-sm font-semibold text-[#00E5FF] hover:underline"
          >
            แสดงคำสั่งซื้อทั้งหมด
          </button>
        </section>
      ) : (
        <div className="mt-8 space-y-6">
          {/* Purchased Items History Summary */}
          {purchasedItemsHistory.length > 0 && (
            <section
              aria-labelledby="purchase-history-heading"
              className="rounded-xl border border-[#D6B45A]/70 bg-[#152A42] p-6"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D6B45A]/50 bg-[#0B192C] text-[#D6B45A]">
                    <History className="h-4 w-4" />
                  </div>
                  <div>
                    <h2
                      id="purchase-history-heading"
                      className="font-display text-base font-bold text-white sm:text-lg"
                    >
                      ประวัติสินค้าที่สั่งซื้อแล้ว
                    </h2>
                    <p className="text-xs text-[#CBD5E1]">
                      สรุปอุปกรณ์ทั้งหมดที่เคยสั่งซื้อจากเครื่องและ IP นี้
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div className="rounded-lg border border-white/10 bg-[#0B192C] px-3 py-2">
                    <span className="text-[#94A3B8]">จำนวนชิ้นที่สั่งซื้อ: </span>
                    <strong className="font-mono-num text-white">{totalPurchasedUnits} ชิ้น</strong>
                  </div>
                  <div className="rounded-lg border border-[#D6B45A]/45 bg-[#0B192C] px-3 py-2">
                    <span className="text-[#94A3B8]">ยอดสั่งซื้อสะสม: </span>
                    <strong className="font-mono-num text-[#D6B45A]">
                      ฿{formatThb(totalPurchasedSpend)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {purchasedItemsHistory.map((entry) => (
                  <div
                    key={entry.product.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0B192C]/85 p-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-[#D6B45A]/40">
                        <ProductVisual
                          src={entry.product.image}
                          alt={entry.product.name}
                          category={entry.product.category}
                          loading="eager"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {entry.product.name}
                        </p>
                        <p className="mt-0.5 font-mono-num text-xs text-[#CBD5E1]">
                          สั่งซื้อรวม{' '}
                          <strong className="text-[#00E5FF]">{entry.totalQuantity} ชิ้น</strong> ·{' '}
                          ราคาชิ้นละ ฿{formatThb(entry.product.price)}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#94A3B8]">
                          จากออเดอร์{' '}
                          {entry.orderRefs
                            .map((ref) =>
                              `#${ref.orderId}${ref.isCancelled ? ' (ยกเลิก)' : ''}`
                            )
                            .join(', ')}
                        </p>
                      </div>
                    </div>

                    {onReorderItems && (
                      <button
                        type="button"
                        onClick={() => onReorderItems([{ product: entry.product, quantity: 1 }])}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#00E5FF]/55 bg-[#152A42] px-3 py-1.5 text-xs font-semibold text-[#00E5FF] transition-colors hover:bg-[#00E5FF] hover:text-[#0B192C]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>ซื้อซ้ำ</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {filteredOrders.map((order) => {
            const isCancelled =
              order.shippingStage === 'cancelled' || order.status === 'cancelled';
            const isHighlighted = highlightedOrderId === order.orderId;
            const currentStageNum = isCancelled
              ? -1
              : STAGE_INDEX[order.shippingStage];

            const steps = [
              {
                key: 'paid',
                label: 'จ่ายเงินแล้ว',
                desc: order.paidAt,
                icon: CheckCircle2,
              },
              {
                key: 'preparing',
                label: 'ตรวจสอบ QC & แพ็กพัสดุ',
                desc:
                  order.deliveryMethod === 'pickup'
                    ? 'เตรียมสินค้าหน้าร้าน'
                    : 'แพ็กกันกระแทกตัดรอบ 15:00 น.',
                icon: Package,
              },
              {
                key: 'shipped',
                label:
                  order.deliveryMethod === 'pickup'
                    ? 'พร้อมรับที่โรงเรียน'
                    : 'อยู่ระหว่างจัดส่ง',
                desc:
                  order.deliveryMethod === 'pickup'
                    ? 'วิทยาลัยอาชีวศึกษาเอเซีย'
                    : `รหัสพัสดุ ${order.trackingNumber}`,
                icon: order.deliveryMethod === 'pickup' ? MapPin : Truck,
              },
              {
                key: 'delivered',
                label:
                  order.deliveryMethod === 'pickup'
                    ? 'รับสินค้าเรียบร้อย'
                    : 'จัดส่งสำเร็จ',
                desc: 'ลูกค้ารับสินค้าครบถ้วน',
                icon: PackageCheck,
              },
            ];

            return (
              <article
                key={order.orderId}
                className={`rounded-xl border bg-[#152A42] p-6 transition-shadow sm:p-8 ${
                  isCancelled
                    ? 'border-[#EF4444]/65'
                    : isHighlighted
                      ? 'border-[#00E5FF] shadow-[0_0_32px_rgba(0,229,255,0.2)]'
                      : 'border-[#D6B45A]/80'
                }`}
              >
                {/* Top Order Header Row */}
                <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-mono-num font-display text-xl font-bold text-white sm:text-2xl">
                        คำสั่งซื้อ #{order.orderId}
                      </h2>

                      {isCancelled ? (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#EF4444]/60 bg-[#450A0A]/65 px-3 py-1 text-xs font-bold text-[#FCA5A5]">
                          <XCircle className="h-3.5 w-3.5" />
                          <span>ยกเลิกแล้ว</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#10B981]/70 bg-[#064E3B]/65 px-3 py-1 text-xs font-bold text-[#6EE7B7]">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                          <span>จ่ายเงินแล้ว</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#CBD5E1]">
                      <span>สั่งซื้อเมื่อ {order.createdAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>แจ้งชำระเงิน {order.paidAt}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#00E5FF]">
                        {getStageBadgeText(order)}
                      </span>
                    </div>
                  </div>

                  {/* Tracking Number Box */}
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-white/15 bg-[#0B192C] px-4 py-2.5 lg:justify-end">
                    <div>
                      <span className="block text-[11px] text-[#CBD5E1]">
                        {order.deliveryMethod === 'pickup'
                          ? 'รหัสรับสินค้าหน้าร้าน'
                          : 'เลขติดตามพัสดุ (Flash / Kerry)'}
                      </span>
                      <span className="font-mono-num text-sm font-bold text-[#D6B45A]">
                        {order.trackingNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyTracking(order.trackingNumber)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D6B45A]/50 px-2.5 py-1.5 text-xs font-semibold text-[#D6B45A] transition-colors hover:border-[#00E5FF] hover:text-[#00E5FF]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{copiedCode === order.trackingNumber ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                    </button>
                  </div>
                </div>

                {/* 4-Step Shipping Progress Timeline */}
                {!isCancelled ? (
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {steps.map((step, idx) => {
                      const Icon = step.icon;
                      const isDone = idx <= currentStageNum;
                      const isCurrent = idx === currentStageNum;

                      return (
                        <div
                          key={step.key}
                          className={`rounded-lg border p-4 transition-colors ${
                            isCurrent
                              ? 'border-[#00E5FF] bg-[#0B192C]'
                              : isDone
                                ? 'border-[#10B981]/55 bg-[#0B192C]/85'
                                : 'border-white/10 bg-[#0B192C]/45 opacity-70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`flex h-8 w-8 items-center justify-center rounded-md border ${
                                isCurrent
                                  ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                                  : isDone
                                    ? 'border-[#10B981]/70 bg-[#10B981]/15 text-[#34D399]'
                                    : 'border-white/15 bg-[#152A42] text-[#94A3B8]'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="font-mono-num text-[11px] font-bold text-[#94A3B8]">
                              ขั้นตอน {idx + 1}/4
                            </span>
                          </div>
                          <p className="mt-3 text-sm font-bold text-white">{step.label}</p>
                          <p className="mt-0.5 text-xs text-[#CBD5E1]">{step.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-6 rounded-lg border border-[#EF4444]/45 bg-[#450A0A]/40 p-4 text-sm text-[#FECACA]">
                    คำสั่งซื้อถูกยกเลิกเมื่อ <span className="font-mono-num">{order.cancelledAt}</span>
                    {order.cancelReason ? ` · เหตุผล: ${order.cancelReason}` : ''}
                  </div>
                )}

                {/* Expected Dispatch Schedule + Admin Sync Indicator */}
                {!isCancelled && (() => {
                  const effectiveSync = retryResults[order.orderId] || order.adminSync;
                  return (
                    <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
                      <div className="flex items-start gap-3 rounded-lg border border-[#00E5FF]/40 bg-[#0B192C] p-4 text-xs lg:col-span-7">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#00E5FF]" />
                        <div>
                          <p className="font-bold text-[#00E5FF]">
                            กำหนดการรอจัดส่ง (รอส่งเมื่อไหร่)
                          </p>
                          <p className="mt-1 leading-relaxed text-white">
                            {getExpectedDispatchSchedule(order)}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`flex flex-col justify-between gap-2 rounded-lg border p-4 text-xs lg:col-span-5 ${
                          effectiveSync?.synced
                            ? 'border-[#10B981]/50 bg-[#064E3B]/35 text-[#A7F3D0]'
                            : 'border-[#F59E0B]/60 bg-[#451A03]/40 text-[#FDE68A]'
                        }`}
                      >
                        {effectiveSync?.synced ? (
                          <div className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                            <div>
                              <p className="font-bold text-white">
                                ส่งข้อมูลเข้าเว็บแอดมินแล้ว
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#A7F3D0]">
                                admingpt-swart.vercel.app
                                {effectiveSync.syncedAt ? ` · ${effectiveSync.syncedAt}` : ''}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-start gap-2">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                              <div>
                                <p className="font-bold text-white">
                                  {effectiveSync
                                    ? 'ยังส่งเข้าเว็บแอดมินไม่สำเร็จ'
                                    : 'รอซิงค์เข้าเว็บแอดมิน'}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#FDE68A]">
                                  {effectiveSync?.error || 'กดปุ่มเพื่อส่งข้อมูลเข้า admingpt-swart.vercel.app'}
                                </p>
                              </div>
                            </div>
                            {onRetryAdminSync && (
                              <button
                                type="button"
                                disabled={retryingOrderId === order.orderId}
                                onClick={async () => {
                                  setRetryingOrderId(order.orderId);
                                  try {
                                    const res = await onRetryAdminSync(order);
                                    setRetryResults((prev) => ({
                                      ...prev,
                                      [order.orderId]: res,
                                    }));
                                  } finally {
                                    setRetryingOrderId(null);
                                  }
                                }}
                                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[#FBBF24] bg-[#78350F]/75 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#92400E] disabled:opacity-60"
                              >
                                <RefreshCw
                                  className={`h-3 w-3 ${retryingOrderId === order.orderId ? 'animate-spin' : ''}`}
                                />
                                <span>ส่งข้อมูล</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Entered Customer Info + Ordered Items */}
                <div className="mt-6 grid grid-cols-1 gap-6 border-t border-white/10 pt-6 lg:grid-cols-12">
                  {/* Customer & Delivery Data */}
                  <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#0B192C] p-5 text-sm lg:col-span-5">
                    <h3 className="text-xs font-bold tracking-wide text-[#D6B45A]">
                      ข้อมูลผู้รับและการจัดส่งที่กรอกไว้
                    </h3>
                    <div className="flex justify-between gap-3 pt-1">
                      <span className="text-[#CBD5E1]">ชื่อ-นามสกุล</span>
                      <span className="text-right font-semibold text-white">
                        {order.customerName}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#CBD5E1]">เบอร์โทรศัพท์</span>
                      <span className="font-mono-num text-white">{order.customerPhone}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-[#CBD5E1]">รูปแบบรับสินค้า</span>
                      <span className="text-right text-white">
                        {order.deliveryMethod === 'pickup'
                          ? 'รับหน้าร้านฟรีที่โรงเรียน'
                          : 'จัดส่งด่วนทั่วประเทศไทย'}
                      </span>
                    </div>
                    <div className="border-t border-white/10 pt-2">
                      <span className="block text-xs text-[#CBD5E1]">ที่อยู่ / จุดรับสินค้า</span>
                      <span className="mt-0.5 block text-sm text-white">{order.address}</span>
                    </div>
                    <div className="flex justify-between gap-3 border-t border-white/10 pt-2">
                      <span className="text-[#CBD5E1]">วิธีชำระเงิน</span>
                      <span className="text-white">
                        {order.paymentMethod === 'promptpay'
                          ? 'PromptPay QR'
                          : STORE_CONTACT.bankName}
                      </span>
                    </div>
                  </div>

                  {/* Items & Timeline Log */}
                  <div className="flex flex-col justify-between gap-4 lg:col-span-7">
                    <div className="rounded-lg border border-white/10 bg-[#0B192C] p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold tracking-wide text-[#D6B45A]">
                          ประวัติรายการสินค้าที่สั่งซื้อ ({order.items.reduce((s, i) => s + i.quantity, 0)} ชิ้น)
                        </h3>
                        <span className="font-mono-num text-base font-bold text-[#D6B45A]">
                          ยอดสุทธิ ฿{formatThb(order.total)}
                        </span>
                      </div>

                      <ul className="mt-3 space-y-2.5">
                        {order.items.map((item) => (
                          <li
                            key={item.product.id}
                            className="flex items-center justify-between gap-3 border-b border-white/5 pb-2.5 last:border-b-0 last:pb-0"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="h-11 w-12 shrink-0 overflow-hidden rounded border border-[#D6B45A]/35">
                                <ProductVisual
                                  src={item.product.image}
                                  alt={item.product.name}
                                  category={item.product.category}
                                  loading="eager"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-white">
                                  {item.product.name}
                                </p>
                                <p className="font-mono-num text-xs text-[#CBD5E1]">
                                  จำนวน {item.quantity} × ฿{formatThb(item.product.price)}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono-num shrink-0 text-sm font-semibold text-white">
                              ฿{formatThb(item.product.price * item.quantity)}
                            </span>
                          </li>
                        ))}
                        {order.freeGiftName && (
                          <li className="flex justify-between text-xs text-[#00E5FF]">
                            <span>{order.freeGiftName}</span>
                            <span className="font-mono-num font-semibold">ฟรี</span>
                          </li>
                        )}
                      </ul>

                      <div className="mt-3 space-y-1 border-t border-white/10 pt-3 text-xs text-[#CBD5E1]">
                        {order.bundleDiscount > 0 && (
                          <div className="flex justify-between text-[#00E5FF]">
                            <span>ส่วนลด Bundle 15%</span>
                            <span className="font-mono-num">-฿{formatThb(order.bundleDiscount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span>ค่าจัดส่ง</span>
                          <span className="font-mono-num">
                            {order.shippingFee === 0 ? 'ฟรี' : `฿${formatThb(order.shippingFee)}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Timeline Log & Action Controls */}
                    <div className="flex flex-col justify-between gap-4 rounded-lg border border-white/10 bg-[#0B192C] p-5 sm:flex-row sm:items-end">
                      <div className="space-y-1.5 text-xs">
                        <p className="flex items-center gap-1.5 font-bold text-[#00E5FF]">
                          <Clock className="h-3.5 w-3.5" />
                          <span>บันทึกสถานะล่าสุด</span>
                        </p>
                        {order.statusHistory.slice(-2).map((entry, i) => (
                          <p key={`${entry.label}-${i}`} className="text-[#CBD5E1]">
                            <strong className="text-white">{entry.label}</strong>{' '}
                            <span className="font-mono-num text-[11px] text-[#94A3B8]">
                              ({entry.time})
                            </span>{' '}
                            — {entry.detail}
                          </p>
                        ))}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={downloadingPdfOrderId === order.orderId}
                          onClick={() => void handleDownloadOrderPdf(order)}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D6B45A]/70 bg-[#152A42] px-3.5 py-2 text-xs font-semibold text-[#D6B45A] transition-colors hover:bg-[#D6B45A] hover:text-[#0B192C] disabled:opacity-60"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>
                            {downloadingPdfOrderId === order.orderId
                              ? 'กำลังสร้าง PDF...'
                              : 'ใบเสร็จ PDF'}
                          </span>
                        </button>

                        {!isCancelled && order.shippingStage !== 'delivered' && (
                          <button
                            type="button"
                            onClick={() => void handleAdvanceClick(order.orderId)}
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#00E5FF]/70 bg-[#152A42] px-3.5 py-2 text-xs font-semibold text-[#00E5FF] transition-colors hover:bg-[#00E5FF] hover:text-[#0B192C]"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            <span>
                              {order.shippingStage === 'preparing'
                                ? order.deliveryMethod === 'pickup'
                                  ? 'อัปเดต: พร้อมรับหน้าร้าน'
                                  : 'อัปเดต: ส่งมอบขนส่งแล้ว'
                                : order.deliveryMethod === 'pickup'
                                  ? 'อัปเดต: รับสินค้าเรียบร้อย'
                                  : 'อัปเดต: จัดส่งสำเร็จ'}
                            </span>
                          </button>
                        )}

                        {!isCancelled && order.shippingStage === 'preparing' && (
                          <button
                            type="button"
                            onClick={() => setCancelTargetOrder(order)}
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#EF4444]/65 bg-[#450A0A]/50 px-3.5 py-2 text-xs font-semibold text-[#FCA5A5] transition-colors hover:border-[#EF4444] hover:text-white"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>ยกเลิกคำสั่งซื้อ</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {pdfRenderOrder && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 -left-[12000px] z-[-1] opacity-100"
        >
          <ReceiptPdfDocument ref={trackingPdfRef} order={pdfRenderOrder} />
        </div>
      )}

      {cancelTargetOrder && (
        <CancelOrderModal
          isOpen={true}
          mode="confirmed"
          orderId={cancelTargetOrder.orderId}
          itemCount={cancelTargetOrder.items.reduce((s, i) => s + i.quantity, 0)}
          totalAmount={cancelTargetOrder.total}
          onClose={() => setCancelTargetOrder(null)}
          onConfirmCancel={({ reason }) => {
            void handleCancelConfirm(cancelTargetOrder.orderId, reason);
          }}
        />
      )}
    </div>
  );
};
