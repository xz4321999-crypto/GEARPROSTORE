import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  Eye,
  Flame,
  Headphones,
  Keyboard,
  Layers,
  Mic,
  MonitorCog,
  Mouse,
  Rotate3d,
  Search,
  ShoppingCart,
  Speaker,
  Square,
} from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import { Product } from '../types';
import {
  getProductSevenGroupId,
  SEVEN_PRODUCT_GROUPS,
  SevenGroupId,
} from '../utils/productTypes';
import { formatThb } from '../utils/promotions';
import { HeroBestsellersCarousel } from '../components/HeroBestsellersCarousel';
import { ProductVisual } from '../components/ProductVisual';
import { RgbLightStrip } from '../components/RgbLightStrip';

interface AllBestsellersPageProps {
  selectedGroup: 'ALL' | SevenGroupId;
  onSelectGroup: (group: 'ALL' | SevenGroupId) => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onSelectProduct: (product: Product) => void;
}

const GROUP_ICONS: Record<SevenGroupId, typeof Mouse> = {
  mice: Mouse,
  mousepads: Square,
  'keyboards-caps': Keyboard,
  headsets: Headphones,
  speakers: Speaker,
  mics: Mic,
  'desk-cables': MonitorCog,
};

export const AllBestsellersPage: React.FC<AllBestsellersPageProps> = ({
  selectedGroup,
  onSelectGroup,
  onAddToCart,
  onSelectProduct,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'bestseller' | 'price-asc' | 'price-desc'>('bestseller');
  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});
  const [showSpotlight360, setShowSpotlight360] = useState(true);

  const handleQuickAdd = (product: Product) => {
    onAddToCart(product, 1);
    setAddedMap((prev) => ({ ...prev, [product.id]: true }));
    window.setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [product.id]: false }));
    }, 1000);
  };

  const groupedSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return SEVEN_PRODUCT_GROUPS.map((meta) => {
      const rankLookup = new Map<string, number>();
      meta.topBestsellerIds.forEach((id, idx) => {
        rankLookup.set(id, idx + 1);
      });

      const rawItems = PRODUCTS.filter((p) => getProductSevenGroupId(p) === meta.id);

      let items = rawItems.filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.descriptionTh.toLowerCase().includes(q) ||
          p.specs.some((s) => s.toLowerCase().includes(q))
        );
      });

      if (sortBy === 'price-asc') {
        items = [...items].sort((a, b) => a.price - b.price);
      } else if (sortBy === 'price-desc') {
        items = [...items].sort((a, b) => b.price - a.price);
      } else {
        items = [...items].sort((a, b) => {
          const rankA = rankLookup.get(a.id) ?? 999;
          const rankB = rankLookup.get(b.id) ?? 999;
          return rankA - rankB;
        });
      }

      return {
        meta,
        totalCount: rawItems.length,
        rankLookup,
        items,
      };
    });
  }, [searchQuery, sortBy]);

  const visibleSections = useMemo(() => {
    if (selectedGroup === 'ALL') return groupedSections;
    return groupedSections.filter((s) => s.meta.id === selectedGroup);
  }, [groupedSections, selectedGroup]);

  const totalVisibleItems = useMemo(
    () => visibleSections.reduce((sum, sec) => sum + sec.items.length, 0),
    [visibleSections]
  );

  return (
    <div className="bg-[var(--page-canvas-primary)]">
      {/* Hero Banner with Fiery Bestseller Border */}
      <section className="border-b border-[#EF4444]/35 bg-[var(--page-canvas-deep)] py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative">
            <div
              aria-hidden="true"
              className="flame-border-aura pointer-events-none absolute -inset-1 rounded-2xl bg-gradient-to-r from-[#DC2626] via-[#FF5722] to-[#FF9800]"
            />
            <div className="relative overflow-hidden rounded-xl p-[2.5px] shadow-[0_0_28px_rgba(239,68,68,0.4)]">
              <div aria-hidden="true" className="flame-border-runner pointer-events-none" />
              <div className="relative z-10 rounded-[10px] bg-gradient-to-br from-[#1B1020] via-[#152A42] to-[#0E1E33] p-6 sm:p-9">
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="max-w-3xl">
                    <div className="inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.18em] text-[#FF6B35] uppercase">
                      <motion.span
                        animate={{ scale: [1, 1.2, 1], rotate: [-4, 4, -4] }}
                        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                        className="inline-flex"
                      >
                        <Flame className="h-4 w-4 fill-[#FF5722] text-[#FFD54F]" />
                      </motion.span>
                      <span>ALL BESTSELLERS · สินค้าขายดีทั้งหมด 7 ประเภท</span>
                    </div>

                    <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-4xl">
                      สินค้าขายดีทั้งหมด แยกครบ{' '}
                      <span className="bg-gradient-to-r from-[#FF5722] via-[#FF9800] to-[#FFD54F] bg-clip-text text-transparent">
                        7 ประเภท ({PRODUCTS.length} รุ่นแท้)
                      </span>
                    </h1>

                    <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                      รวบรวมสินค้าที่มีทั้งหมดในร้านแบ่งเป็น 7 ประเภทชัดเจน ได้แก่ เมาส์ แผ่นรองเมาส์
                      คีย์บอร์ดและปุ่มกด หูฟัง ลำโพง ไมโครโฟน และอุปกรณ์จัดโต๊ะคอมและสายเชื่อมต่อ
                      เรียงลำดับรุ่นขายดียอดนิยม #1–#5 ไว้ด้านบนสุดของแต่ละหมวด
                    </p>
                  </div>

                  {/* Quick 7-Type Summary Strip */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:w-[430px] lg:grid-cols-2">
                    <div className="rounded-lg border border-[#FF5722]/60 bg-[#0B192C]/85 px-3.5 py-2.5">
                      <p className="font-mono-num text-xl font-extrabold text-[#FFD54F]">
                        7 ประเภท
                      </p>
                      <p className="text-[11px] text-[#CBD5E1]">จัดหมวดสินค้าครบทั้งร้าน</p>
                    </div>
                    <div className="rounded-lg border border-[#00E5FF]/50 bg-[#0B192C]/85 px-3.5 py-2.5">
                      <p className="font-mono-num text-xl font-extrabold text-[#00E5FF]">
                        {PRODUCTS.length} รุ่นแท้
                      </p>
                      <p className="text-[11px] text-[#CBD5E1]">ภาพไม่ซ้ำและมีสต็อกพร้อมส่ง</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Toggle Button & 9-Category Bestsellers Carousel with Built-In 360° Viewer */}
          <div className="mt-6">
            <button
              type="button"
              onClick={() => setShowSpotlight360((prev) => !prev)}
              aria-expanded={showSpotlight360}
              className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EF4444]/70 bg-gradient-to-r from-[#2A0E16] via-[#152A42] to-[#0B192C] px-5 py-3.5 text-left shadow-[0_0_20px_rgba(239,68,68,0.2)] transition-all hover:border-[#FFD54F]"
            >
              <span className="inline-flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#00E5FF]/60 bg-[#0B192C] text-[#00E5FF]">
                  <Rotate3d className="h-5 w-5" />
                </span>
                <span>
                  <span className="flex items-center gap-2 font-display text-sm font-extrabold text-white sm:text-base">
                    <Flame className="h-4 w-4 shrink-0 fill-[#FF5722] text-[#FFD54F]" />
                    <span>ชมสินค้าขายดี 9 หมวด (หมวดละ 5 รุ่น) แบบ 360 องศา</span>
                  </span>
                  <span className="block text-xs text-[#CBD5E1]">
                    เลือกดูสินค้าแนะนำทั้ง 9 หมวด พร้อมลากหมุนดูรอบตัวสินค้า 360° ได้ทันทีด้านใน
                  </span>
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6B45A]/60 bg-[#0B192C] px-3.5 py-1.5 text-xs font-bold text-[#FFD54F]">
                <span>{showSpotlight360 ? 'ซ่อนมุมมอง 360°' : 'เปิดดูสินค้า 360°'}</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    showSpotlight360 ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>

            {showSpotlight360 && (
              <div className="mt-5">
                <HeroBestsellersCarousel
                  onSelectProduct={onSelectProduct}
                  onAddToCart={onAddToCart}
                  enable360Mode
                  default360Open
                />
              </div>
            )}
          </div>

          {/* 7-Category Interactive Tabs & Search/Sort Controls */}
          <div className="mt-8 rounded-xl border border-[#D6B45A]/50 bg-[#152A42] p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectGroup('ALL')}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition-all ${
                  selectedGroup === 'ALL'
                    ? 'border-[#FF5722] bg-gradient-to-r from-[#991B1B] to-[#C2410C] text-white shadow-[0_0_14px_rgba(255,87,34,0.4)]'
                    : 'border-white/15 bg-[#0B192C] text-[#CBD5E1] hover:border-[#D6B45A] hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5 text-[#FFD54F]" />
                <span>ทั้งหมด 7 ประเภท</span>
                <span className="font-mono-num text-[11px] opacity-85">({PRODUCTS.length})</span>
              </button>

              {groupedSections.map(({ meta, totalCount }) => {
                const Icon = GROUP_ICONS[meta.id];
                const isActive = selectedGroup === meta.id;
                return (
                  <button
                    key={meta.id}
                    type="button"
                    onClick={() => onSelectGroup(meta.id)}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition-all ${
                      isActive
                        ? 'border-[#FF5722] bg-gradient-to-r from-[#991B1B] to-[#C2410C] text-white shadow-[0_0_14px_rgba(255,87,34,0.4)]'
                        : 'border-white/15 bg-[#0B192C] text-[#CBD5E1] hover:border-[#00E5FF] hover:text-white'
                    }`}
                  >
                    <Icon
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: isActive ? '#FFD54F' : meta.accent }}
                    />
                    <span>{meta.labelTh}</span>
                    <span className="font-mono-num text-[11px] opacity-85">({totalCount})</span>
                  </button>
                );
              })}
            </div>

            {/* Search & Sort Row */}
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-12">
              <div className="relative sm:col-span-8">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#CBD5E1]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อรุ่น แบรนด์ หรือสเปกในสินค้าขายดีทั้งหมด..."
                  className="w-full rounded-lg border border-white/15 bg-[#0B192C] py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#94A3B8] focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'bestseller' | 'price-asc' | 'price-desc')
                  }
                  aria-label="เรียงลำดับสินค้า"
                  className="w-full cursor-pointer rounded-lg border border-white/15 bg-[#0B192C] px-3.5 py-2.5 text-sm font-medium text-white focus:border-[#00E5FF] focus:outline-none"
                >
                  <option value="bestseller">เรียงตามรุ่นขายดีแนะนำ (#1–#5 ขึ้นก่อน)</option>
                  <option value="price-asc">ราคา: น้อยไปมาก</option>
                  <option value="price-desc">ราคา: มากไปน้อย</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      <RgbLightStrip />

      {/* 7 Category Product Sections */}
      <section className="py-10 sm:py-12">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          {totalVisibleItems === 0 ? (
            <div className="rounded-xl border border-[#D6B45A]/50 bg-[#152A42] p-10 text-center">
              <p className="font-display text-lg font-bold text-white">
                ไม่พบสินค้าที่ตรงกับคำค้นหา “{searchQuery}”
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  onSelectGroup('ALL');
                }}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D6B45A] bg-[#0B192C] px-5 py-2 text-xs font-semibold text-[#D6B45A] hover:border-[#00E5FF] hover:text-white"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          ) : (
            visibleSections.map(({ meta, rankLookup, items }) => {
              if (items.length === 0) return null;
              const Icon = GROUP_ICONS[meta.id];

              return (
                <div key={meta.id} id={`group-${meta.id}`} className="scroll-mt-28">
                  {/* Category Section Header */}
                  <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#D6B45A]/30 pb-4 sm:flex-row sm:items-end">
                    <div className="flex items-start gap-3.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D6B45A]/60 bg-[#152A42] shadow-[0_0_14px_rgba(0,229,255,0.16)]"
                        style={{ color: meta.accent }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">
                            {meta.labelTh}
                          </h2>
                          <span className="font-mono-num rounded-md border border-[#FF5722]/60 bg-[#2A0E16] px-2.5 py-0.5 text-xs font-bold text-[#FFD54F]">
                            {items.length} รุ่น
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#CBD5E1] sm:text-sm">
                          {meta.descriptionTh}
                        </p>
                      </div>
                    </div>

                    {selectedGroup !== meta.id && (
                      <button
                        type="button"
                        onClick={() => onSelectGroup(meta.id)}
                        className="shrink-0 cursor-pointer text-xs font-semibold text-[#00E5FF] hover:text-white"
                      >
                        ดูเฉพาะหมวด{meta.labelTh} →
                      </button>
                    )}
                  </div>

                  {/* Product Grid */}
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {items.map((product) => {
                      const rank = rankLookup.get(product.id);
                      const isAdded = !!addedMap[product.id];

                      return (
                        <article
                          key={product.id}
                          className={`group flex flex-col justify-between overflow-hidden rounded-xl border bg-[#152A42] transition-all duration-200 hover:-translate-y-1 ${
                            rank
                              ? 'border-[#FF5722]/85 shadow-[0_0_20px_rgba(255,87,34,0.18)] hover:border-[#FFD54F]'
                              : 'border-[#D6B45A]/45 hover:border-[#00E5FF]'
                          }`}
                        >
                          <div>
                            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/10 bg-[#0B192C]">
                              <ProductVisual
                                src={product.image}
                                alt={product.name}
                                category={product.category}
                                loading="lazy"
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              {rank && (
                                <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md border border-[#FFD54F]/70 bg-[#7F1D1D]/95 px-2.5 py-1 text-[11px] font-extrabold text-[#FFD54F] shadow-[0_0_12px_rgba(255,69,0,0.45)]">
                                  <Flame className="h-3.5 w-3.5 fill-[#FF5722] text-[#FFD54F]" />
                                  <span>ขายดีอันดับ #{rank}</span>
                                </div>
                              )}
                            </div>

                            <div className="p-4">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                                <span className="text-[#D6B45A]">{product.brand}</span>
                                <span className="text-[#00E5FF]">{meta.labelTh}</span>
                              </div>
                              <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold leading-snug text-white group-hover:text-[#00E5FF]">
                                {product.name}
                              </h3>
                              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#CBD5E1]">
                                {product.descriptionTh}
                              </p>
                            </div>
                          </div>

                          <div className="border-t border-white/10 bg-[#0B192C]/45 px-4 py-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-num text-lg font-extrabold text-[#FFD54F]">
                                ฿{formatThb(product.price)}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onSelectProduct(product)}
                                  aria-label={`ดูสเปก ${product.name}`}
                                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-white/20 bg-[#0B192C] px-2.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#D6B45A] hover:text-white"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>สเปก</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdd(product)}
                                  className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border px-3 text-xs font-bold text-white transition-all hover:brightness-110 ${
                                    rank
                                      ? 'border-[#FFD54F]/70 bg-gradient-to-r from-[#DC2626] via-[#EF4444] to-[#F97316]'
                                      : 'border-[#D6B45A] bg-gradient-to-r from-[#2196F3] to-[#D946EF]'
                                  }`}
                                >
                                  {isAdded ? (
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
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
