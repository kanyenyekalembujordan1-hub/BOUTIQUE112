export type Category = 'all' | 'vetements' | 'accessoires' | 'soldes';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number; // Pour afficher les soldes
  category: 'vetements' | 'accessoires';
  image: string;
  sizes?: string[];
  colors?: string[];
  rating: number;
  inStock: boolean;
  featured?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

export type OrderStatus = 'en_attente' | 'prepare' | 'en_livraison' | 'recupere' | 'annule';

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: 'guichet' | 'livraison';
  deliveryAddress?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  paymentMethod: 'especes' | 'mobile_money' | 'carte';
  paymentStatus: 'paye' | 'en_attente';
  userId?: string;
}

export interface PaymentSettings {
  airtelMoney: string;
  orangeMoney: string;
  mpesa: string;
  wave: string;
  mtnPay: string;
}

