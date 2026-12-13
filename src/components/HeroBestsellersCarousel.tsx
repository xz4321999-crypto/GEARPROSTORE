import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cable,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flame,
  Grid,
  Headphones,
  Image as ImageIcon,
  Keyboard,
  Mic,
  MonitorCog,
  Mouse,
  Pause,
  Play,
  Rotate3d,
  ShoppingCart,
  Speaker,
  Square,
} from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import { Product } from '../types';
import { formatThb } from '../utils/promotions';
import { Product360Viewer } from './Product360Viewer';
import { ProductVisual } from './ProductVisual';

interface HeroBestsellersCarouselProps {
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  enable360Mode?: boolean;
  default360Open?: boolean;
}

interface BestsellerGroupConfig {
  id: string;
  labelTh: string;
  icon: typeof Mouse;
  productIds: string[];
}

const BESTSELLER_GROUPS: BestsellerGroupConfig[] = [
  {
    id: 'mice',
    labelTh: 'เมาส์',
    icon: Mouse,
    productIds: [
      'logitech-g-pro-x-superlight-2',
      'razer-viper-v3-pro',
      'razer-deathadder-v3-pro',
      'logitech-mx-master-3s',
      'glorious-model-o-2-pro',
    ],
  },
  {
    id: 'mousepads',
    labelTh: 'แผ่นรองเมาส์',
    icon: Square,
    productIds: [
      'artisan-ninja-fx-hien-soft',
      'steelseries-qck-prism-cloth-xl',
      'logitech-g840-xl',
      'razer-atlas-tempered-glass',
      'asus-rog-scabbard-ii-xxl',
    ],
  },
  {
    id: 'keyboards',
    labelTh: 'คีย์บอร์ด',
    icon: Keyboard,
    productIds: [
      'keychron-k2-max',
      'keychron-q1-max',
      'steelseries-apex-pro-tkl-gen-3',
      'asus-rog-strix-scope-ii-96',
      'akko-5075b-plus-v2',
    ],
  },
  {
    id: 'keycaps',
    labelTh: 'ปุ่มกด',
    icon: Grid,
    productIds: [
      'steelseries-prismcaps-pbt',
      'razer-phantom-keycap-set',
      'hyperx-pudding-keycaps-pbt',
      'keychron-double-shot-pbt-keycaps',
      'akko-asa-pbt-keycap-set',
    ],
  },
  {
    id: 'headsets',
    labelTh: 'หูฟัง',
    icon: Headphones,
    productIds: [
      'hyperx-cloud-iii-wired',
      'hyperx-cloud-iii-wireless',
      'steelseries-arctis-nova-pro-wireless',
      'logitech-g-pro-x-2-lightspeed',
      'asus-rog-delta-ii',
    ],
  },
  {
    id: 'speakers',
    labelTh: 'ลำโพง',
    icon: Speaker,
    productIds: [
      'creative-pebble-pro',
      'edifier-mr4-studio-monitors',
      'edifier-qr65',
      'razer-leviathan-v2-x',
      'steelseries-arena-7-speakers',
    ],
  },
  {
    id: 'mics',
    labelTh: 'ไมโครโฟน',
    icon: Mic,
    productIds: [
      'hyperx-quadcast-s',
      'hyperx-duocast-rgb',
      'hyperx-solocast',
      'steelseries-alias-usb-mic',
      'asus-rog-carnyx',
    ],
  },
  {
    id: 'desk',
    labelTh: 'อุปกรณ์จัดโต๊ะคอม',
    icon: MonitorCog,
    productIds: [
      'benq-screenbar-halo-2',
      'ergotron-lx-monitor-arm',
      'elgato-stream-deck-mk2',
      'ugreen-revodok-pro-11in1-dock',
      'razer-monitor-stand-chroma',
    ],
  },
  {
    id: 'cables',
    labelTh: 'สายเชื่อมต่อ',
    icon: Cable,
    productIds: [
      'ugreen-hdmi-21-cable-2m',
      'ugreen-240w-usbc-cable-2m',
      'ugreen-cat8-ethernet-3m',
      'anker-zolo-240w-cable',
      'anker-hdmi-21-cable',
    ],
  },
];

export const HeroBestsellersCarousel: React.FC<HeroBestsellersCarouselProps> = ({
  onSelectProduct,
  onAddToCart,
  enable360Mode = false,
  default360Open = false,
}) => {
  const groups = useMemo(() => {
    const productMap = new Map(PRODUCTS.map((p) => [p.id, p]));
    return BESTSELLER_GROUPS.map((group) => ({
      ...group,
      items: group.productIds
        .map((id) => productMap.get(id))
        .filter((p): p is Product => Boolean(p)),
    })).filter((group) => group.items.length > 0);
  }, []);

  const [groupIndex, setGroupIndex] = useState(0);
  const [itemIndex, setItemIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(!default360Open);
  const [isHovered, setIsHovered] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [view360, setView360] = useState(default360Open);

  const activeGroup = groups[groupIndex] ?? groups[0];
  const activeItems = activeGroup?.items ?? [];
  const activeProduct = activeItems[itemIndex] ?? activeItems[0];

  useEffect(() => {
    if (!isAutoPlaying || isHovered || view360 || groups.length === 0) return;

    const timer = window.setInterval(() => {
      setDirection(1);
      setItemIndex((prevItem) => {
        const currentLen = groups[groupIndex]?.items.length ?? 1;
        if (prevItem + 1 < currentLen) {
          return prevItem + 1;
        }
        setGroupIndex((prevGroup) => (prevGroup + 1) % groups.length);
        return 0;
      });
    }, 3600);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isHovered, view360, groups, groupIndex]);

  if (!activeGroup || !activeProduct) return null;

  const handleSelectGroup = (nextGroupIdx: number) => {
    setDirection(nextGroupIdx >= groupIndex ? 1 : -1);
    setGroupIndex(nextGroupIdx);
    setItemIndex(0);
  };

  const handlePrev = () => {
    setDirection(-1);
    if (itemIndex > 0) {
      setItemIndex(itemIndex - 1);
    } else {
      const prevGroupIdx = (groupIndex - 1 + groups.length) % groups.length;
      const prevLen = groups[prevGroupIdx]?.items.length ?? 1;
      setGroupIndex(prevGroupIdx);
      setItemIndex(prevLen - 1);
    }
  };

  const handleNext = () => {
    setDirection(1);
    if (itemIndex + 1 < activeItems.length) {
      setItemIndex(itemIndex + 1);
    } else {
      setGroupIndex((groupIndex + 1) % groups.length);
      setItemIndex(0);
    }
  };

  const handleQuickAdd = (product: Product) => {
    onAddToCart(product, 1);
    setAddedId(product.id);
    window.setTimeout(() => {
      setAddedId((curr) => (curr === product.id ? null : curr));
    }, 1000);
  };

  return (
    <div
      className="relative h-full"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-roledescription="carousel"
      aria-label="แคโรเซลสินค้าขายดี 9 หมวดหมู่ หมวดละ 5 รุ่น"
    >
      {/* Blazing ambient red-orange flame halo behind the frame */}
      <div
        aria-hidden="true"
        className="flame-border-aura pointer-events-none absolute -inset-1 rounded-2xl bg-gradient-to-r from-[#DC2626] via-[#FF5722] to-[#FF9800]"
      />

      {/* Running red/flame animated border container */}
      <div className="relative h-full overflow-hidden rounded-xl p-[3px] shadow-[0_0_28px_rgba(239,68,68,0.45)]">
        <div aria-hidden="true" className="flame-border-runner pointer-events-none" />

        <div className="relative z-10 flex h-full flex-col justify-between overflow-hidden rounded-[10px] bg-[#152A42]">
          {/* Top Header & Playback Controls */}
          <div className="flex flex-col gap-3 border-b border-[#EF4444]/45 bg-gradient-to-r from-[#2A0B12] via-[#121E36] to-[#0B192C] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <motion.span
                  animate={{ scale: [1, 1.2, 1], rotate: [-4, 4, -4] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="inline-flex text-[#FF5722]"
                >
                  <Flame className="h-4 w-4 fill-[#FF5722] text-[#FFD54F]" />
                </motion.span>
                <p className="font-display text-xs font-extrabold tracking-[0.18em] text-[#FF6B35] uppercase">
                  HOT BESTSELLERS CAROUSEL
                </p>
              </div>
              <h2 className="mt-1 font-display text-xl font-extrabold leading-tight text-white sm:text-2xl">
                สินค้าขายดี{' '}
                <span className="bg-gradient-to-r from-[#FF5722] via-[#FF9800] to-[#FFD54F] bg-clip-text text-transparent">
                  9 หมวด (หมวดละ 5 รุ่น)
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
              <div className="inline-flex items-center gap-2 rounded-lg border-2 border-[#FF4500] bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C]/85 to-[#152A42] px-4 py-1.5 shadow-[0_0_20px_rgba(255,69,0,0.45)]">
                <Flame className="h-4 w-4 shrink-0 fill-[#FF9800] text-[#FFD54F]" />
                <span className="font-display text-lg font-extrabold text-white sm:text-xl">
                  {activeGroup.labelTh}
                </span>
                <span className="font-mono-num text-lg font-extrabold text-[#FFD54F] sm:text-xl">
                  {itemIndex + 1}/{activeItems.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {enable360Mode && (
                  <button
                    type="button"
                    onClick={() => setView360((prev) => !prev)}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-bold transition-colors ${
                      view360
                        ? 'border-[#00E5FF] bg-[#0B192C] text-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.28)]'
                        : 'border-[#D6B45A]/70 bg-[#0B192C]/90 text-[#FFD54F] hover:border-[#00E5FF] hover:text-white'
                    }`}
                  >
                    {view360 ? (
                      <>
                        <ImageIcon className="h-3.5 w-3.5" />
                        <span>ภาพปกติ</span>
                      </>
                    ) : (
                      <>
                        <Rotate3d className="h-3.5 w-3.5" />
                        <span>ดูแบบ 360°</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((prev) => !prev)}
                  aria-label={isAutoPlaying ? 'หยุดเลื่อนอัตโนมัติ' : 'เปิดเลื่อนอัตโนมัติ'}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-[#EF4444]/60 bg-[#0B192C]/90 px-2.5 text-xs font-semibold text-white transition-colors hover:border-[#FFD54F]"
                >
                  {isAutoPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-[#FF6B35]" />
                      <span>Auto</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-[#00E5FF]" />
                      <span>Paused</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="สินค้าขายดีก่อนหน้า"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#EF4444]/60 bg-[#0B192C]/90 text-white transition-colors hover:border-[#FFD54F] hover:text-[#FFD54F]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="สินค้าขายดีถัดไป"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#EF4444]/60 bg-[#0B192C]/90 text-white transition-colors hover:border-[#FFD54F] hover:text-[#FFD54F]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 9 Category Group Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-white/10 bg-[#0E1E33] px-3 py-2.5">
            {groups.map((group, idx) => {
              const Icon = group.icon;
              const isActive = idx === groupIndex;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => handleSelectGroup(idx)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold transition-all ${
                    isActive
                      ? 'border-[#FF5722] bg-gradient-to-r from-[#991B1B] to-[#C2410C] text-white shadow-[0_0_14px_rgba(255,87,34,0.45)]'
                      : 'border-white/10 bg-[#0B192C]/75 text-[#CBD5E1] hover:border-[#FF5722]/60 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? 'text-[#FFD54F]' : 'text-[#00E5FF]'
                    }`}
                  />
                  <span>{group.labelTh}</span>
                  <span className="font-mono-num text-[10px] opacity-85">
                    ({group.items.length})
                  </span>
                </button>
              );
            })}
          </div>

      {/* Main Spotlight Slide Viewport (Standard Photo OR Embedded 360° Turntable) */}
      {enable360Mode && view360 ? (
        <div className="bg-[#0B192C] p-4 sm:p-5">
          <Product360Viewer product={activeProduct} onComplete360={handleNext} />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#152A42]/65 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold sm:text-sm">
                <span className="inline-flex items-center gap-1.5 text-[#FF8A00]">
                  <Flame className="h-4 w-4 fill-[#FF5722] text-[#FFD54F]" />
                  <span>
                    ขายดีอันดับ #{itemIndex + 1} · {activeGroup.labelTh}
                  </span>
                </span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span className="text-[#00E5FF]">{activeProduct.brand}</span>
              </div>
              <h3 className="mt-1 truncate font-display text-base font-extrabold text-white sm:text-xl">
                {activeProduct.name}
              </h3>
              <p className="mt-0.5 truncate text-xs text-[#CBD5E1]">
                {activeProduct.specs[0]} ·{' '}
                <span className="font-mono-num text-sm font-extrabold text-[#FFD54F]">
                  ฿{formatThb(activeProduct.price)}
                </span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectProduct(activeProduct)}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-[#0B192C]/85 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#FF8A00]"
              >
                <Eye className="h-3.5 w-3.5 text-[#00E5FF]" />
                <span>ดูสเปก</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdd(activeProduct)}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#FFD54F]/70 bg-gradient-to-r from-[#DC2626] via-[#EF4444] to-[#F97316] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_0_16px_rgba(239,68,68,0.4)] transition-all hover:brightness-110"
              >
                {addedId === activeProduct.id ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>เพิ่มแล้ว</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-3.5 w-3.5" />
                    <span>ใส่ตะกร้า</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative h-64 flex-1 overflow-hidden bg-[#0B192C] sm:h-72 lg:min-h-[290px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${activeGroup.id}-${activeProduct.id}`}
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -24 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="relative h-full w-full"
            >
              <ProductVisual
                src={activeProduct.image}
                alt={activeProduct.name}
                category={activeProduct.category}
                loading="eager"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B192C] via-[#0B192C]/45 to-transparent"
              />

              {/* On-Image Prev / Next Buttons */}
              <button
                type="button"
                onClick={handlePrev}
                aria-label="เลื่อนดูสินค้าก่อนหน้า"
                className="absolute top-1/2 left-3 z-20 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border border-[#D6B45A]/75 bg-[#0B192C]/80 text-white backdrop-blur-sm transition-colors hover:border-[#00E5FF] hover:text-[#00E5FF]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="เลื่อนดูสินค้าถัดไป"
                className="absolute top-1/2 right-3 z-20 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border border-[#D6B45A]/75 bg-[#0B192C]/80 text-white backdrop-blur-sm transition-colors hover:border-[#00E5FF] hover:text-[#00E5FF]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              {/* Slide Info & Actions Overlay */}
              <div className="absolute right-0 bottom-0 left-0 z-10 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold sm:text-base">
                  <span className="inline-flex items-center gap-1.5 text-[#FF8A00]">
                    <Flame className="h-4 w-4 fill-[#FF5722] text-[#FFD54F]" />
                    <span>
                      ขายดีอันดับ #{itemIndex + 1} · {activeGroup.labelTh}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-white/40">
                    ·
                  </span>
                  <span className="text-[#00E5FF]">{activeProduct.brand}</span>
                </div>

                <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-display text-lg font-extrabold text-white sm:text-2xl">
                      {activeProduct.name}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-[#CBD5E1] sm:text-sm">
                      {activeProduct.specs[0]} ·{' '}
                      <span className="font-mono-num text-sm font-extrabold text-[#FFD54F] sm:text-base">
                        ฿{formatThb(activeProduct.price)}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {enable360Mode && (
                      <button
                        type="button"
                        onClick={() => setView360(true)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#00E5FF]/60 bg-[#0B192C]/85 px-3 py-1.5 text-xs font-bold text-[#00E5FF] backdrop-blur-sm transition-colors hover:border-[#00E5FF] hover:text-white"
                      >
                        <Rotate3d className="h-3.5 w-3.5" />
                        <span>360°</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectProduct(activeProduct)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-[#0B192C]/85 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:border-[#FF8A00]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#00E5FF]" />
                      <span>ดูสเปก</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(activeProduct)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#FFD54F]/70 bg-gradient-to-r from-[#DC2626] via-[#EF4444] to-[#F97316] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_0_16px_rgba(239,68,68,0.4)] transition-all hover:brightness-110"
                    >
                      {addedId === activeProduct.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>เพิ่มแล้ว</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="h-3.5 w-3.5" />
                          <span>ใส่ตะกร้า</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* 5 Bestseller Thumbnails for Active Category */}
      <div className="grid grid-cols-5 gap-2 border-t border-[#EF4444]/40 bg-[#0B192C] p-2.5">
        {activeItems.map((product, idx) => {
          const isActive = idx === itemIndex;
          return (
            <button
              key={product.id}
              type="button"
              onClick={() => {
                setDirection(idx >= itemIndex ? 1 : -1);
                setItemIndex(idx);
              }}
              aria-label={`ดู${activeGroup.labelTh}ขายดีอันดับ ${idx + 1}: ${product.name}`}
              aria-current={isActive ? 'true' : undefined}
              className={`group relative cursor-pointer overflow-hidden rounded-lg border p-1.5 text-left transition-all ${
                isActive
                  ? 'border-[#FF5722] bg-[#1D263E] ring-1 ring-[#FFD54F] shadow-[0_0_12px_rgba(255,87,34,0.3)]'
                  : 'border-white/15 bg-[#152A42]/60 opacity-75 hover:border-[#FF5722]/60 hover:opacity-100'
              }`}
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded bg-[#0B192C]">
                <ProductVisual
                  src={product.image}
                  alt={product.name}
                  category={product.category}
                  loading="eager"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              </div>
              <p className="mt-1.5 truncate text-[10px] font-semibold text-white">
                <span className="font-mono-num text-[#FF8A00]">#{idx + 1}</span> {product.name}
              </p>
              <p className="font-mono-num truncate text-[10px] font-bold text-[#FFD54F]">
                ฿{formatThb(product.price)}
              </p>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-0.5 bg-gradient-to-r from-[#DC2626] via-[#FF5722] to-[#FFD54F]"
                />
              )}
            </button>
          );
        })}
      </div>
        </div>
      </div>
    </div>
  );
};
