import React from 'react';
import { STORE_ASSETS } from '../data/catalog';
import { OrderReceipt } from '../types';
import { numberToThaiBahtText } from '../utils/receiptPdf';

interface ReceiptPdfDocumentProps {
  order: OrderReceipt;
  receiptNumberOverride?: string;
  receiptDateOverride?: string;
  notesOverride?: string;
}

const formatDecimalThb = (amount: number): string =>
  amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const getThaiLongDate = (order: OrderReceipt): string => {
  try {
    return new Date().toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return order.createdAt;
  }
};

const getDispatchNoteForReceipt = (order: OrderReceipt): string => {
  if (order.status === 'cancelled' || order.shippingStage === 'cancelled') {
    return `ยกเลิกคำสั่งซื้อแล้ว${order.cancelReason ? ` (${order.cancelReason})` : ''}`;
  }
  if (order.deliveryMethod === 'pickup') {
    return 'รอจัดเตรียมสินค้าเพื่อรับหน้าร้าน (ตัดรอบ 15:00 น. รับได้ภายในวันเดียวกัน)';
  }
  return 'รอตัดรอบจัดส่งทุกวันเวลา 15:00 น. (แจ้งโอนก่อน 15:00 น. ส่งออกภายในวันเดียว / หลัง 15:00 น. ส่งวันถัดไป)';
};

export const ReceiptPdfDocument = React.forwardRef<HTMLDivElement, ReceiptPdfDocumentProps>(
  ({ order, receiptNumberOverride, receiptDateOverride, notesOverride }, ref) => {
    const isCancelled = order.status === 'cancelled' || order.shippingStage === 'cancelled';
    const receiptNumber = receiptNumberOverride || `RCP-${order.orderId}`;
    const receiptDate = receiptDateOverride || getThaiLongDate(order);
    const beforeVat = Number((order.total / 1.07).toFixed(2));
    const vatAmount = Number((order.total - beforeVat).toFixed(2));
    const bahtText = numberToThaiBahtText(order.total);
    const shippingLabel =
      order.deliveryMethod === 'pickup'
        ? 'รับสินค้าที่หน้าร้าน (วิทยาลัยอาชีวศึกษาเอเซีย · ตัดรอบ 15:00 น.)'
        : 'จัดส่งพัสดุ (Flash / Kerry · ตัดรอบ 15:00 น.)';
    const paymentLabel =
      order.paymentMethod === 'promptpay' ? 'PromptPay QR' : 'โอนผ่านธนาคารกสิกรไทย';

    return (
      <div
        ref={ref}
        className="flex h-[1123px] w-[794px] flex-col justify-between bg-white px-10 py-9 font-sans text-[#0F172A] select-none"
      >
        <div>
          {/* Top Header */}
          <div className="flex items-start justify-between gap-6 border-b-2 border-[#0F172A] pb-5">
            <div className="flex items-start gap-4">
              <img
                src={STORE_ASSETS.logo}
                alt="GEAR PRO STORE"
                crossOrigin="anonymous"
                className="h-16 w-16 shrink-0 rounded-lg border-2 border-[#D6B45A] object-cover"
              />
              <div className="space-y-0.5 text-[11px] leading-[1.45] text-[#475569]">
                <h2 className="font-display text-[22px] font-extrabold tracking-tight text-[#0F172A]">
                  GEAR PRO STORE
                </h2>
                <p className="font-medium text-[#334155]">
                  ศูนย์จำหน่ายอุปกรณ์เสริมคอมพิวเตอร์และเกมมิ่งเกียร์ของแท้ประกันศูนย์ไทย
                </p>
                <p>ที่ตั้ง: วิทยาลัยอาชีวศึกษาเอเซีย (ร้านอยู่ภายในโรงเรียน)</p>
                <p>เว็บไซต์: https://gg-six-sepia.vercel.app/</p>
                <p>
                  โทร: 02-987-6543, 089-456-7890 · LINE: @gearprostore · support@gearprostore.ac.th
                </p>
                <p className="font-medium text-[#334155]">
                  เลขประจำตัวผู้เสียภาษี: 0105566148921 (สำนักงานใหญ่)
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <div className="inline-block rounded-md bg-[#0F172A] px-4 py-1.5 text-[13px] font-bold tracking-wide text-white">
                ใบเสร็จรับเงิน / RECEIPT
              </div>
              <div className="mt-2.5 space-y-1 text-[11px] text-[#475569]">
                <p>
                  เลขที่ใบเสร็จ:{' '}
                  <strong className="font-mono text-[#0F172A]">{receiptNumber}</strong>
                </p>
                <p>
                  อ้างอิงคำสั่งซื้อ:{' '}
                  <strong className="font-mono text-[#0F172A]">{order.orderId}</strong>
                </p>
                <p>
                  รหัสติดตามสถานะ:{' '}
                  <strong className="font-mono text-[#0F172A]">{order.trackingNumber}</strong>
                </p>
                <p>
                  วันที่ออกใบเสร็จ:{' '}
                  <strong className="text-[#0F172A]">{receiptDate}</strong>
                </p>
                <p>
                  สถานะ:{' '}
                  <strong className={isCancelled ? 'text-[#DC2626]' : 'text-[#059669]'}>
                    {isCancelled ? 'ยกเลิกคำสั่งซื้อแล้ว' : 'ชำระเงินเรียบร้อยแล้ว'}
                  </strong>
                </p>
              </div>
            </div>
          </div>

          {/* 2-Column Customer & Delivery Information */}
          <div className="mt-5 grid grid-cols-12 gap-4">
            <div className="col-span-7 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <p className="text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
                ข้อมูลผู้ซื้อ / CUSTOMER INFORMATION
              </p>
              <p className="mt-1.5 text-[14px] font-bold text-[#0F172A]">
                {order.customerName}
              </p>
              <p className="mt-1 text-[11.5px] text-[#334155]">
                โทรศัพท์: <span className="font-mono">{order.customerPhone}</span> · ติดต่อ:{' '}
                <span className="font-mono">{order.customerPhone}</span>
              </p>
              <p className="mt-1 text-[11.5px] leading-[1.45] text-[#334155]">
                ที่อยู่จัดส่ง/รับสินค้า: {order.address}
              </p>
            </div>

            <div className="col-span-5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <p className="text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
                การชำระเงินและการจัดส่ง
              </p>
              <p className="mt-1.5 text-[13.5px] font-bold text-[#0F172A]">{paymentLabel}</p>
              <p className="mt-1 text-[11.5px] leading-[1.4] text-[#334155]">{shippingLabel}</p>
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                รอบเวลาสั่งซื้อ: <span className="font-mono text-[#334155]">{order.createdAt}</span>
              </p>
            </div>
          </div>

          {/* Product Line Items Table */}
          <div className="mt-5 overflow-hidden rounded-lg border border-[#CBD5E1]">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#0F172A] text-[11px] font-bold text-white">
                  <th className="w-12 px-3 py-2.5 text-center">ลำดับ</th>
                  <th className="px-3 py-2.5">รายการสินค้าและรายละเอียด (Product)</th>
                  <th className="w-16 px-3 py-2.5 text-center">จำนวน</th>
                  <th className="w-28 px-3 py-2.5 text-right">ราคา/หน่วย</th>
                  <th className="w-32 px-3 py-2.5 text-right">รวมเงิน (บาท)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[11.5px]">
                {order.items.map((item, idx) => (
                  <tr key={item.product.id} className="bg-white">
                    <td className="px-3 py-3 text-center font-mono text-[#475569]">
                      {idx + 1}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-bold text-[#0F172A]">{item.product.name}</p>
                      <p className="mt-0.5 text-[10px] text-[#64748B]">
                        SKU: {item.product.id}
                        {item.product.categoryLabelTh
                          ? ` · ${item.product.categoryLabelTh}`
                          : ''}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-center font-mono text-[#0F172A]">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[#334155]">
                      {formatDecimalThb(item.product.price)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-[#0F172A]">
                      {formatDecimalThb(item.product.price * item.quantity)}
                    </td>
                  </tr>
                ))}

                {order.freeGiftName && (
                  <tr className="bg-[#F8FAFC]">
                    <td className="px-3 py-2.5 text-center text-[10px] font-bold text-[#0284C7]">
                      ของแถม
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#0F172A]">{order.freeGiftName}</p>
                      <p className="text-[10px] text-[#64748B]">รายการสมนาคุณอัตโนมัติ</p>
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-[#0F172A]">1</td>
                    <td className="px-3 py-2.5 text-right font-mono text-[#64748B]">0.00</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[#059669]">ฟรี</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Thai Baht Text, Notes & Financial Summary */}
          <div className="mt-5 grid grid-cols-12 items-start gap-5">
            <div className="col-span-7 space-y-3">
              <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3">
                <p className="text-[10.5px] font-medium text-[#64748B]">
                  จำนวนเงินรวมทั้งสิ้น (ตัวอักษร)
                </p>
                <p className="mt-1 text-[13px] font-extrabold text-[#0F172A]">({bahtText})</p>
              </div>

              <div className="space-y-1.5 text-[10.5px] leading-[1.5] text-[#475569]">
                <p>
                  <strong className="text-[#0F172A]">หมายเหตุ:</strong>{' '}
                  {notesOverride ||
                    `รหัสติดตามพัสดุ: ${order.trackingNumber} · กำหนดจัดส่ง: ${getDispatchNoteForReceipt(order)} · แจ้งโอนเมื่อ: ${order.paidAt}`}
                </p>
                <p>• สินค้าทุกชิ้นเป็นของแท้ 100% รับประกันศูนย์ไทยตามเงื่อนไขผู้ผลิต</p>
                <p>• โปรดเก็บใบเสร็จฉบับนี้ไว้เป็นหลักฐานสำหรับใช้สิทธิ์รับประกันหรือเคลมสินค้า</p>
              </div>
            </div>

            <div className="col-span-5 overflow-hidden rounded-lg border border-[#CBD5E1] bg-white">
              <div className="space-y-2 px-4 py-3 text-[11.5px]">
                <div className="flex justify-between gap-2 text-[#334155]">
                  <span>รวมเป็นเงิน (Subtotal)</span>
                  <span className="font-mono font-semibold text-[#0F172A]">
                    ฿{formatDecimalThb(order.subtotal)}
                  </span>
                </div>

                {order.bundleDiscount > 0 && (
                  <div className="flex justify-between gap-2 text-[#B45309]">
                    <span>ส่วนลด Bundle 15%</span>
                    <span className="font-mono font-semibold">
                      -฿{formatDecimalThb(order.bundleDiscount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between gap-2 text-[#334155]">
                  <span>ค่าจัดส่งสินค้า</span>
                  <span className="font-mono font-semibold text-[#0F172A]">
                    {order.shippingFee === 0
                      ? 'ฟรี (฿0.00)'
                      : `฿${formatDecimalThb(order.shippingFee)}`}
                  </span>
                </div>

                <div className="border-t border-[#E2E8F0] pt-2 text-[11px] text-[#64748B]">
                  <div className="flex justify-between gap-2">
                    <span>มูลค่าสินค้าก่อนภาษี</span>
                    <span className="font-mono">฿{formatDecimalThb(beforeVat)}</span>
                  </div>
                  <div className="mt-1 flex justify-between gap-2">
                    <span>ภาษีมูลค่าเพิ่ม 7% (รวมในราคาแล้ว)</span>
                    <span className="font-mono">฿{formatDecimalThb(vatAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between bg-[#0F172A] px-4 py-3 text-white">
                <span className="text-[12.5px] font-bold">ยอดชำระสุทธิ</span>
                <span className="font-mono text-[15px] font-extrabold text-white">
                  ฿{formatDecimalThb(order.total)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Signature Footer & Store Line */}
        <div>
          <div className="grid grid-cols-2 gap-10 pb-5 text-center text-[11px]">
            <div>
              <div className="mx-auto h-10 w-56 border-b border-dashed border-[#94A3B8]" />
              <p className="mt-2 font-semibold text-[#0F172A]">
                ผู้รับสินค้า / Customer Signature
              </p>
              <p className="mt-0.5 text-[10.5px] text-[#64748B]">
                วันที่ ........../........../..........
              </p>
            </div>

            <div>
              <div className="mx-auto flex h-10 w-56 items-end justify-center border-b border-dashed border-[#94A3B8] pb-1 font-semibold text-[#0F172A]">
                นภัสสร เจริญสุข
              </div>
              <p className="mt-2 font-semibold text-[#0F172A]">
                ผู้มีอำนาจลงนาม / ผู้รับเงิน (GEAR PRO STORE)
              </p>
              <p className="mt-0.5 text-[10.5px] text-[#64748B]">วันที่ {receiptDate}</p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#CBD5E1] pt-3 text-[10px] text-[#64748B]">
            <span>GEAR PRO STORE · วิทยาลัยอาชีวศึกษาเอเซีย (ร้านอยู่ภายในโรงเรียน)</span>
            <span>https://gg-six-sepia.vercel.app/</span>
          </div>
        </div>
      </div>
    );
  }
);

ReceiptPdfDocument.displayName = 'ReceiptPdfDocument';
