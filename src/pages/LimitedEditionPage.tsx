import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Crown,
  Maximize2,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Aura01ModelViewer } from '../components/Aura01ModelViewer';
import { CyberMatModelViewer } from '../components/CyberMatModelViewer';
import { GoldCoreModelViewer } from '../components/GoldCoreModelViewer';
import {
  AURA01_BLUEPRINT_IMAGE,
  AURA01_DIMENSIONS,
  AURA01_HIGHLIGHTS,
  CYBER_MAT_BLUEPRINT_IMAGE,
  CYBER_MAT_DIMENSIONS,
  CYBER_MAT_HIGHLIGHTS,
  CYBER_MAT_PRODUCT,
  GOLD_CORE_BLUEPRINT_IMAGE,
  GOLD_CORE_DIMENSIONS,
  GOLD_CORE_HIGHLIGHTS,
  GOLD_CORE_PRODUCT,
  LIMITED_EDITION_PRODUCT,
} from '../data/limitedEdition';
import { PageId, Product } from '../types';
import { formatThb } from '../utils/promotions';

interface LimitedEditionPageProps {
  onAddToCart: (product: Product, quantity?: number) => void;
  onBuyNow: (product: Product) => void;
  onNavigate: (page: PageId) => void;
}

type EditionKey = 'aura01' | 'cybermat' | 'goldcore';

const EDITION_ORDER: EditionKey[] = ['aura01', 'cybermat', 'goldcore'];

const EDITION_META = {
  aura01: {
    id: 'aura01' as EditionKey,
    index: '01',
    shortTitle: 'AURA-01 คีย์บอร์ด & คีย์แคป',
    limitedCountLabel: 'ผลิตจำกัด 100 ชุดทั่วโลก',
    serialLabel: '001 / 100 ชุดทั่วโลก',
    heading: 'AURA-01 Limited Edition Artisan Keycap Set',
    intro:
      'โมเดล 3 มิติหมุนดูได้รอบตัว 360 องศา ถอดแบบจากพิมพ์เขียววิศวกรรมจริง ทั้งเคสอะลูมิเนียมบานพับทอง 95° คีย์แคปอาร์ติซานเรซินใสฝังเฟืองทอง 3D และสเปซบาร์ลายวงจร 6.25u',
    warrantyShort: 'ศูนย์ไทย 2 ปี + ใบรับรองแท้',
    blueprintTitle: 'AURA-01 Limited Edition · Technical Plan & Multi-Angle Specification',
    blueprintSub: 'LIMITED 100 UNITS WORLDWIDE · 001 / 100',
    blueprintAlt: 'แปลนพิมพ์เขียว AURA-01 Limited Edition Artisan Keycap Set',
    blueprintImage: AURA01_BLUEPRINT_IMAGE,
    product: LIMITED_EDITION_PRODUCT,
    highlights: AURA01_HIGHLIGHTS,
    dimensions: AURA01_DIMENSIONS,
  },
  cybermat: {
    id: 'cybermat' as EditionKey,
    index: '02',
    shortTitle: 'CYBER-MAT แผ่นรองเมาส์ RGB',
    limitedCountLabel: 'ผลิตจำกัด 150 ผืนทั่วโลก',
    serialLabel: '001 / 150 ผืนทั่วโลก',
    heading: 'CYBER-MAT Extended Gaming Desk Mat RGB',
    intro:
      'โมเดล 3 มิติหมุนได้รอบตัว 360 องศา ขนาด 900 × 400 × 4 มม. มุมโค้ง R=15 มม. ครบทั้งผิวผ้า Micro-Weave กันน้ำลายวงจรทอง-ฟ้า ขอบไฟ Dual-Zone RGB เย็บกันลุ่ย Overlock ฐานยางกันลื่นปั๊มโลโก้ และกล่องควบคุม USB-C',
    warrantyShort: 'ศูนย์ไทย 1 ปี + ใบรับรองแท้',
    blueprintTitle: 'CYBER-MAT Extended Gaming Desk Mat · Technical Plan & Engineering Spec',
    blueprintSub: 'LIMITED 150 UNITS WORLDWIDE · 900 × 400 × 4 MM · R=15MM',
    blueprintAlt: 'แปลนพิมพ์เขียว CYBER-MAT Extended Gaming Desk Mat RGB',
    blueprintImage: CYBER_MAT_BLUEPRINT_IMAGE,
    product: CYBER_MAT_PRODUCT,
    highlights: CYBER_MAT_HIGHLIGHTS,
    dimensions: CYBER_MAT_DIMENSIONS,
  },
  goldcore: {
    id: 'goldcore' as EditionKey,
    index: '03',
    shortTitle: 'GOLD-CORE สายเกลียว Aviator',
    limitedCountLabel: 'ผลิตจำกัด 80 เส้นทั่วโลก',
    serialLabel: 'No. 01 / 80 เส้นทั่วโลก',
    heading: 'GOLD-CORE Custom Coiled Aviator Cable',
    intro:
      'โมเดล 3 มิติหมุนได้รอบตัว 360 องศา สายเกลียวยาว 150 มม. คู่หัวต่อ GX16 4-Pin ชุบทอง #D6B45A แกะสลักเลเซอร์ โครงสร้าง 4 ชั้นหุ้ม Techflex สีดำเผยประกายฟ้า-ม่วง พร้อมหัว USB-C / USB-A ทองและกล่องเหล็กสะสม',
    warrantyShort: 'ศูนย์ไทย 2 ปี + กล่องสะสม & ใบแท้',
    blueprintTitle: 'GOLD-CORE Custom Coiled Aviator Cable · Technical Plan & Multi-Angle Spec',
    blueprintSub: 'LIMITED 80 UNITS WORLDWIDE · No. 01/80 · 4-PIN GX16 · 24AWG COPPER',
    blueprintAlt: 'แปลนพิมพ์เขียว GOLD-CORE Custom Coiled Aviator Cable',
    blueprintImage: GOLD_CORE_BLUEPRINT_IMAGE,
    product: GOLD_CORE_PRODUCT,
    highlights: GOLD_CORE_HIGHLIGHTS,
    dimensions: GOLD_CORE_DIMENSIONS,
  },
};

export const LimitedEditionPage: React.FC<LimitedEditionPageProps> = ({
  onAddToCart,
  onBuyNow,
  onNavigate,
}) => {
  const [selectedEdition, setSelectedEdition] = useState<EditionKey>('goldcore');
  const [blueprintOpen, setBlueprintOpen] = useState(false);

  const active = EDITION_META[selectedEdition];
  const otherItems = EDITION_ORDER.filter((k) => k !== selectedEdition).map(
    (k) => EDITION_META[k]
  );

  useEffect(() => {
    if (!blueprintOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBlueprintOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [blueprintOpen]);

  const handleSwitchEdition = (next: EditionKey) => {
    setSelectedEdition(next);
    setBlueprintOpen(false);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Top Prominent Page Title: GEAR PRO STORE · สินค้าลิมิเต็ด */}
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
            <Crown className="h-8 w-8 shrink-0 text-[#D6B45A] sm:h-10 sm:w-10" aria-hidden="true" />
            <span className="text-[#D6B45A]">GEAR PRO STORE</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span className="text-white">สินค้าลิมิเต็ด</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#CBD5E1] sm:text-base">
            คอลเลกชันรุ่นสะสมจำนวนจำกัดทั้ง 3 รุ่น พร้อมโมเดล 3 มิติหมุนได้รอบตัว 360 องศา
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate(PageId.Bestsellers)}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start text-sm font-medium text-[#00E5FF] transition-colors hover:text-white sm:self-auto"
        >
          <span>ดูสินค้าทั้งหมดในร้าน</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      {/* Collection Switcher Bar with Animated Running Light Borders on ALL 3 Cards */}
      <div
        role="tablist"
        aria-label="เลือกสินค้าลิมิเต็ดโมเดล 3 มิติ"
        className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        {EDITION_ORDER.map((key, idx) => {
          const item = EDITION_META[key];
          const isSelected = selectedEdition === item.id;
          const delayClass = `ltd-border-delay-${idx}`;
          return (
            <div
              key={item.id}
              className={`group relative overflow-hidden rounded-2xl p-[2.5px] transition-transform duration-200 ${
                isSelected
                  ? 'shadow-[0_0_24px_rgba(0,229,255,0.28),0_0_32px_rgba(214,180,90,0.22)]'
                  : 'shadow-[0_0_16px_rgba(0,229,255,0.12)] hover:-translate-y-0.5'
              }`}
            >
              {/* Animated Chasing Border Light */}
              <span
                aria-hidden="true"
                className={`${
                  isSelected ? 'ltd-border-runner-active' : 'ltd-border-runner'
                } ${delayClass}`}
              />

              <button
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSwitchEdition(item.id)}
                className={`relative z-10 flex w-full cursor-pointer items-center gap-3.5 rounded-[13.5px] p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'bg-[#10243E]'
                    : 'bg-[#0A182B] group-hover:bg-[#0E2038]'
                }`}
              >
                <img
                  src={item.blueprintImage}
                  alt={item.shortTitle}
                  referrerPolicy="no-referrer"
                  className="h-14 w-22 shrink-0 rounded-lg border border-white/15 bg-[#060F1C] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span className="font-mono-num text-[#D6B45A]">LTD {item.index}</span>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <span className="truncate text-[#94A3B8]">{item.limitedCountLabel}</span>
                  </div>
                  <p
                    className={`mt-0.5 truncate font-display text-sm font-bold ${
                      isSelected ? 'text-white' : 'text-[#CBD5E1]'
                    }`}
                  >
                    {item.shortTitle}
                  </p>
                  <p className="font-mono-num mt-0.5 text-xs font-bold text-[#00E5FF]">
                    ฿{formatThb(item.product.price)}
                  </p>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Selected Product Title & Description */}
      <div className="mb-5">
        <p className="font-mono-num text-xs font-semibold text-[#D6B45A]">
          LTD {active.index} · {active.limitedCountLabel}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
          {active.heading}
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#CBD5E1]">
          {active.intro}
        </p>
      </div>

      {/* Primary Interactive 3D 360° Model Viewport */}
      <section aria-label={`โมเดล 3 มิติ ${active.heading} หมุนได้ 360 องศา`}>
        {selectedEdition === 'aura01' ? (
          <Aura01ModelViewer />
        ) : selectedEdition === 'cybermat' ? (
          <CyberMatModelViewer />
        ) : (
          <GoldCoreModelViewer />
        )}
      </section>

      {/* Collector Purchase Strip directly below the 3D showcase */}
      <section
        aria-label="ข้อมูลราคาและการสั่งซื้อรุ่นลิมิเต็ด"
        className="mt-6 rounded-2xl border border-[#D6B45A]/35 bg-[#0D1E34] p-5 sm:p-6"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:flex-wrap sm:items-center">
            <div>
              <span className="block text-xs text-[#94A3B8]">ราคาจำหน่าย</span>
              <span className="font-mono-num mt-0.5 block text-3xl font-extrabold text-[#D6B45A]">
                ฿{formatThb(active.product.price)}
              </span>
            </div>

            <span aria-hidden="true" className="hidden h-10 w-px bg-white/10 sm:block" />

            <div>
              <span className="block text-xs text-[#94A3B8]">หมายเลขชุดผลิต</span>
              <span className="font-mono-num mt-0.5 block text-base font-bold text-white">
                {active.serialLabel}
              </span>
            </div>

            <span aria-hidden="true" className="hidden h-10 w-px bg-white/10 sm:block" />

            <div>
              <span className="block text-xs text-[#94A3B8]">การเชื่อมต่อ</span>
              <span className="mt-0.5 block text-sm font-semibold text-[#00E5FF]">
                {active.product.connectivity}
              </span>
            </div>

            <span aria-hidden="true" className="hidden h-10 w-px bg-white/10 sm:block" />

            <div>
              <span className="block text-xs text-[#94A3B8]">การรับประกัน</span>
              <span className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                <span>{active.warrantyShort}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => onAddToCart(active.product, 1)}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#D6B45A]/70 bg-[#152A42] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:border-[#00E5FF] hover:bg-[#1B3554]"
            >
              <ShoppingBag className="h-4 w-4 text-[#D6B45A]" aria-hidden="true" />
              <span>เพิ่มลงตะกร้า</span>
            </button>

            <button
              type="button"
              onClick={() => onBuyNow(active.product)}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#D6B45A] px-6 py-2.5 text-sm font-extrabold text-[#071323] transition-colors hover:bg-[#E7CB77]"
            >
              <span>สั่งซื้อรุ่นลิมิเต็ดทันที</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Craftsmanship Highlights */}
      <section aria-label="จุดเด่นงานออกแบบรุ่นลิมิเต็ด" className="mt-12">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold text-white sm:text-[28px]">
            รายละเอียดงานออกแบบทั้ง 3 ส่วนหลัก
          </h2>
          <p className="mt-1 text-sm text-[#CBD5E1]">
            กดสลับมุมมองและเลื่อนแถบแยกชั้นวัสดุในโมเดลด้านบนเพื่อสำรวจโครงสร้างภายในได้ทุกมุม
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {active.highlights.map((item) => (
            <article
              key={item.index}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0D1E34] p-6"
            >
              <div>
                <span className="font-mono-num text-xs font-bold text-[#D6B45A]">
                  {item.index}. {item.subtitleEn}
                </span>
                <h3 className="mt-2 font-display text-xl font-bold text-white">
                  {item.titleTh}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                  {item.descriptionTh}
                </p>
              </div>
              <p className="mt-5 border-t border-white/10 pt-3.5 text-xs font-medium text-[#00E5FF]">
                {item.specSummary}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Technical Blueprint & Dimension Specification Matrix */}
      <section
        aria-label="พิมพ์เขียวทางเทคนิคและขนาดจริง"
        className="mt-12 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12"
      >
        {/* Blueprint Image Frame */}
        <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#D6B45A]/30 bg-[#091627] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                แปลนพิมพ์เขียวทางเทคนิค (Technical Blueprint)
              </h2>
              <p className="text-xs text-[#94A3B8]">
                คลิกที่ภาพเพื่อขยายดูรายละเอียดขนาดและภาพตัดขวางแบบเต็มหน้าจอ
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBlueprintOpen(true)}
              aria-label="ขยายดูภาพพิมพ์เขียวเต็มหน้าจอ"
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-[#0E2038] px-3 text-xs font-semibold text-[#D6B45A] transition-colors hover:border-[#00E5FF] hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ขยายดูเต็มตา</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setBlueprintOpen(true)}
            className="group relative flex flex-1 cursor-pointer items-center justify-center overflow-hidden bg-[#06101D] p-3 text-left"
          >
            <img
              src={active.blueprintImage}
              alt={active.blueprintAlt}
              referrerPolicy="no-referrer"
              className="max-h-[420px] w-full rounded-lg object-contain transition-transform duration-300 group-hover:scale-[1.015]"
            />
          </button>
        </div>

        {/* Dimensions & Specs Table */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0D1E34] p-6 lg:col-span-5">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              ข้อมูลขนาดและสเปกตามแบบวิศวกรรม
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              สัดส่วนเดียวกับโมเดล 3D และแปลนการผลิตจริงทั้งหมด
            </p>

            <dl className="mt-5 divide-y divide-white/10">
              {active.dimensions.map((spec) => (
                <div key={spec.labelTh} className="py-3.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-sm font-medium text-[#CBD5E1]">{spec.labelTh}</dt>
                    <dd className="font-mono-num shrink-0 text-sm font-bold text-[#D6B45A]">
                      {spec.value}
                    </dd>
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">{spec.detailTh}</p>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-[#CBD5E1]">
            <span className="font-semibold text-white">อุปกรณ์ภายในกล่อง: </span>
            {active.product.boxContents}
          </div>
        </div>
      </section>

      {/* Cross-Link Grid to the other Limited Edition 3D Models */}
      <section aria-label="สินค้าลิมิเต็ดอื่นในคอลเลกชัน" className="mt-12">
        <h2 className="mb-4 font-display text-lg font-bold text-white">
          สินค้าลิมิเต็ดอื่นในคอลเลกชัน
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {otherItems.map((other) => (
            <div
              key={other.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#0A182B] p-5 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={other.blueprintImage}
                  alt={other.shortTitle}
                  referrerPolicy="no-referrer"
                  className="hidden h-16 w-28 shrink-0 rounded-xl border border-[#D6B45A]/30 bg-[#060F1C] object-cover sm:block"
                />
                <div className="min-w-0">
                  <p className="font-mono-num text-[11px] font-semibold text-[#D6B45A]">
                    LTD {other.index} · {other.limitedCountLabel}
                  </p>
                  <h3 className="mt-0.5 truncate font-display text-base font-bold text-white">
                    {other.shortTitle}
                  </h3>
                  <p className="font-mono-num mt-0.5 text-xs font-bold text-[#00E5FF]">
                    ฿{formatThb(other.product.price)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  handleSwitchEdition(other.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D6B45A]/60 bg-[#12263F] px-4 py-2 text-xs font-bold text-[#F5DE96] transition-colors hover:border-[#00E5FF] hover:text-white"
              >
                <span>ดูโมเดล 3D</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Full-Viewport Blueprint Zoom Lightbox */}
      {blueprintOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`ภาพพิมพ์เขียว ${active.heading} ขนาดเต็ม`}
            onClick={() => setBlueprintOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#D6B45A]/50 bg-[#071323] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    {active.blueprintTitle}
                  </h3>
                  <p className="font-mono-num text-xs text-[#D6B45A]">
                    {active.blueprintSub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBlueprintOpen(false)}
                  aria-label="ปิดหน้าต่างดูภาพพิมพ์เขียว"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-[#10243E] text-white transition-colors hover:border-[#D6B45A] hover:text-[#D6B45A]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-auto bg-[#050C17] p-4">
                <img
                  src={active.blueprintImage}
                  alt={`แปลนพิมพ์เขียว ${active.heading} ขนาดเต็ม`}
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-[78vh] w-auto rounded-lg object-contain"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

