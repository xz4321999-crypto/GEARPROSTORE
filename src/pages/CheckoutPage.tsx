import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Eye,
  Gift,
  ImagePlus,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  QrCode,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { PRODUCTS, STORE_ASSETS, STORE_CONTACT } from '../data/catalog';
import {
  AdminSyncStatus,
  CartItem,
  CreateOrderPayload,
  OrderReceipt,
  PageId,
  Product,
} from '../types';
import {
  calculateCartSummary,
  formatThb,
  generatePromptPayPayload,
} from '../utils/promotions';
import { CancelOrderModal } from '../components/CancelOrderModal';
import { ProductVisual, StoreImage } from '../components/ProductVisual';
import { ReceiptPdfDocument } from '../components/ReceiptPdfDocument';
import { ReceiptPreviewModal } from '../components/ReceiptPreviewModal';
import {
  downloadReceiptPdfBlob,
  GeneratedReceiptPdf,
  generateReceiptPdfFromElement,
} from '../utils/receiptPdf';

interface CheckoutPageProps {
  cart: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onClearCart: () => void;
  onNavigate: (page: PageId) => void;
  onSubmitOrder: (payload: CreateOrderPayload) => Promise<OrderReceipt>;
  onRetryAdminSync?: (
    order: OrderReceipt,
    pdfAttachment?: { base64: string; fileName: string }
  ) => Promise<AdminSyncStatus>;
  onCancelOrder: (orderId: string, reason: string) => Promise<void> | void;
  onViewTracking: (orderId: string) => void;
}

async function compressSlipImageFile(
  file: File
): Promise<{ dataUrl: string; fileName: string }> {
  if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
    throw new Error('กรุณาเลือกไฟล์รูปภาพสลิป (.jpg, .png หรือ .webp) เท่านั้น');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('ขนาดไฟล์สลิปใหญ่เกิน 8 MB กรุณาเลือกไฟล์ที่เล็กลง');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์สลิปได้'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('ไฟล์รูปภาพสลิปไม่ถูกต้อง'));
    image.src = rawDataUrl;
  });

  const maxDim = 920;
  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: rawDataUrl, fileName: file.name };
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  const compressedUrl = canvas.toDataURL('image/jpeg', 0.72);
  return { dataUrl: compressedUrl, fileName: file.name };
}

const AnimatedSuccessCheckmark: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
      {!prefersReducedMotion && (
        <>
          <motion.span
            aria-hidden="true"
            initial={{ scale: 0.75, opacity: 0.75 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ delay: 0.35, duration: 1.1, ease: 'easeOut' }}
            className="absolute inset-2 rounded-full border-2 border-[#10B981]"
          />
          <motion.span
            aria-hidden="true"
            animate={{ scale: [0.96, 1.06, 0.96], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#10B981]/25 via-[#00E5FF]/20 to-[#D6B45A]/20 blur-md"
          />
        </>
      )}

      <motion.svg
        viewBox="0 0 100 100"
        className="relative z-10 h-24 w-24 drop-shadow-[0_0_18px_rgba(16,185,129,0.5)]"
        aria-hidden="true"
        initial={prefersReducedMotion ? false : { scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <defs>
          <linearGradient id="gearpro-check-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="65%" stopColor="#00E5FF" />
            <stop offset="100%" stopColor="#D6B45A" />
          </linearGradient>
        </defs>

        <circle
          cx="50"
          cy="50"
          r="42"
          fill="#0B192C"
          stroke="rgba(16, 185, 129, 0.22)"
          strokeWidth="4"
        />

        <motion.circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="url(#gearpro-check-grad)"
          strokeWidth="4.5"
          strokeLinecap="round"
          initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />

        <motion.path
          d="M30 51.5 L44 65.5 L71 36.5"
          fill="none"
          stroke="#10B981"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={
            prefersReducedMotion
              ? { pathLength: 1, opacity: 1 }
              : { pathLength: 0, opacity: 0 }
          }
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.42, ease: 'easeOut' }}
        />
      </motion.svg>
    </div>
  );
};

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  cart,
  onUpdateQty,
  onRemoveItem,
  onAddToCart,
  onClearCart,
  onNavigate,
  onSubmitOrder,
  onRetryAdminSync,
  onCancelOrder,
  onViewTracking,
}) => {
  const [deliveryMethod, setDeliveryMethod] = useState<'shipping' | 'pickup'>('shipping');
  const [paymentMethod, setPaymentMethod] = useState<'promptpay' | 'bank-transfer'>('promptpay');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [qrSvgDataUrl, setQrSvgDataUrl] = useState<string>('');
  const [copiedBank, setCopiedBank] = useState(false);
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [transferConfirmedAt, setTransferConfirmedAt] = useState<string | null>(null);
  const [paymentSlipDataUrl, setPaymentSlipDataUrl] = useState<string | null>(null);
  const [paymentSlipFileName, setPaymentSlipFileName] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [previewReceiptOpen, setPreviewReceiptOpen] = useState(false);
  const [draftCancelledNotice, setDraftCancelledNotice] = useState<string | null>(null);
  const [cancelNowMs, setCancelNowMs] = useState<number>(() => Date.now());
  const [generatedPdf, setGeneratedPdf] = useState<GeneratedReceiptPdf | null>(null);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const pdfDocRef = useRef<HTMLDivElement>(null);
  const slipInputRef = useRef<HTMLInputElement>(null);
  const autoSyncedPdfOrderRef = useRef<string | null>(null);

  const summary = calculateCartSummary(cart, deliveryMethod);

  // Quick-pick bestsellers if user wants to add items right on Checkout page
  const quickPickProducts = PRODUCTS.filter((p) => p.isBestseller);

  // Generate real scannable EMVCo PromptPay QR code matching total THB
  useEffect(() => {
    const payload = generatePromptPayPayload(STORE_CONTACT.promptPayId, summary.total);
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0B192C',
        light: '#FFFFFF',
      },
    })
      .then((url) => setQrSvgDataUrl(url))
      .catch(() => setQrSvgDataUrl(''));
  }, [summary.total]);

  // Automatically generate binary A4 PDF receipt and push it to admingpt-swart.vercel.app when checkmark receipt renders
  useEffect(() => {
    if (!receipt || receipt.status === 'cancelled' || receipt.shippingStage === 'cancelled') {
      return;
    }
    if (autoSyncedPdfOrderRef.current === receipt.orderId) {
      return;
    }

    let cancelled = false;
    autoSyncedPdfOrderRef.current = receipt.orderId;
    setGeneratedPdf(null);
    setPdfGenerating(true);

    const timer = window.setTimeout(async () => {
      const targetEl = pdfDocRef.current;
      if (!targetEl || cancelled) {
        if (!cancelled) setPdfGenerating(false);
        return;
      }

      try {
        const pdf = await generateReceiptPdfFromElement(
          targetEl,
          `GEARPRO-Receipt-RCP-${receipt.orderId}.pdf`
        );
        if (cancelled) return;
        setGeneratedPdf(pdf);

        if (onRetryAdminSync) {
          const updatedSync = await onRetryAdminSync(receipt, {
            base64: pdf.base64,
            fileName: pdf.fileName,
          });
          if (!cancelled) {
            setReceipt((prev) =>
              prev && prev.orderId === receipt.orderId
                ? { ...prev, adminSync: updatedSync }
                : prev
            );
          }
        }
      } catch {
        // Non-blocking fallback: structured order JSON already synced
      } finally {
        if (!cancelled) {
          setPdfGenerating(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [receipt, onRetryAdminSync]);

  useEffect(() => {
    if (!receipt || (receipt.status !== 'cancelled' && receipt.shippingStage !== 'cancelled')) {
      return;
    }
    const cancelledAtMs =
      typeof receipt.cancelledAtMs === 'number' ? receipt.cancelledAtMs : Date.now();
    setCancelNowMs(Date.now());
    const remainingMs = Math.max(50, cancelledAtMs + 10_000 - Date.now());
    const tick = window.setInterval(() => {
      setCancelNowMs(Date.now());
    }, 1000);
    const clearTimer = window.setTimeout(() => {
      autoSyncedPdfOrderRef.current = null;
      setPreviewReceiptOpen(false);
      setReceipt(null);
    }, remainingMs);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(clearTimer);
    };
  }, [receipt]);

  useEffect(() => {
    if (!draftCancelledNotice) return;
    const timer = window.setTimeout(() => {
      setDraftCancelledNotice(null);
    }, 10_000);
    return () => window.clearTimeout(timer);
  }, [draftCancelledNotice]);

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText(STORE_CONTACT.bankAccountNumber);
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 1500);
  };

  const handleToggleTransferConfirmed = () => {
    setTransferConfirmed((prev) => {
      const next = !prev;
      setTransferConfirmedAt(next ? new Date().toLocaleString('th-TH') : null);
      return next;
    });
    if (formError) setFormError('');
  };

  const handleSlipFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    try {
      const compressed = await compressSlipImageFile(file);
      setPaymentSlipDataUrl(compressed.dataUrl);
      setPaymentSlipFileName(compressed.fileName);
      setTransferConfirmed(true);
      setTransferConfirmedAt((prev) => prev || new Date().toLocaleString('th-TH'));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'ไม่สามารถอัปโหลดไฟล์สลิปได้'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleRemoveSlip = () => {
    setPaymentSlipDataUrl(null);
    setPaymentSlipFileName(null);
  };

  const submitOrderRequest = async () => {
    if (isSubmitting) return;
    setFormError('');

    if (cart.length === 0) {
      setFormError('กรุณาเพิ่มสินค้าอย่างน้อย 1 รายการก่อนยืนยันคำสั่งซื้อ');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError('กรุณากรอกชื่อ-นามสกุล และเบอร์โทรศัพท์ติดต่อ');
      return;
    }
    if (deliveryMethod === 'shipping' && !address.trim()) {
      setFormError('กรุณากรอกที่อยู่สำหรับจัดส่งทั่วประเทศไทย');
      return;
    }
    if (!transferConfirmed && !paymentSlipDataUrl) {
      setFormError('กรุณากดปุ่ม "โอนเงินเรียบร้อยแล้ว" หรืออัปโหลดสลิปโอนเงินก่อนยืนยันคำสั่งซื้อ');
      return;
    }

    const paidAt = transferConfirmedAt ?? new Date().toLocaleString('th-TH');
    setIsSubmitting(true);
    try {
      const createdReceipt = await onSubmitOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryMethod,
        address:
          deliveryMethod === 'pickup'
            ? STORE_CONTACT.locationTh
            : address.trim(),
        ...(customerNote.trim() ? { customerNote: customerNote.trim() } : {}),
        paymentMethod,
        transferConfirmed: true,
        paidAt,
        ...(paymentSlipDataUrl ? { paymentSlipDataUrl } : {}),
        ...(paymentSlipFileName ? { paymentSlipFileName } : {}),
        items: [...cart],
        bundleDiscount: summary.bundleDiscount,
        freeGiftName: summary.freeGiftName,
      });

      setReceipt(createdReceipt);
      setDraftCancelledNotice(null);
      setCustomerNote('');
      setTransferConfirmed(false);
      setTransferConfirmedAt(null);
      setPaymentSlipDataUrl(null);
      setPaymentSlipFileName(null);
      onClearCart();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถส่งข้อมูลคำสั่งซื้อได้ กรุณาตรวจสอบการเชื่อมต่อและกดลองส่งใหม่อีกครั้ง'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitOrderRequest();
  };

  const handleConfirmCancelOrder = async ({
    reason,
    restoreToCart,
  }: {
    reason: string;
    restoreToCart: boolean;
  }) => {
    setCancelModalOpen(false);

    if (receipt) {
      try {
        await onCancelOrder(receipt.orderId, reason);
        if (restoreToCart) {
          receipt.items.forEach((item) => onAddToCart(item.product, item.quantity));
        }
        const nowMs = Date.now();
        const cancelledAt = new Date(nowMs).toLocaleString('th-TH');
        setReceipt({
          ...receipt,
          status: 'cancelled',
          paymentStatus: 'cancelled',
          shippingStage: 'cancelled',
          cancelledAt,
          cancelledAtMs: nowMs,
          cancelReason: reason,
        });
      } catch (err) {
        setFormError(
          err instanceof Error ? err.message : 'ไม่สามารถยกเลิกคำสั่งซื้อได้'
        );
      }
      return;
    }

    onClearCart();
    setCustomerName('');
    setCustomerPhone('');
    setAddress('');
    setTransferConfirmed(false);
    setTransferConfirmedAt(null);
    setPaymentSlipDataUrl(null);
    setPaymentSlipFileName(null);
    setFormError('');
    setDraftCancelledNotice(`ยกเลิกคำสั่งซื้อเรียบร้อยแล้ว (เหตุผล: ${reason})`);
  };

  if (receipt) {
    const isCancelled = receipt.status === 'cancelled';
    const receiptItemCount = receipt.items.reduce((sum, item) => sum + item.quantity, 0);

    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div
          className={`rounded-xl border bg-[#152A42] p-7 sm:p-10 ${
            isCancelled ? 'border-[#EF4444]/85' : 'border-[#10B981]/80 shadow-[0_0_40px_rgba(16,185,129,0.16)]'
          }`}
        >
          {isCancelled ? (
            <div className="flex items-center gap-3 text-[#F87171]">
              <XCircle className="h-9 w-9 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#F87171]">ORDER CANCELLED</p>
                <h1 className="font-display text-2xl font-bold text-white">
                  ยกเลิกคำสั่งซื้อเรียบร้อย #{receipt.orderId}
                </h1>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <AnimatedSuccessCheckmark />

              <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#10B981]/60 bg-[#064E3B]/55 px-4 py-1.5 text-sm font-bold text-[#6EE7B7]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                <span>สถานะการชำระเงิน: จ่ายเงินแล้ว</span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                ยืนยันคำสั่งซื้อสำเร็จ #{receipt.orderId}
              </h1>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#CBD5E1]">
                ขอบคุณคุณ <strong className="text-white">{receipt.customerName}</strong>{' '}
                ข้อมูลการสั่งซื้อและที่อยู่ทั้งหมดของคุณถูกส่งเข้าสู่หน้า{' '}
                <strong className="text-[#00E5FF]">สถานะการจัดส่ง</strong> เรียบร้อยแล้ว
              </p>
            </div>
          )}

          {isCancelled && (
            <div className="mt-4 rounded-lg border border-[#EF4444]/45 bg-[#450A0A]/40 p-4 text-sm text-[#FECACA]">
              <p>
                คำสั่งซื้อหมายเลข <strong className="font-mono-num text-white">#{receipt.orderId}</strong>{' '}
                ถูกยกเลิกเมื่อ <span className="font-mono-num">{receipt.cancelledAt}</span>
              </p>
              {receipt.cancelReason && (
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  เหตุผลในการยกเลิก: <span className="text-white">{receipt.cancelReason}</span>
                </p>
              )}
              <p className="mt-1.5 text-xs text-[#FCA5A5]">
                รายการนี้จะหายไปอัตโนมัติในอีก{' '}
                <span className="font-mono-num font-bold text-white">
                  {typeof receipt.cancelledAtMs === 'number'
                    ? Math.max(1, Math.ceil((receipt.cancelledAtMs + 10_000 - cancelNowMs) / 1000))
                    : 10}
                </span>{' '}
                วินาที
              </p>
            </div>
          )}

          {/* Dedicated off-screen A4 capture target for crisp PDF generation */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed top-0 -left-[12000px] z-[-1] opacity-100"
          >
            <ReceiptPdfDocument ref={pdfDocRef} order={receipt} />
          </div>

          <div className="mt-6 space-y-2.5 rounded-lg border border-[#D6B45A]/45 bg-[#0B192C] p-5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#CBD5E1]">สถานะคำสั่งซื้อ</span>
              <span
                className={`inline-flex items-center gap-1.5 font-bold ${
                  isCancelled ? 'text-[#F87171]' : 'text-[#34D399]'
                }`}
              >
                {isCancelled ? (
                  <>
                    <XCircle className="h-4 w-4" />
                    <span>ยกเลิกแล้ว</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>จ่ายเงินแล้ว · กำลังจัดเตรียมสินค้า</span>
                  </>
                )}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#CBD5E1]">รหัสติดตามสถานะ</span>
              <span className="font-mono-num font-bold text-[#00E5FF]">
                {receipt.trackingNumber}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#CBD5E1]">ผู้รับ / เบอร์โทร</span>
              <span className="text-right text-white">
                {receipt.customerName} (<span className="font-mono-num">{receipt.customerPhone}</span>)
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#CBD5E1]">วัน-เวลาแจ้งชำระเงิน</span>
              <span className="font-mono-num text-white">{receipt.paidAt}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#CBD5E1]">การจัดส่ง</span>
              <span className="text-right text-white">
                {receipt.deliveryMethod === 'pickup'
                  ? `รับฟรีที่โรงเรียน (${receipt.address})`
                  : `จัดส่งพัสดุทั่วไทย (${receipt.address})`}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#CBD5E1]">วิธีชำระเงิน</span>
              <span className="text-white">
                {receipt.paymentMethod === 'promptpay' ? 'PromptPay QR Code' : 'โอนผ่านธนาคารกสิกรไทย'}
              </span>
            </div>
          </div>

          <div className="mt-6 border-t border-white/10 pt-5">
            <h2 className="text-sm font-bold text-[#D6B45A]">รายการสินค้าในคำสั่งซื้อ</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {receipt.items.map((item) => (
                <li key={item.product.id} className="flex justify-between text-white">
                  <span>
                    {item.product.name} × {item.quantity}
                  </span>
                  <span className="font-mono-num">
                    ฿{formatThb(item.product.price * item.quantity)}
                  </span>
                </li>
              ))}
              {receipt.freeGiftName && (
                <li className="flex justify-between text-[#00E5FF]">
                  <span>{receipt.freeGiftName}</span>
                  <span className="font-mono-num">ฟรี</span>
                </li>
              )}
            </ul>

            <div className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
              {receipt.bundleDiscount > 0 && (
                <div className="flex justify-between text-[#00E5FF]">
                  <span>ส่วนลด Bundle 15%</span>
                  <span className="font-mono-num">-฿{formatThb(receipt.bundleDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#CBD5E1]">
                <span>ค่าจัดส่ง</span>
                <span className="font-mono-num">
                  {receipt.shippingFee === 0 ? 'ฟรี' : `฿${formatThb(receipt.shippingFee)}`}
                </span>
              </div>
              <div className="flex justify-between text-lg font-bold text-white">
                <span>ยอดสุทธิที่ชำระ</span>
                <span className="font-mono-num text-[#D6B45A]">฿{formatThb(receipt.total)}</span>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                disabled={pdfGenerating}
                onClick={async () => {
                  if (generatedPdf) {
                    downloadReceiptPdfBlob(generatedPdf.blob, generatedPdf.fileName);
                    return;
                  }
                  if (!pdfDocRef.current) return;
                  setPdfGenerating(true);
                  try {
                    const pdf = await generateReceiptPdfFromElement(
                      pdfDocRef.current,
                      `GEARPRO-Receipt-RCP-${receipt.orderId}.pdf`
                    );
                    setGeneratedPdf(pdf);
                    downloadReceiptPdfBlob(pdf.blob, pdf.fileName);
                  } finally {
                    setPdfGenerating(false);
                  }
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D6B45A] bg-[#D6B45A] px-6 py-2.5 text-sm font-bold text-[#0B192C] shadow-[0_0_20px_rgba(214,180,90,0.28)] transition-all hover:brightness-110 disabled:cursor-wait disabled:opacity-65"
              >
                <Download className="h-4 w-4" />
                <span>{pdfGenerating ? 'กำลังสร้างใบเสร็จ...' : 'ดาวน์โหลดใบเสร็จ'}</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewReceiptOpen(true)}
                aria-label="ดูใบเสร็จรับเงินโดยไม่ต้องดาวน์โหลด"
                title="ดูใบเสร็จรับเงิน"
                className="inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#00E5FF]/65 bg-[#0B192C] text-[#00E5FF] transition-all hover:border-[#00E5FF] hover:bg-[#00E5FF]/15 hover:text-white"
              >
                <Eye className="h-5 w-5" />
              </button>
            </div>

            {!isCancelled && (
              <button
                type="button"
                onClick={() => {
                  const orderId = receipt.orderId;
                  setReceipt(null);
                  onViewTracking(orderId);
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#00E5FF] bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#10B981] px-6 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(0,229,255,0.28)] transition-all hover:brightness-110"
              >
                <Truck className="h-4 w-4" />
                <span>ดูสถานะการจัดส่ง</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                onNavigate(PageId.Catalog);
              }}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#D6B45A] bg-gradient-to-r from-[#2196F3] to-[#D946EF] px-6 py-2.5 text-sm font-semibold text-white hover:brightness-110"
            >
              กลับไปหน้าสินค้าทั้งหมด
            </button>

            {isCancelled ? (
              <button
                type="button"
                onClick={() => {
                  receipt.items.forEach((item) => onAddToCart(item.product, item.quantity));
                  setReceipt(null);
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#00E5FF]/60 bg-[#0B192C] px-5 py-2.5 text-sm font-semibold text-[#00E5FF] transition-colors hover:border-[#00E5FF] hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
                <span>นำสินค้าชุดนี้กลับใส่ตะกร้า</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#EF4444]/75 bg-[#450A0A]/60 px-5 py-2.5 text-sm font-semibold text-[#FCA5A5] transition-colors hover:border-[#EF4444] hover:bg-[#7F1D1D] hover:text-white"
              >
                <XCircle className="h-4 w-4" />
                <span>ยกเลิกออเดอร์</span>
              </button>
            )}
          </div>
        </div>

        <ReceiptPreviewModal
          order={previewReceiptOpen ? receipt : null}
          onClose={() => setPreviewReceiptOpen(false)}
        />
        <CancelOrderModal
          isOpen={cancelModalOpen}
          mode="confirmed"
          orderId={receipt.orderId}
          itemCount={receiptItemCount}
          totalAmount={receipt.total}
          onClose={() => setCancelModalOpen(false)}
          onConfirmCancel={handleConfirmCancelOrder}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      {/* Checkout Header matching Brand & Theme */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D6B45A] bg-[#152A42] p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          <StoreImage
            src={STORE_ASSETS.logo}
            alt="GEAR PRO STORE"
            loading="eager"
            compact
            className="h-20 w-20 shrink-0 rounded-xl border-2 border-[#D6B45A] object-cover"
          />
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#D6B45A]">
              CHECKOUT &amp; ORDER SUMMARY · หน้าคำสั่งซื้อ
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              สรุปรายการสั่งซื้อและชำระเงิน
            </h1>
          </div>
        </div>
        <div className="text-xs text-[#CBD5E1] sm:text-right">
          <p className="font-semibold text-white">{STORE_CONTACT.cutoffTh}</p>
          <p className="mt-0.5">{STORE_CONTACT.locationTh}</p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Catalog Summary, Terms & Customer Form */}
        <div className="space-y-6 lg:col-span-7">
          {/* Accessory Order List */}
          <section className="rounded-xl border border-[#D6B45A] bg-[#152A42] p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#D6B45A]" />
                <h2 className="font-display text-lg font-bold text-white">
                  รายการอุปกรณ์ในคำสั่งซื้อ ({summary.totalItems} ชิ้น)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(PageId.Catalog)}
                className="text-xs font-semibold text-[#00E5FF] hover:underline"
              >
                + เลือกสินค้าเพิ่ม
              </button>
            </div>

            {draftCancelledNotice && (
              <div
                role="status"
                className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#EF4444]/60 bg-[#450A0A]/50 px-4 py-3 text-xs text-[#FECACA]"
              >
                <span className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 shrink-0 text-[#F87171]" />
                  <span>{draftCancelledNotice}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setDraftCancelledNotice(null)}
                  className="shrink-0 cursor-pointer text-[11px] font-semibold text-white/80 hover:text-white"
                >
                  ปิด
                </button>
              </div>
            )}

            {cart.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-white">ตะกร้าสินค้าของคุณยังว่างอยู่</p>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  กดเพิ่มอุปกรณ์ขายดีด้านล่าง หรือเลือกชมสินค้าทั้ง {PRODUCTS.length} รุ่น
                </p>

                <div className="mt-5 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                  {quickPickProducts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onAddToCart(item, 1)}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#D6B45A]/50 bg-[#0B192C] px-3.5 py-2.5 text-xs hover:border-[#00E5FF]"
                    >
                      <span className="truncate font-medium text-white">{item.name}</span>
                      <span className="font-mono-num shrink-0 font-bold text-[#D6B45A]">
                        + ฿{formatThb(item.price)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/10 bg-[#0B192C]/75 p-3.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="h-14 w-16 shrink-0 overflow-hidden rounded border border-[#D6B45A]/40">
                        <ProductVisual
                          src={item.product.image}
                          alt={item.product.name}
                          category={item.product.category}
                          loading="eager"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {item.product.name}
                        </p>
                        <p className="font-mono-num mt-0.5 text-xs text-[#CBD5E1]">
                          ราคาต่อชิ้น ฿{formatThb(item.product.price)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center rounded border border-[#D6B45A]/45 bg-[#152A42]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, -1)}
                          aria-label="ลดจำนวน"
                          className="inline-flex h-8 w-8 items-center justify-center text-[#CBD5E1] hover:text-white"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-mono-num w-7 text-center text-xs font-bold text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, 1)}
                          aria-label="เพิ่มจำนวน"
                          className="inline-flex h-8 w-8 items-center justify-center text-[#CBD5E1] hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-mono-num min-w-[4.5rem] text-right text-sm font-bold text-[#D6B45A]">
                        ฿{formatThb(item.product.price * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product.id)}
                        aria-label={`ลบ ${item.product.name}`}
                        className="p-1 text-[#CBD5E1] hover:text-[#D946EF]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Terms & Delivery */}
          <section className="rounded-xl border border-[#D6B45A] bg-[#152A42] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              เงื่อนไขการจัดส่งและพื้นที่ให้บริการ (Terms &amp; Delivery)
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-white/10 bg-[#0B192C]/70 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#D6B45A]">
                  <Truck className="h-4 w-4" />
                  <span>ค่าจัดส่งมาตรฐาน</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                  เหมาจ่าย <strong className="text-white">50 บาท</strong> ทั่วประเทศไทย
                  (ส่งฟรีเมื่อยอดซื้อครบ 2,500 บาท)
                </p>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#0B192C]/70 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
                  <MapPin className="h-4 w-4" />
                  <span>พื้นที่รับสินค้าฟรี</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                  รับสินค้าฟรีด้วยตนเองที่{' '}
                  <strong className="text-white">วิทยาลัยอาชีวศึกษาเอเซีย</strong> (ร้านอยู่ภายในโรงเรียน)
                </p>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#0B192C]/70 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#D946EF]">
                  <Clock className="h-4 w-4" />
                  <span>เวลาตัดรอบจัดส่ง</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                  ตัดรอบจัดส่งทุกวันเวลา <strong className="text-white">15:00 น.</strong>{' '}
                  แจ้งโอนก่อน 15:00 น. ส่งออกภายในวันเดียว
                </p>
              </div>
            </div>

            {/* Checkout Form */}
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#D6B45A]">
                  เลือกรูปแบบการรับสินค้า
                </label>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('shipping')}
                    className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-xs transition-all ${
                      deliveryMethod === 'shipping'
                        ? 'border-[#00E5FF] bg-[#0B192C] text-white'
                        : 'border-white/15 bg-[#0B192C]/50 text-[#CBD5E1]'
                    }`}
                  >
                    <div>
                      <p className="font-semibold">จัดส่งด่วนทั่วประเทศไทย</p>
                      <p className="mt-0.5 text-[11px] opacity-80">Flash / Kerry · ตัดรอบ 15:00 น.</p>
                    </div>
                    <span className="font-mono-num font-bold text-[#D6B45A]">
                      {summary.afterDiscountSubtotal >= 2500 ? 'ฟรี' : '฿50'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('pickup')}
                    className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-xs transition-all ${
                      deliveryMethod === 'pickup'
                        ? 'border-[#00E5FF] bg-[#0B192C] text-white'
                        : 'border-white/15 bg-[#0B192C]/50 text-[#CBD5E1]'
                    }`}
                  >
                    <div>
                      <p className="font-semibold">รับหน้าร้านฟรีที่โรงเรียน</p>
                      <p className="mt-0.5 text-[11px] opacity-80">วิทยาลัยอาชีวศึกษาเอเซีย</p>
                    </div>
                    <span className="font-mono-num font-bold text-[#00E5FF]">ฟรี ฿0</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cust-name" className="block text-xs font-medium text-[#CBD5E1]">
                    ชื่อ-นามสกุลผู้รับ *
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="เช่น นายสมชาย ใจดี"
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#D6B45A]/50 bg-[#0B192C] px-3.5 text-sm text-white placeholder-[#CBD5E1]/50 focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-medium text-[#CBD5E1]">
                    เบอร์โทรศัพท์ติดต่อ *
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="08X-XXX-XXXX"
                    className="font-mono-num mt-1.5 h-11 w-full rounded-lg border border-[#D6B45A]/50 bg-[#0B192C] px-3.5 text-sm text-white placeholder-[#CBD5E1]/50 focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              {deliveryMethod === 'shipping' && (
                <div>
                  <label htmlFor="cust-address" className="block text-xs font-medium text-[#CBD5E1]">
                    ที่อยู่จัดส่ง (บ้านเลขที่ ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษีย์) *
                  </label>
                  <textarea
                    id="cust-address"
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="กรอกที่อยู่สำหรับการจัดส่งพัสดุ..."
                    className="mt-1.5 w-full rounded-lg border border-[#D6B45A]/50 bg-[#0B192C] p-3.5 text-sm text-white placeholder-[#CBD5E1]/50 focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="cust-note" className="block text-xs font-medium text-[#CBD5E1]">
                  หมายเหตุถึงร้านค้า (ไม่บังคับ)
                </label>
                <input
                  id="cust-note"
                  type="text"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="เช่น ฝากไว้ที่ป้อมยาม / ขอห่อกันกระแทกเพิ่ม"
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#D6B45A]/40 bg-[#0B192C] px-3.5 text-sm text-white placeholder-[#CBD5E1]/50 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </form>
          </section>
        </div>

        {/* Right Column: Price Summary, PromptPay QR, Bank Transfer & Direct Contact */}
        <div className="space-y-6 lg:col-span-5">
          {/* Payment & Total Module */}
          <section className="rounded-xl border border-[#D6B45A] bg-[#152A42] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              สรุปยอดและช่องทางชำระเงิน
            </h2>

            <div className="mt-4 space-y-2.5 border-b border-white/10 pb-4 text-sm">
              <div className="flex justify-between text-[#CBD5E1]">
                <span>ราคาสินค้า ({summary.totalItems} ชิ้น)</span>
                <span className="font-mono-num">฿{formatThb(summary.subtotal)}</span>
              </div>

              {summary.bundleDiscount > 0 && (
                <div className="flex justify-between text-[#00E5FF]">
                  <span>ส่วนลด Bundle 15% ({summary.bundleCount} ชุด)</span>
                  <span className="font-mono-num">-฿{formatThb(summary.bundleDiscount)}</span>
                </div>
              )}

              {summary.freeGiftName && (
                <div className="flex items-start justify-between gap-2 text-xs text-[#00E5FF]">
                  <span className="flex items-center gap-1.5">
                    <Gift className="h-3.5 w-3.5 shrink-0" />
                    {summary.freeGiftName}
                  </span>
                  <span className="font-mono-num shrink-0 font-semibold">ฟรี</span>
                </div>
              )}

              <div className="flex justify-between text-[#CBD5E1]">
                <span>
                  ค่าจัดส่ง ({deliveryMethod === 'pickup' ? 'รับที่โรงเรียน' : 'จัดส่งทั่วไทย'})
                </span>
                <span className="font-mono-num">
                  {summary.shippingFee === 0 ? 'ฟรี' : `฿${formatThb(summary.shippingFee)}`}
                </span>
              </div>

              <div className="flex justify-between pt-2 text-lg font-bold text-white">
                <span>ยอดชำระสุทธิ</span>
                <span className="font-mono-num text-2xl text-[#D6B45A]">
                  ฿{formatThb(summary.total)}
                </span>
              </div>
            </div>

            {/* Payment Method Tabs */}
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-lg border border-white/10 bg-[#0B192C] p-1">
              <button
                type="button"
                onClick={() => setPaymentMethod('promptpay')}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors ${
                  paymentMethod === 'promptpay'
                    ? 'border border-[#D6B45A]/60 bg-[#152A42] text-[#D6B45A]'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                <QrCode className="h-4 w-4" />
                <span>PromptPay QR</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('bank-transfer')}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors ${
                  paymentMethod === 'bank-transfer'
                    ? 'border border-[#D6B45A]/60 bg-[#152A42] text-[#D6B45A]'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                <CreditCard className="h-4 w-4" />
                <span>โอนบัญชีธนาคาร</span>
              </button>
            </div>

            {/* PromptPay QR Code Card */}
            {paymentMethod === 'promptpay' ? (
              <div className="mt-4 flex flex-col items-center rounded-xl border border-[#D6B45A]/50 bg-white p-5 text-center text-[#0B192C]">
                <div className="w-full rounded-md bg-[#113F67] py-1.5 text-xs font-bold tracking-wider text-white">
                  THAI QR PAYMENT · PROMPTPAY
                </div>
                {qrSvgDataUrl ? (
                  <img
                    src={qrSvgDataUrl}
                    alt="PromptPay QR Code สำหรับชำระเงิน GEAR PRO STORE"
                    className="mt-3 h-44 w-44"
                  />
                ) : (
                  <div className="mt-3 flex h-44 w-44 items-center justify-center border border-slate-200 text-xs text-slate-500">
                    กำลังสร้าง QR...
                  </div>
                )}
                <p className="mt-2 text-xs font-bold text-[#0B192C]">
                  {STORE_CONTACT.bankAccountName}
                </p>
                <p className="font-mono-num text-xs text-slate-600">
                  PromptPay ID: {STORE_CONTACT.promptPayDisplay}
                </p>
                <p className="font-mono-num mt-1 text-sm font-bold text-[#113F67]">
                  ยอดชำระ ฿{formatThb(summary.total)}
                </p>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-[#D6B45A]/50 bg-[#0B192C] p-5">
                <p className="text-xs font-semibold text-[#D6B45A]">{STORE_CONTACT.bankName}</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {STORE_CONTACT.bankAccountName}
                </p>
                <div className="mt-3 flex items-center justify-between rounded-lg border border-white/10 bg-[#152A42] px-3.5 py-2.5">
                  <span className="font-mono-num text-base font-bold text-[#00E5FF]">
                    {STORE_CONTACT.bankAccountNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="inline-flex items-center gap-1 rounded border border-[#D6B45A]/60 px-2.5 py-1 text-xs font-semibold text-[#D6B45A] hover:bg-[#0B192C]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copiedBank ? 'คัดลอกแล้ว' : 'คัดลอกเลขบัญชี'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Explicit Transfer Confirmation Button OR Slip Upload */}
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={handleToggleTransferConfirmed}
                aria-pressed={transferConfirmed}
                className={`flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-all ${
                  transferConfirmed
                    ? 'border-[#10B981] bg-[#064E3B]/45 text-white shadow-[0_0_18px_rgba(16,185,129,0.22)]'
                    : 'border-[#00E5FF]/55 bg-[#0B192C] text-[#CBD5E1] hover:border-[#00E5FF] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <CheckCircle2
                    className={`h-5 w-5 shrink-0 ${
                      transferConfirmed ? 'text-[#34D399]' : 'text-[#00E5FF]'
                    }`}
                  />
                  <span>
                    <span className="block text-xs font-bold text-white">
                      {transferConfirmed
                        ? 'โอนเงินเรียบร้อยแล้ว (พร้อมยืนยันคำสั่งซื้อ)'
                        : 'โอนเงินเรียบร้อยแล้ว'}
                    </span>
                    <span className="block text-[11px] text-[#CBD5E1]">
                      {transferConfirmed && transferConfirmedAt
                        ? `บันทึกการโอนเมื่อ ${transferConfirmedAt}`
                        : 'เมื่อชำระเงินเสร็จแล้ว กดปุ่มนี้หรืออัปโหลดสลิปด้านล่าง'}
                    </span>
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded px-2.5 py-1 text-[11px] font-bold ${
                    transferConfirmed
                      ? 'bg-[#10B981]/25 text-[#6EE7B7]'
                      : 'border border-white/15 bg-[#152A42] text-[#00E5FF]'
                  }`}
                >
                  {transferConfirmed ? 'ยืนยันแล้ว' : 'กดแจ้งโอน'}
                </span>
              </button>

              <input
                ref={slipInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handleSlipFileChange(e)}
                className="hidden"
              />

              {paymentSlipDataUrl ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-[#10B981]/60 bg-[#0B192C] p-3 text-xs">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={paymentSlipDataUrl}
                      alt="ตัวอย่างสลิปโอนเงิน"
                      className="h-11 w-11 shrink-0 rounded border border-[#D6B45A]/50 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">
                        {paymentSlipFileName || 'แนบสลิปโอนเงินแล้ว'}
                      </p>
                      <p className="text-[11px] text-[#6EE7B7]">
                        แนบสลิปสำเร็จ · พร้อมส่งยืนยันการชำระเงิน
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveSlip}
                    aria-label="ลบไฟล์สลิป"
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded border border-white/15 text-[#CBD5E1] hover:border-[#EF4444] hover:text-[#FCA5A5]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => slipInputRef.current?.click()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#D6B45A]/55 bg-[#0B192C]/70 px-4 py-2.5 text-xs font-semibold text-[#D6B45A] transition-colors hover:border-[#00E5FF] hover:text-[#00E5FF]"
                >
                  <ImagePlus className="h-4 w-4 shrink-0" />
                  <span>อัปโหลดสลิปโอนเงิน (ไม่บังคับ · JPG/PNG/WEBP)</span>
                </button>
              )}
            </div>

            <div className="mt-3 space-y-2.5">
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#EF4444]/85 bg-[#450A0A]/55 p-3.5 text-xs text-[#FECACA]"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-white">ไม่สามารถยืนยันคำสั่งซื้อได้</p>
                      <p className="mt-0.5 leading-relaxed">{formError}</p>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => void submitOrderRequest()}
                        className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#F87171]/70 bg-[#7F1D1D]/70 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#991B1B] disabled:cursor-wait disabled:opacity-60"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>ลองส่งคำสั่งซื้อใหม่อีกครั้ง</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting}
                className={`inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-6 py-3 text-sm font-bold text-white transition-all hover:brightness-110 disabled:cursor-wait disabled:opacity-70 ${
                  transferConfirmed
                    ? 'border-[#10B981] bg-gradient-to-r from-[#059669] via-[#0EA5E9] to-[#2196F3] shadow-[0_0_20px_rgba(16,185,129,0.28)]'
                    : 'border-[#D6B45A] bg-gradient-to-r from-[#2196F3] to-[#D946EF]'
                }`}
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {isSubmitting
                    ? 'กำลังส่งข้อมูลคำสั่งซื้อ...'
                    : `ยืนยันคำสั่งซื้อ (฿${formatThb(summary.total)})`}
                </span>
              </button>

              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(true)}
                  className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#EF4444]/65 bg-[#0B192C]/85 px-5 py-2.5 text-xs font-bold text-[#FCA5A5] transition-colors hover:border-[#EF4444] hover:bg-[#450A0A]/70 hover:text-white"
                >
                  <XCircle className="h-4 w-4" />
                  <span>ยกเลิกออเดอร์</span>
                </button>
              )}
            </div>
          </section>

          {/* Direct Contact Links */}
          <section className="rounded-xl border border-[#D6B45A]/70 bg-[#152A42] p-6">
            <h3 className="font-display text-base font-bold text-white">
              แจ้งสลิปและสอบถามสถานะคำสั่งซื้อโดยตรง
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href="tel:0894567890"
                className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B192C] px-3.5 py-2.5 text-xs text-white hover:border-[#00E5FF]"
              >
                <Phone className="h-4 w-4 text-[#00E5FF]" />
                <span className="font-mono-num">089-456-7890</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate(PageId.Contact)}
                className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B192C] px-3.5 py-2.5 text-left text-xs text-white hover:border-[#D6B45A]"
              >
                <MessageCircle className="h-4 w-4 text-[#D6B45A]" />
                <span>LINE OA: {STORE_CONTACT.lineOa}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate(PageId.Contact)}
                className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B192C] px-3.5 py-2.5 text-left text-xs text-white hover:border-[#2196F3]"
              >
                <span className="font-bold text-[#2196F3]">FB</span>
                <span>{STORE_CONTACT.facebook}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate(PageId.Contact)}
                className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B192C] px-3.5 py-2.5 text-left text-xs text-white hover:border-[#D946EF]"
              >
                <span className="font-bold text-[#D946EF]">IG</span>
                <span>{STORE_CONTACT.instagram}</span>
              </button>
            </div>
          </section>
        </div>
      </div>
      <CancelOrderModal
        isOpen={cancelModalOpen}
        mode="draft"
        itemCount={summary.totalItems}
        totalAmount={summary.total}
        onClose={() => setCancelModalOpen(false)}
        onConfirmCancel={handleConfirmCancelOrder}
      />
    </div>
  );
};
