import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ClipboardList,
  Crown,
  Flame,
  Headphones,
  Home,
  Keyboard,
  Layers,
  ListMusic,
  Menu,
  Mic,
  MonitorCog,
  Mouse,
  Music,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  SkipForward,
  Sparkles,
  Speaker,
  Square,
  Truck,
  X,
} from 'lucide-react';
import { PRODUCTS, STORE_ASSETS } from '../data/catalog';
import { PageId } from '../types';
import {
  getProductSevenGroupId,
  SEVEN_PRODUCT_GROUPS,
  SevenGroupId,
} from '../utils/productTypes';
import { StoreImage } from './ProductVisual';
import { RgbLightStrip } from './RgbLightStrip';
import { YOUTUBE_PLAYLIST } from './YouTubeMusicPlayer';

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  selectedBestsellerGroup: 'ALL' | SevenGroupId;
  onSelectBestsellerGroup: (group: 'ALL' | SevenGroupId) => void;
  cartCount: number;
  onOpenCart: () => void;
  isMusicPlaying: boolean;
  onToggleMusic: () => void;
  musicVolume: number;
  onChangeMusicVolume: (delta: number) => void;
  activeTrackIndex: number;
  onSelectTrack: (index: number) => void;
  onNextTrack: () => void;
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

const SpeakerMinusIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="16" y1="12" x2="22" y2="12" />
  </svg>
);

const SpeakerPlusIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="19" y1="9" x2="19" y2="15" />
    <line x1="16" y1="12" x2="22" y2="12" />
  </svg>
);

const SEVEN_GROUP_COUNTS: Record<SevenGroupId, number> = (() => {
  const counts: Record<SevenGroupId, number> = {
    mice: 0,
    mousepads: 0,
    'keyboards-caps': 0,
    headsets: 0,
    speakers: 0,
    mics: 0,
    'desk-cables': 0,
  };
  for (const product of PRODUCTS) {
    counts[getProductSevenGroupId(product)] += 1;
  }
  return counts;
})();

const NAV_ITEMS: {
  id: PageId;
  label: string;
  icon: typeof Home;
  hot?: boolean;
  limited?: boolean;
  isDropdown?: boolean;
}[] = [
  { id: PageId.Home, label: 'หน้าแรก', icon: Home },
  {
    id: PageId.Bestsellers,
    label: 'สินค้าขายดีทั้งหมด',
    icon: Flame,
    hot: true,
    isDropdown: true,
  },
  {
    id: PageId.LimitedEdition,
    label: 'สินค้าลิมิเต็ด',
    icon: Crown,
    limited: true,
  },
  { id: PageId.CategoriesBrands, label: 'หมวดหมู่ & ยี่ห้อ', icon: Layers },
  { id: PageId.Promotions, label: 'โปรโมชั่นมาแรง', icon: Sparkles },
  { id: PageId.Checkout, label: 'คำสั่งซื้อ', icon: ClipboardList },
  { id: PageId.Tracking, label: 'สถานะการจัดส่ง', icon: Truck },
  { id: PageId.Contact, label: 'ติดต่อเรา', icon: PhoneCall },
];

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigate,
  selectedBestsellerGroup,
  onSelectBestsellerGroup,
  cartCount,
  onOpenCart,
  isMusicPlaying,
  onToggleMusic,
  musicVolume,
  onChangeMusicVolume,
  activeTrackIndex,
  onSelectTrack,
  onNextTrack,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileBestsellersOpen, setMobileBestsellersOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [volumePopupOpen, setVolumePopupOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const playlistRef = useRef<HTMLDivElement>(null);
  const volumeRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const volumeCloseTimerRef = useRef<number | null>(null);
  const hoverOpenedAtRef = useRef<number>(0);

  const currentTrack = YOUTUBE_PLAYLIST[activeTrackIndex] ?? YOUTUBE_PLAYLIST[0];
  const currentTrackLabel = `${currentTrack.artist} - ${currentTrack.title}`;

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const clearVolumeCloseTimer = () => {
    if (volumeCloseTimerRef.current !== null) {
      window.clearTimeout(volumeCloseTimerRef.current);
      volumeCloseTimerRef.current = null;
    }
  };

  const handleVolumeMouseEnter = () => {
    clearVolumeCloseTimer();
    setPlaylistOpen(false);
    setVolumePopupOpen(true);
  };

  const handleVolumeMouseLeave = () => {
    clearVolumeCloseTimer();
    volumeCloseTimerRef.current = window.setTimeout(() => {
      setVolumePopupOpen(false);
    }, 180);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setDropdownOpen(false);
      }
      if (playlistRef.current && !playlistRef.current.contains(target)) {
        setPlaylistOpen(false);
      }
      if (volumeRef.current && !volumeRef.current.contains(target)) {
        setVolumePopupOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setPlaylistOpen(false);
        setVolumePopupOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      clearCloseTimer();
      clearVolumeCloseTimer();
    };
  }, []);

  const handleSelectPage = (page: PageId) => {
    onNavigate(page);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChooseGroup = (group: 'ALL' | SevenGroupId) => {
    onSelectBestsellerGroup(group);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const handleDropdownMouseEnter = () => {
    clearCloseTimer();
    if (!dropdownOpen) {
      hoverOpenedAtRef.current = Date.now();
      setDropdownOpen(true);
    }
  };

  const handleDropdownMouseLeave = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setDropdownOpen(false);
    }, 150);
  };

  const handleDropdownButtonClick = () => {
    if (dropdownOpen && Date.now() - hoverOpenedAtRef.current < 300) {
      return;
    }
    setDropdownOpen((prev) => !prev);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#081323]/95 backdrop-blur-md">
      {/* Subtle Ambient Header Backlighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-12 left-1/4 h-28 w-72 rounded-full bg-[#00E5FF]/10 blur-3xl" />
        <div className="absolute -top-12 right-1/4 h-28 w-72 rounded-full bg-[#D946EF]/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.3) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.3) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      {/* Slim Top Store Highlights Bar */}
      <div className="relative z-10 border-b border-white/10 bg-gradient-to-r from-[#060E1A] via-[#10223B] to-[#060E1A] px-4 py-1.5 text-[11px] font-medium text-[#CBD5E1]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-6 gap-y-1 sm:justify-between lg:px-2 xl:px-4">
          <span className="inline-flex items-center gap-1.5 text-white">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D6B45A]" />
            <span>สินค้าแท้ 100% ประกันศูนย์ไทยทุกชิ้น</span>
          </span>
          <div className="hidden items-center gap-5 md:flex">
            <span className="inline-flex items-center gap-1.5 text-[#00E5FF]">
              <Sparkles className="h-3.5 w-3.5 text-[#D6B45A]" />
              <span>จับคู่เมาส์ + คีย์บอร์ด ลดทันที 15%</span>
            </span>
            <span aria-hidden="true" className="text-white/25">
              |
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-[#D946EF]" />
              <span>ส่งฟรีเมื่อช้อปครบ 2,500.- หรือนัดรับฟรีที่วิทยาลัยอาชีวศึกษาเอเซีย</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="relative z-20 mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-6 lg:px-5 xl:gap-3 xl:px-8">
        {/* Zone 1: Brand Lockup with Subtitle & Glow */}
        <button
          type="button"
          onClick={() => handleSelectPage(PageId.Home)}
          className="group flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D6B45A] sm:gap-2.5 xl:gap-3"
        >
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-xl bg-gradient-to-tr from-[#D6B45A]/35 via-[#00E5FF]/25 to-[#D946EF]/30 opacity-70 blur-sm transition-opacity group-hover:opacity-100"
            />
            <StoreImage
              src={STORE_ASSETS.logo}
              alt="GEAR PRO STORE"
              loading="eager"
              compact
              className="relative h-10 w-10 shrink-0 rounded-lg border-2 border-[#D6B45A] object-cover shadow-[0_0_16px_rgba(214,180,90,0.3)] transition-transform duration-200 group-hover:scale-105 sm:h-11 sm:w-11 xl:h-12 xl:w-12"
            />
          </div>
          <div>
            <span className="block font-display text-sm font-extrabold tracking-wide text-[#D6B45A] transition-colors group-hover:text-white sm:text-lg xl:text-xl">
              GEAR PRO <span className="text-white">STORE</span>
            </span>
            <span className="hidden text-[9px] font-semibold tracking-[0.14em] text-[#00E5FF] uppercase sm:block xl:text-[10px]">
              Esports &amp; Desk Peripherals
            </span>
          </div>
        </button>

        {/* Zone 2: Framed Nav Rail with Dropdown Menu & Sliding Active Indicator */}
        <nav
          aria-label="เมนูหลัก"
          className="hidden items-center gap-0.5 rounded-xl border border-[#D6B45A]/30 bg-[#0B192C]/85 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] xl:flex xl:gap-0.5 2xl:gap-1 2xl:p-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;

            if (item.isDropdown) {
              return (
                <div
                  key={item.id}
                  ref={dropdownRef}
                  className="relative"
                  onMouseEnter={handleDropdownMouseEnter}
                  onMouseLeave={handleDropdownMouseLeave}
                >
                  <button
                    type="button"
                    onClick={handleDropdownButtonClick}
                    aria-expanded={dropdownOpen}
                    aria-haspopup="menu"
                    className={`relative inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-1.5 py-2 text-[11px] font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] xl:px-1.5 xl:text-[11px] 2xl:gap-1.5 2xl:px-2.5 2xl:text-[12.5px] ${
                      isActive || dropdownOpen
                        ? 'text-white'
                        : 'text-[#CBD5E1] hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-indicator"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg border border-[#FF6B35]/80 bg-gradient-to-r from-[#2A1018] via-[#3A1620] to-[#152A42] shadow-[0_0_16px_rgba(255,87,34,0.3)]"
                      />
                    )}

                    <Icon
                      className="relative z-10 h-3.5 w-3.5 shrink-0 fill-[#FF5722]/80 text-[#FFD54F]"
                      aria-hidden="true"
                    />
                    <span className="relative z-10">{item.label}</span>
                    <ChevronDown
                      className={`relative z-10 h-3.5 w-3.5 shrink-0 text-[#FFD54F] transition-transform duration-200 ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />

                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute right-2.5 bottom-0 left-2.5 z-10 h-[2px] rounded-full bg-gradient-to-r from-[#FF5722] via-[#FFD54F] to-[#00E5FF]"
                      />
                    )}
                  </button>

                  {/* 7-Category Dropdown Panel */}
                  <AnimatePresence>
                    {dropdownOpen && (
                      <motion.div
                        role="menu"
                        aria-label="สินค้าขายดีทั้งหมด 7 ประเภท"
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        className="absolute top-full left-0 z-50 mt-2.5 w-[355px] overflow-hidden rounded-xl border border-[#FF6B35]/70 bg-[#0B192C]/98 shadow-[0_18px_48px_rgba(0,0,0,0.65),0_0_24px_rgba(255,87,34,0.22)] backdrop-blur-xl"
                      >
                        {/* Top Flame Header */}
                        <div className="border-b border-white/10 bg-gradient-to-r from-[#2A0E16] via-[#152A42] to-[#0B192C] px-4 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#FFD54F]">
                              <Flame className="h-3.5 w-3.5 fill-[#FF5722] text-[#FFD54F]" />
                              <span>สินค้าขายดีทั้งหมด · 7 ประเภท</span>
                            </span>
                            <span className="font-mono-num rounded bg-[#FF5722]/20 px-2 py-0.5 text-[10px] font-bold text-[#FF9800]">
                              {PRODUCTS.length} รุ่นแท้
                            </span>
                          </div>
                        </div>

                        <div className="p-2">
                          {/* View All 7 Categories */}
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => handleChooseGroup('ALL')}
                            className={`mb-1.5 flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                              isActive && selectedBestsellerGroup === 'ALL'
                                ? 'border-[#FF5722]/80 bg-gradient-to-r from-[#7F1D1D]/70 to-[#9A3412]/50 text-white'
                                : 'border-white/10 bg-[#152A42]/70 text-white hover:border-[#D6B45A] hover:bg-[#152A42]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#FFD54F]/50 bg-[#0B192C] text-[#FFD54F]">
                                <Layers className="h-3.5 w-3.5" />
                              </span>
                              <span>
                                <span className="block text-xs font-bold">ดูสินค้าขายดีทั้งหมด 7 ประเภท</span>
                                <span className="block text-[10px] text-[#CBD5E1]">
                                  รวมทุกหมวดหมู่สินค้าในร้านหน้าเดียว
                                </span>
                              </span>
                            </span>
                            <span className="font-mono-num text-[11px] font-bold text-[#FFD54F]">
                              {PRODUCTS.length}
                            </span>
                          </button>

                          {/* 7 Specific Categories */}
                          <div className="space-y-0.5">
                            {SEVEN_PRODUCT_GROUPS.map((group) => {
                              const GroupIcon = GROUP_ICONS[group.id];
                              const count = SEVEN_GROUP_COUNTS[group.id];
                              const isSelected =
                                isActive && selectedBestsellerGroup === group.id;

                              return (
                                <button
                                  key={group.id}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => handleChooseGroup(group.id)}
                                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                                    isSelected
                                      ? 'border border-[#00E5FF]/60 bg-[#152A42] text-white'
                                      : 'border border-transparent text-[#CBD5E1] hover:border-white/10 hover:bg-[#152A42]/80 hover:text-white'
                                  }`}
                                >
                                  <span className="flex min-w-0 items-center gap-2.5">
                                    <span
                                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 bg-[#081323]"
                                      style={{ color: group.accent }}
                                    >
                                      <GroupIcon className="h-3.5 w-3.5" />
                                    </span>
                                    <span className="min-w-0">
                                      <span className="block truncate text-xs font-bold text-white">
                                        {group.labelTh}
                                      </span>
                                      <span className="block truncate text-[10px] text-[#94A3B8]">
                                        {group.labelEn}
                                      </span>
                                    </span>
                                  </span>
                                  <span className="font-mono-num ml-2 shrink-0 rounded border border-white/10 bg-[#081323] px-2 py-0.5 text-[11px] font-semibold text-[#D6B45A]">
                                    {count} รุ่น
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                className={`relative inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-1.5 py-2 text-[11px] font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] xl:px-1.5 xl:text-[11px] 2xl:gap-1.5 2xl:px-2.5 2xl:text-[12.5px] ${
                  isActive
                    ? 'text-white'
                    : item.limited
                      ? 'text-[#F5DE96] hover:bg-[#D6B45A]/10 hover:text-white'
                      : 'text-[#CBD5E1] hover:bg-white/5 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`absolute inset-0 rounded-lg border shadow-[0_0_16px_rgba(214,180,90,0.22)] ${
                      item.limited
                        ? 'border-[#D6B45A] bg-gradient-to-r from-[#2B200B] via-[#3A2B0E] to-[#152A42]'
                        : 'border-[#D6B45A]/75 bg-gradient-to-r from-[#152A42] via-[#1C3858] to-[#152A42]'
                    }`}
                  />
                )}

                <Icon
                  className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                    item.hot
                      ? 'text-[#FF6B35]'
                      : item.limited
                        ? 'text-[#D6B45A]'
                        : isActive
                          ? 'text-[#00E5FF]'
                          : 'text-[#D6B45A]/80'
                  }`}
                  aria-hidden="true"
                />
                <span className="relative z-10">{item.label}</span>

                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 bottom-0 left-2.5 z-10 h-[2px] rounded-full bg-gradient-to-r from-[#D6B45A] via-[#00E5FF] to-[#D946EF]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Cart CTA, Mobile Menu & Far-Right Music + Volume Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenCart}
            className="group relative inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 overflow-hidden rounded-xl border border-[#D6B45A] bg-gradient-to-r from-[#152A42] to-[#1B3452] px-2 py-2 text-xs font-semibold text-white whitespace-nowrap shadow-[0_0_14px_rgba(214,180,90,0.18)] transition-all duration-200 hover:border-[#00E5FF] hover:shadow-[0_0_22px_rgba(0,229,255,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] sm:gap-2 sm:px-3 xl:min-h-[42px] xl:gap-2 xl:px-3.5 xl:text-sm"
          >
            <ShoppingBag
              className="h-4 w-4 text-[#D6B45A] transition-transform duration-200 group-hover:scale-110"
              aria-hidden="true"
            />
            <span className="hidden sm:inline">ตะกร้าสินค้า</span>
            <motion.span
              key={cartCount}
              initial={{ scale: 1.3 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.25 }}
              className={`font-mono-num inline-flex min-w-[22px] items-center justify-center rounded-md px-1.5 py-0.5 text-xs font-extrabold sm:min-w-[24px] ${
                cartCount > 0
                  ? 'bg-gradient-to-r from-[#D6B45A] to-[#FFE082] text-[#0B192C]'
                  : 'bg-[#0B192C] text-[#D6B45A]'
              }`}
            >
              {cartCount}
            </motion.span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#D6B45A]/40 bg-[#152A42] text-white xl:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-white/15 xl:block"
          />

          {/* Far-Right Background Music Toggle (with Hover Volume Popup) + Playlist Picker */}
          <div className="flex shrink-0 items-center gap-1.5">
            {/* Hoverable Music Toggle Wrapper + Volume Popup Underneath */}
            <div
              ref={volumeRef}
              className="relative shrink-0"
              onMouseEnter={handleVolumeMouseEnter}
              onMouseLeave={handleVolumeMouseLeave}
            >
              <button
                type="button"
                onClick={onToggleMusic}
                aria-pressed={isMusicPlaying}
                aria-label={
                  isMusicPlaying
                    ? `ปิดเพลง: ${currentTrackLabel} (ชี้เพื่อปรับระดับเสียง)`
                    : `เปิดเพลง: ${currentTrackLabel} (ชี้เพื่อปรับระดับเสียง)`
                }
                title={
                  isMusicPlaying
                    ? `กำลังเล่น: ${currentTrackLabel} — ชี้เพื่อเพิ่ม/ลดเสียง`
                    : `เปิดเพลง: ${currentTrackLabel} — ชี้เพื่อเพิ่ม/ลดเสียง`
                }
                className={`group relative inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] xl:min-h-[42px] xl:px-3.5 ${
                  isMusicPlaying
                    ? 'border-[#00E5FF] bg-gradient-to-r from-[#0E2942] via-[#152A42] to-[#241742] text-white shadow-[0_0_18px_rgba(0,229,255,0.28)]'
                    : 'border-white/20 bg-[#0B192C]/90 text-[#CBD5E1] hover:border-[#D6B45A] hover:text-white'
                }`}
              >
                <Music
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isMusicPlaying
                      ? 'text-[#00E5FF]'
                      : 'text-[#94A3B8] group-hover:text-[#D6B45A]'
                  }`}
                  aria-hidden="true"
                />

                {/* Animated 3-bar equalizer indicator while music is active */}
                {isMusicPlaying && musicVolume > 0 && (
                  <span
                    aria-hidden="true"
                    className="flex h-3.5 items-end gap-[2px]"
                  >
                    <motion.span
                      animate={{ scaleY: [0.35, 1, 0.45] }}
                      transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut' }}
                      className="h-full w-[2.5px] origin-bottom rounded-full bg-[#00E5FF]"
                    />
                    <motion.span
                      animate={{ scaleY: [0.9, 0.35, 0.95] }}
                      transition={{ duration: 0.55, repeat: Infinity, ease: 'easeInOut', delay: 0.15 }}
                      className="h-full w-[2.5px] origin-bottom rounded-full bg-[#D6B45A]"
                    />
                    <motion.span
                      animate={{ scaleY: [0.45, 0.9, 0.3] }}
                      transition={{ duration: 0.65, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
                      className="h-full w-[2.5px] origin-bottom rounded-full bg-[#D946EF]"
                    />
                  </span>
                )}

                <span className="hidden 2xl:inline">
                  {isMusicPlaying ? 'ปิดเพลง' : 'เปิดเพลง'}
                </span>
              </button>

              {/* Hover Volume Popup directly below the Music Button */}
              <AnimatePresence>
                {volumePopupOpen && (
                  <motion.div
                    role="dialog"
                    aria-label="ปรับระดับเสียงเพลง"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute top-full right-0 z-50 pt-2"
                  >
                    <div className="w-[260px] overflow-hidden rounded-xl border border-[#00E5FF]/65 bg-[#0B192C]/98 p-3.5 shadow-[0_18px_44px_rgba(0,0,0,0.75),0_0_24px_rgba(0,229,255,0.22)] backdrop-blur-xl">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#D6B45A]">
                          ปรับระดับเสียงเพลง
                        </span>
                        <span className="font-mono-num rounded bg-[#152A42] px-2 py-0.5 text-[11px] font-extrabold text-[#00E5FF]">
                          {musicVolume}%
                        </span>
                      </div>

                      {/* Volume Down / Bar / Volume Up */}
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onChangeMusicVolume(-5)}
                          disabled={musicVolume <= 0}
                          aria-label={`ลดเสียงเพลงทีละ 5% (ปัจจุบัน ${musicVolume}%)`}
                          title="ลดเสียงเพลง (-5%)"
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-[#152A42] px-2.5 text-xs font-bold text-[#CBD5E1] transition-colors hover:border-[#00E5FF] hover:text-[#00E5FF] disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <SpeakerMinusIcon className="h-4 w-4" />
                          <span className="font-mono-num text-[11px]">-5</span>
                        </button>

                        <div
                          aria-hidden="true"
                          className="h-2 flex-1 overflow-hidden rounded-full bg-[#152A42]"
                        >
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#00E5FF] via-[#D6B45A] to-[#D946EF] transition-[width] duration-150"
                            style={{ width: `${musicVolume}%` }}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => onChangeMusicVolume(5)}
                          disabled={musicVolume >= 100}
                          aria-label={`เพิ่มเสียงเพลงทีละ 5% (ปัจจุบัน ${musicVolume}%)`}
                          title="เพิ่มเสียงเพลง (+5%)"
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-[#152A42] px-2.5 text-xs font-bold text-[#CBD5E1] transition-colors hover:border-[#00E5FF] hover:text-[#00E5FF] disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <SpeakerPlusIcon className="h-4 w-4" />
                          <span className="font-mono-num text-[11px]">+5</span>
                        </button>
                      </div>

                      <p className="mt-2.5 truncate border-t border-white/10 pt-2 text-[10px] text-[#94A3B8]">
                        {isMusicPlaying ? 'กำลังเล่น' : 'พักเพลงอยู่'} · {currentTrackLabel}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Playlist Switcher Button + Popover */}
            <div ref={playlistRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setVolumePopupOpen(false);
                  setPlaylistOpen((prev) => !prev);
                }}
                aria-expanded={playlistOpen}
                aria-haspopup="menu"
                aria-label={`เพลย์ลิสต์เพลง (${activeTrackIndex + 1}/${YOUTUBE_PLAYLIST.length})`}
                title={`เลือกเพลงในเพลย์ลิสต์ (${activeTrackIndex + 1}/${YOUTUBE_PLAYLIST.length})`}
                className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors xl:min-h-[42px] ${
                  playlistOpen
                    ? 'border-[#D6B45A] bg-[#152A42] text-[#D6B45A]'
                    : 'border-white/20 bg-[#0B192C]/90 text-[#CBD5E1] hover:border-[#00E5FF] hover:text-white'
                }`}
              >
                <ListMusic className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-mono-num hidden text-[11px] sm:inline">
                  {activeTrackIndex + 1}/{YOUTUBE_PLAYLIST.length}
                </span>
              </button>

              <AnimatePresence>
                {playlistOpen && (
                  <motion.div
                    role="menu"
                    aria-label="เพลย์ลิสต์เพลงหน้าร้าน"
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="absolute top-full right-0 z-50 mt-2 w-[310px] overflow-hidden rounded-xl border border-[#00E5FF]/60 bg-[#0B192C]/98 shadow-[0_18px_44px_rgba(0,0,0,0.72),0_0_24px_rgba(0,229,255,0.2)] backdrop-blur-xl sm:w-[340px]"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 bg-[#152A42]/80 px-3.5 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D6B45A]">
                        <ListMusic className="h-3.5 w-3.5 text-[#00E5FF]" />
                        <span>เพลย์ลิสต์เพลง ({YOUTUBE_PLAYLIST.length} เพลง)</span>
                      </span>
                      <button
                        type="button"
                        onClick={onNextTrack}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-[#0B192C] px-2 py-1 text-[11px] font-semibold text-[#00E5FF] transition-colors hover:border-[#00E5FF] hover:text-white"
                      >
                        <SkipForward className="h-3 w-3" />
                        <span>เพลงถัดไป</span>
                      </button>
                    </div>

                    <div className="space-y-1 p-2">
                      {YOUTUBE_PLAYLIST.map((track, idx) => {
                        const isSelected = idx === activeTrackIndex;
                        return (
                          <button
                            key={track.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              onSelectTrack(idx);
                              setPlaylistOpen(false);
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                              isSelected
                                ? 'border-[#00E5FF]/70 bg-[#152A42] text-white'
                                : 'border-transparent text-[#CBD5E1] hover:border-white/10 hover:bg-[#152A42]/70 hover:text-white'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                                  isSelected
                                    ? 'bg-[#00E5FF]/20 text-[#00E5FF]'
                                    : 'bg-[#081323] text-[#94A3B8]'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-white">
                                  {track.title}
                                </p>
                                <p className="truncate text-[10px] text-[#94A3B8]">
                                  {track.artist}
                                </p>
                              </div>
                            </div>

                            {isSelected && (
                              <span className="shrink-0 text-[10px] font-bold text-[#00E5FF]">
                                {isMusicPlaying ? 'กำลังเล่น' : 'เลือกอยู่'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Nav Panel */}
      {mobileMenuOpen && (
        <nav
          aria-label="เมนูมือถือ"
          className="relative z-20 border-t border-[#D6B45A]/30 bg-[#0B192C] px-4 py-3 xl:hidden"
        >
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;

              if (item.isDropdown) {
                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-lg border border-[#FF6B35]/35 bg-[#101F35]"
                  >
                    <button
                      type="button"
                      onClick={() => setMobileBestsellersOpen((prev) => !prev)}
                      aria-expanded={mobileBestsellersOpen}
                      className={`flex min-h-[44px] w-full items-center justify-between px-3.5 text-sm font-semibold transition-colors ${
                        isActive ? 'text-[#FFD54F]' : 'text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-[#FF6B35]" />
                        <span>{item.label}</span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#FFD54F] transition-transform duration-200 ${
                          mobileBestsellersOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {mobileBestsellersOpen && (
                      <div className="space-y-1 border-t border-white/10 bg-[#081323] p-2">
                        <button
                          type="button"
                          onClick={() => handleChooseGroup('ALL')}
                          className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-bold ${
                            isActive && selectedBestsellerGroup === 'ALL'
                              ? 'bg-[#7F1D1D]/70 text-[#FFD54F]'
                              : 'text-white hover:bg-[#152A42]'
                          }`}
                        >
                          <span>ทั้งหมด 7 ประเภท</span>
                          <span className="font-mono-num text-[#FFD54F]">
                            {PRODUCTS.length} รุ่น
                          </span>
                        </button>
                        {SEVEN_PRODUCT_GROUPS.map((group) => {
                          const GroupIcon = GROUP_ICONS[group.id];
                          const isSelected =
                            isActive && selectedBestsellerGroup === group.id;
                          return (
                            <button
                              key={group.id}
                              type="button"
                              onClick={() => handleChooseGroup(group.id)}
                              className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-medium ${
                                isSelected
                                  ? 'bg-[#152A42] text-[#00E5FF]'
                                  : 'text-[#CBD5E1] hover:bg-[#152A42] hover:text-white'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2">
                                <GroupIcon
                                  className="h-3.5 w-3.5"
                                  style={{ color: group.accent }}
                                />
                                <span>{group.labelTh}</span>
                              </span>
                              <span className="font-mono-num text-[11px] text-[#D6B45A]">
                                {SEVEN_GROUP_COUNTS[group.id]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-lg px-3.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border border-[#D6B45A]/60 bg-[#152A42] text-[#D6B45A]'
                      : 'text-[#CBD5E1] hover:bg-[#152A42]/60 hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${
                        item.hot
                          ? 'text-[#FF6B35]'
                          : item.limited
                            ? 'text-[#D6B45A]'
                            : 'text-[#00E5FF]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {isActive && <span className="text-xs text-[#00E5FF]">กำลังดู</span>}
                </button>
              );
            })}

            {/* Touch-friendly Music Volume Row inside Mobile Menu */}
            <div className="mt-1.5 flex items-center justify-between rounded-lg border border-white/15 bg-[#101F35] px-3.5 py-2.5">
              <span className="text-xs font-semibold text-[#D6B45A]">
                ระดับเสียงเพลง
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeMusicVolume(-5)}
                  disabled={musicVolume <= 0}
                  aria-label={`ลดเสียงเพลง (ปัจจุบัน ${musicVolume}%)`}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-[#0B192C] px-2.5 text-xs font-bold text-[#CBD5E1] hover:border-[#00E5FF] hover:text-white disabled:opacity-35"
                >
                  <SpeakerMinusIcon className="h-3.5 w-3.5" />
                  <span className="font-mono-num">-5</span>
                </button>
                <span className="font-mono-num min-w-[38px] text-center text-xs font-bold text-[#00E5FF]">
                  {musicVolume}%
                </span>
                <button
                  type="button"
                  onClick={() => onChangeMusicVolume(5)}
                  disabled={musicVolume >= 100}
                  aria-label={`เพิ่มเสียงเพลง (ปัจจุบัน ${musicVolume}%)`}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-[#0B192C] px-2.5 text-xs font-bold text-[#CBD5E1] hover:border-[#00E5FF] hover:text-white disabled:opacity-35"
                >
                  <SpeakerPlusIcon className="h-3.5 w-3.5" />
                  <span className="font-mono-num">+5</span>
                </button>
              </div>
            </div>
          </div>
        </nav>
      )}
      <RgbLightStrip variant="edge" className="relative z-10" />
    </header>
  );
};
