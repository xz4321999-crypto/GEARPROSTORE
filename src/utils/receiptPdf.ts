import { toJpeg, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

const THAI_NUMBERS = [
  'ศูนย์',
  'หนึ่ง',
  'สอง',
  'สาม',
  'สี่',
  'ห้า',
  'หก',
  'เจ็ด',
  'แปด',
  'เก้า',
];
const THAI_POSITIONS = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];

function convertIntegerGroupToThai(numStr: string): string {
  let result = '';
  const len = numStr.length;
  for (let i = 0; i < len; i++) {
    const digit = Number(numStr[i]);
    const pos = len - i - 1;
    if (digit === 0) continue;

    if (pos === 0 && digit === 1 && len > 1) {
      result += 'เอ็ด';
    } else if (pos === 1 && digit === 2) {
      result += 'ยี่';
    } else if (pos === 1 && digit === 1) {
      // Omit 'หนึ่ง' before 'สิบ'
    } else {
      result += THAI_NUMBERS[digit];
    }

    result += THAI_POSITIONS[pos] || '';
  }
  return result;
}

export function numberToThaiBahtText(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) return 'ศูนย์บาทถ้วน';
  const fixed = amount.toFixed(2);
  const [intPartRaw, decPartRaw] = fixed.split('.');
  const intNum = Number(intPartRaw);
  const decNum = Number(decPartRaw);

  if (intNum === 0 && decNum === 0) {
    return 'ศูนย์บาทถ้วน';
  }

  let bahtText = '';
  if (intNum > 0) {
    const groups: string[] = [];
    let remaining = intPartRaw;
    while (remaining.length > 6) {
      groups.unshift(remaining.slice(-6));
      remaining = remaining.slice(0, -6);
    }
    if (remaining.length > 0) {
      groups.unshift(remaining);
    }
    bahtText = groups
      .map((grp, idx) => {
        const text = convertIntegerGroupToThai(grp);
        const suffix = idx < groups.length - 1 ? 'ล้าน' : '';
        return text ? text + suffix : '';
      })
      .join('');
    bahtText += 'บาท';
  }

  if (decNum === 0) {
    return `${bahtText}ถ้วน`;
  }

  const satangText = convertIntegerGroupToThai(decPartRaw);
  return `${bahtText}${satangText}สตางค์`;
}

export interface GeneratedReceiptPdf {
  fileName: string;
  mimeType: 'application/pdf';
  dataUri: string;
  base64: string;
  blob: Blob;
  sizeBytes: number;
}

export async function generateReceiptPdfFromElement(
  element: HTMLElement,
  fileName: string
): Promise<GeneratedReceiptPdf> {
  let dataUrl: string;
  let format: 'JPEG' | 'PNG' = 'JPEG';

  try {
    dataUrl = await toJpeg(element, {
      pixelRatio: 1.75,
      quality: 0.9,
      backgroundColor: '#ffffff',
      cacheBust: true,
    });
  } catch {
    try {
      dataUrl = await toJpeg(element, {
        pixelRatio: 1.6,
        quality: 0.88,
        backgroundColor: '#ffffff',
        skipFonts: true,
      });
    } catch {
      format = 'PNG';
      dataUrl = await toPng(element, {
        pixelRatio: 1.5,
        backgroundColor: '#ffffff',
        skipFonts: true,
      });
    }
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.addImage(dataUrl, format, 0, 0, 210, 297, undefined, 'FAST');

  const blob = pdf.output('blob');
  const rawOutputUri = pdf.output('datauristring');
  const commaIdx = rawOutputUri.indexOf(',');
  const base64 = commaIdx >= 0 ? rawOutputUri.slice(commaIdx + 1) : '';
  const dataUri = `data:application/pdf;base64,${base64}`;

  return {
    fileName,
    mimeType: 'application/pdf',
    dataUri,
    base64,
    blob,
    sizeBytes: blob.size,
  };
}

export function downloadReceiptPdfBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 15000);
}
