import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import { FetchedReceiptPayload, OrderReceipt } from '../types';
import { ReceiptPdfDocument } from './ReceiptPdfDocument';
import { downloadReceiptPdfBlob, generateReceiptPdfFromElement } from '../utils/receiptPdf';

interface ReceiptViewerModalProps {
  order: OrderReceipt | null;
  onFetchReceipt: (order: OrderReceipt) => Promise<FetchedReceiptPayload>;
  onClose: () => void;
}

function base64ToPdfBlob(base64: string): Blob {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: 'application/pdf' });
}

export const ReceiptViewerModal: React.FC<ReceiptViewerModalProps> = ({
  order,
  onFetchReceipt,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetched, setFetched] = useState<FetchedReceiptPayload | null>(null);
  const [savingPdf, setSavingPdf] = useState(false);
  const docRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!order) {
      setFetched(null);
      setFetchError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setFetchError(null);
    setFetched({
      source: 'store-order',
      sourceLabel: 'กำลังเชื่อมต่อ admingpt-swart.vercel.app...',
      receiptNumber: `RCP-${order.orderId}`,
      order,
    });

    onFetchReceipt(order)
      .then((payload) => {
        if (!cancelled) {
          setFetched(payload);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchError(
            err instanceof Error
              ? err.message
              : 'ไม่สามารถดึงใบเสร็จล่าสุดจากเว็บแอดมินได้ แสดงข้อมูลจากคำสั่งซื้อหน้าร้านแทน'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [order, onFetchReceipt]);

  useEffect(() => {
    if (!order) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [order, onClose]);

  if (!order) return null;

  const activeOrder = fetched?.order || order;
  const activeReceiptNo = fetched?.receiptNumber || `RCP-${order.orderId}`;

  const handleSavePdf = async () => {
    if (savingPdf) return;
    setSavingPdf(true);
    try {
      if (fetched?.adminPdfBase64) {
        const blob = base64ToPdfBlob(fetched.adminPdfBase64);
        downloadReceiptPdfBlob(
          blob,
          fetched.adminPdfFileName || `GEARPRO-Receipt-${activeReceiptNo}.pdf`
        );
        return;
      }
      if (!docRef.current) return;
      const pdf = await generateReceiptPdfFromElement(
        docRef.current,
        `GEARPRO-Receipt-${activeReceiptNo}.pdf`
      );
      downloadReceiptPdfBlob(pdf.blob, pdf.fileName);
    } finally {
      setSavingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060E1A]/85 p-3 backdrop-blur-sm sm:p-6 print:static print:bg-white print:p-0"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#D6B45A]/75 bg-[#0E1E33] shadow-2xl print:max-h-none print:max-w-none print:border-none print:bg-white print:shadow-none">
        {/* Modal Toolbar (hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#152A42] px-5 py-3.5 print:hidden">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D6B45A]/60 bg-[#0B192C] text-[#D6B45A]">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="receipt-modal-title"
                className="font-display text-sm font-bold text-white sm:text-base"
              >
                ใบเสร็จรับเงิน ({activeReceiptNo})
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
                {loading ? (
                  <span className="inline-flex items-center gap-1.5 text-[#00E5FF]">
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    <span>กำลังดึงใบเสร็จจากเว็บแอดมิน...</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#6EE7B7]">
                    <CheckCircle2 className="h-3 w-3 text-[#10B981]" />
                    <span>{fetched?.sourceLabel || 'พร้อมพิมพ์หรือเซฟเป็น PDF'}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#00E5FF]/65 bg-[#0B192C] px-3.5 py-1.5 text-xs font-semibold text-[#00E5FF] transition-colors hover:bg-[#00E5FF] hover:text-[#0B192C]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>พิมพ์ใบเสร็จ</span>
            </button>

            <button
              type="button"
              disabled={savingPdf || loading}
              onClick={() => void handleSavePdf()}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D6B45A] bg-[#D6B45A] px-3.5 py-1.5 text-xs font-bold text-[#0B192C] transition-all hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{savingPdf ? 'กำลังสร้าง PDF...' : 'เซฟเป็น PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างใบเสร็จรับเงิน"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-[#0B192C] text-[#CBD5E1] transition-colors hover:border-white/40 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {fetchError && (
          <div className="border-b border-[#F59E0B]/40 bg-[#451A03]/60 px-5 py-2 text-xs text-[#FDE68A] print:hidden">
            {fetchError}
          </div>
        )}

        {/* Scrollable A4 Receipt Document */}
        <div className="flex-1 overflow-auto bg-[#081220] p-4 sm:p-6 print:overflow-visible print:bg-white print:p-0">
          <div className="receipt-print-root mx-auto w-[794px] overflow-hidden rounded-lg bg-white shadow-2xl print:rounded-none print:shadow-none">
            <ReceiptPdfDocument
              ref={docRef}
              order={activeOrder}
              receiptNumberOverride={fetched?.receiptNumber}
              receiptDateOverride={fetched?.receiptDate}
              notesOverride={fetched?.notes}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
