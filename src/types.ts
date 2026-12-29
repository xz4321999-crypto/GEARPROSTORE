export enum PageId {
  Home = 'home',
  Catalog = 'catalog',
  Bestsellers = 'bestsellers',
  LimitedEdition = 'limited-edition',
  CategoriesBrands = 'categories-brands',
  Promotions = 'promotions',
  Checkout = 'checkout',
  Tracking = 'tracking',
  Contact = 'contact',
}

export enum CategoryId {
  All = 'all',
  MiceAndPads = 'mice-pads',
  KeyboardsAndCaps = 'keyboards-caps',
  AudioAndMics = 'audio-mics',
  DeskAndCables = 'desk-cables',
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Exclude<CategoryId, CategoryId.All>;
  categoryLabelTh: string;
  categoryLabelEn: string;
  price: number;
  connectivity: string;
  specs: string[];
  descriptionTh: string;
  warranty: string;
  boxContents: string;
  image: string;
  isWirelessHeadset?: boolean;
  isBestseller?: boolean;
}

export interface BestsellerFeature {
  productId: string;
  rank: number;
  taglineTh: string;
  block1Highlight: string;
  block2Specs: { label: string; value: string }[];
  block3UseCase: string;
  block3BoxIncluded: string;
}

export interface PromotionCampaign {
  id: string;
  titleTh: string;
  titleEn: string;
  validityText: string;
  descriptionTh: string;
  highlightMetric: string;
  ctaLabel: string;
  actionType: 'add-bundle' | 'view-catalog' | 'filter-headsets';
}

export interface TemporaryPromotion {
  id: string;
  numberLabel: string;
  titleTh: string;
  titleEn: string;
  periodTh: string;
  detailTh: string;
  specialConditionTh?: string;
  highlightMetric: string;
  ctaLabel: string;
  targetCategory: CategoryId;
  actionMode?: 'category' | 'checkout';
}

export interface FestiveDateEvent {
  id: string;
  nameTh: string;
  nameEn: string;
  dateLabel: string;
  dealTitleTh: string;
  dealDetailTh: string;
  featuredCategory: Exclude<CategoryId, CategoryId.All>;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface TeamMember {
  id: string;
  nameTh: string;
  roleTh: string;
  roleEn: string;
  department: string;
  bioTh: string;
  specialty: string;
  photo?: string;
}

export type ShippingStage = 'preparing' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderTimelineEntry {
  label: string;
  time: string;
  detail: string;
}

export interface AdminSyncStatus {
  attempted: boolean;
  synced: boolean;
  statusCode?: number;
  error?: string;
  syncedAt?: string;
  pdfAttached?: boolean;
  pdfFileName?: string;
}

export interface OrderReceipt {
  orderId: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: 'shipping' | 'pickup';
  address: string;
  customerNote?: string;
  paymentMethod: 'promptpay' | 'bank-transfer';
  items: CartItem[];
  subtotal: number;
  bundleDiscount: number;
  shippingFee: number;
  total: number;
  freeGiftName: string | null;
  status?: 'confirmed' | 'cancelled';
  paymentStatus: 'paid' | 'cancelled';
  paidAt: string;
  paymentSlipDataUrl?: string;
  paymentSlipFileName?: string;
  shippingStage: ShippingStage;
  trackingNumber: string;
  statusHistory: OrderTimelineEntry[];
  cancelledAt?: string;
  cancelledAtMs?: number;
  cancelledBy?: 'customer' | 'admin';
  cancelReason?: string;
  adminSync?: AdminSyncStatus;
}

export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  deliveryMethod: 'shipping' | 'pickup';
  address: string;
  customerNote?: string;
  paymentMethod: 'promptpay' | 'bank-transfer';
  transferConfirmed: boolean;
  paidAt: string;
  paymentSlipDataUrl?: string;
  paymentSlipFileName?: string;
  items: CartItem[];
  bundleDiscount: number;
  freeGiftName: string | null;
}

export interface FetchedReceiptPayload {
  source: 'admin-receipt-api' | 'admin-orders-api' | 'store-order';
  sourceLabel: string;
  receiptNumber: string;
  order: OrderReceipt;
  receiptDate?: string;
  notes?: string;
  adminPdfBase64?: string;
  adminPdfFileName?: string;
}
