import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Eye, Loader2, X } from 'lucide-react';
import { OrderReceipt } from '../types';
import { ReceiptPdfDocument } from './ReceiptPdfDocument';
import {
  downloadReceiptPdfBlob,
  generateReceiptPdfFromElement,
} from '../utils/receiptPdf';

interface ReceiptPreviewModalProps {
  order: OrderReceipt | null;
  onClose: () => void;
}

export const ReceiptPreviewModal: React.FC<ReceiptPreviewModalProps> = ({
  order,
  onClose,
}) => {
  const [downloading, setDownloading] = useState(false);
  const modalDocRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [order, onClose]);

  if (!order || typeof document === 'undefined') return null;

  const handleDownload = async () => {
    if (!modalDocRef.current || downloading) return;
    setDownloading(true);
    try {
      const pdf = await generateReceiptPdfFromElement(
        modalDocRef.current,
        `GEARPRO-Receipt-RCP-${order.orderId}.pdf`
      );
      downloadReceiptPdfBlob(pdf.blob, pdf.fileName);
    } finally {
      setDownloading(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ดูใบเสร็จรับเงิน RCP-${order.orderId}`}
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#020611]/85 p-2.5 backdrop-blur-xl sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[94vh] w-full max-w-[920px] flex-col overflow-hidden rounded-2xl border border-[#D6B45A]/80 bg-[#0B192C] shadow-[0_32px_110px_rgba(0,0,0,0.88)]"
      >
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#D6B45A]/35 bg-[#152A42] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#00E5FF]/55 bg-[#0B192C] text-[#00E5FF]">
              <Eye className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-white sm:text-base">
                ใบเสร็จรับเงิน / ใบกำกับภาษีอย่างย่อ
              </p>
              <p className="font-mono-num text-[11px] text-[#CBD5E1] sm:text-xs">
                เลขที่ RCP-{order.orderId} · คำสั่งซื้อ #{order.orderId}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownload()}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D6B45A] bg-[#D6B45A] px-4 py-1.5 text-xs font-bold text-[#0B192C] transition-all hover:brightness-110 disabled:cursor-wait disabled:opacity-65"
            >
              {downloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>{downloading ? 'กำลังสร้าง...' : 'ดาวน์โหลด PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างดูใบเสร็จ"
              className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-[#0B192C] text-[#CBD5E1] transition-colors hover:border-[#00E5FF] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#050C17]/95 p-3 sm:p-6">
          <div className="mx-auto w-fit overflow-hidden rounded-lg shadow-[0_18px_60px_rgba(0,0,0,0.65)]">
            <ReceiptPdfDocument ref={modalDocRef} order={order} />
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
