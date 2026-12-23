export type OrderStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'whatsapp' | 'online' | 'razorpay';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export type FestivalThemeId =
  | 'classic'
  | 'diwali'
  | 'holi'
  | 'christmas'
  | 'megasale';

export interface Product {
  id: string;
  title: string;
  categoryId: string;
  price: number;
  mrp: number;
  imageUrl: string;
  imagePosition?: string;
  imageFilter?: string;
  imageScale?: number;
  description: string;
  fabricCare: string;
  variants: string[];
  stock: number;
  featured?: boolean;
  badgeText?: string;
  isActive?: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  description: string;
  visible: boolean;
  order: number;
}

export interface NavItem {
  id: string;
  label: string;
  target: string; // e.g. '#collection', '#categories', '#craft', 'cat:bedsheets'
  visible: boolean;
  order: number;
}

export interface CartItem {
  productId: string;
  variant: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  title: string;
  categoryId: string;
  variant: string;
  quantity: number;
  price: number;
}

export interface CustomerDetails {
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  note?: string;
}

export interface Order {
  id: string; // Human-readable order_code, e.g. TB-1001
  dbId?: string; // Supabase UUID primary key when persisted remotely
  createdAt: string;
  customer: CustomerDetails;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  stockDeducted: boolean;
}

export interface ThemePalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  primaryHover: string;
  primaryContrast: string;
  accent: string;
  accentSoft: string;
  text: string;
  textMuted: string;
  border: string;
  bannerBg: string;
  bannerText: string;
  badgeBg: string;
  badgeText: string;
}

export interface ThemeConfig {
  id: FestivalThemeId;
  name: string;
  description: string;
  palette: ThemePalette;
  announcementText: string;
  offerHighlightText: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaLabel: string;
  festiveLabel: string;
  heroImageUrl: string;
}

export interface PaymentSettings {
  whatsappOrderEnabled: boolean;
  onlinePaymentEnabled: boolean;
  providerName: string; // e.g. 'Razorpay'
  razorpayKeyId: string; // Publishable Key ID ONLY — never store secrets client-side
  upiId: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  logoUrl: string;
  whatsappNumber: string; // Digits with country code, e.g. 919829012345
  supportEmail: string;
  defaultAnnouncementText: string;
  freeShippingThreshold: number;
  cityLocation: string; // Store address
  footerText: string;
}

export interface StoreState {
  products: Product[];
  categories: Category[];
  navItems: NavItem[];
  orders: Order[];
  activeThemeId: FestivalThemeId;
  themes: Record<FestivalThemeId, ThemeConfig>;
  storeSettings: StoreSettings;
  paymentSettings: PaymentSettings;
  wishlist: string[];
  cart: CartItem[];
}
