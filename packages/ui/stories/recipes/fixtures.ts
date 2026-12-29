import type { ActionNeededItem } from '../../src/components/molecules/action-needed.tsx';
import type { Product } from './collection-list.tsx';
import type { CreateProductPageProps } from './create-form.tsx';
import type { Metrics, RecentOrder } from './dashboard-overview.tsx';
import type { Customer } from './entity-detail-edit.tsx';
import type { ShopSettings } from './settings.tsx';

// The data of the screen recipe stories. The generated skill reference holds
// only the page files, so keep fixtures out of them.

export const products: Product[] = [
  { id: '1', name: 'Linen shirt', status: 'Published', stock: 48, price: 5900 },
  { id: '2', name: 'Wool scarf', status: 'Published', stock: 112, price: 3450 },
  { id: '3', name: 'Canvas tote bag', status: 'Published', stock: 0, price: 1900 },
  { id: '4', name: 'Leather belt', status: 'Draft', stock: 20, price: 4500 },
  { id: '5', name: 'Rain jacket', status: 'Published', stock: 17, price: 12900 },
  { id: '6', name: 'Merino socks', status: 'Published', stock: 240, price: 1450 },
  { id: '7', name: 'Straw hat', status: 'Archived', stock: 0, price: 2900 },
  { id: '8', name: 'Denim jacket', status: 'Published', stock: 31, price: 9900 },
  { id: '9', name: 'Cotton T-shirt', status: 'Published', stock: 305, price: 1990 },
  { id: '10', name: 'Trail backpack', status: 'Draft', stock: 0, price: 8900 },
  { id: '11', name: 'Suede gloves', status: 'Published', stock: 9, price: 4900 },
  { id: '12', name: 'Knitted beanie', status: 'Published', stock: 76, price: 2450 },
];

export const customer: Customer = {
  id: '214',
  name: 'Hayden Zieme',
  email: 'hayden.zieme@example.com',
  phone: '+43 1 555 0142',
  verified: true,
  createdAt: '2025-03-18T09:24:00Z',
  orderCount: 14,
  totalSpent: 128450,
};

export const taxCategories: CreateProductPageProps['taxCategories'] = [
  { id: 'standard', name: 'Standard rate (20%)' },
  { id: 'reduced', name: 'Reduced rate (10%)' },
  { id: 'zero', name: 'Zero rate' },
];

export const metrics: Metrics = {
  revenue: 4829050,
  revenueChange: 12.4,
  orders: 386,
  ordersChange: 8.1,
  refundRate: 2.3,
  refundRateChange: -0.6,
};

/** A new shop: zero is a real value, and there is no change from zero to show. */
export const emptyMetrics: Metrics = {
  revenue: 0,
  revenueChange: Number.NaN,
  orders: 0,
  ordersChange: Number.NaN,
  refundRate: 0,
  refundRateChange: Number.NaN,
};

export const recentOrders: RecentOrder[] = [
  { code: 'V-1042', customer: 'Hayden Zieme', total: 12900 },
  { code: 'V-1041', customer: 'Robin Okafor', total: 4550 },
  { code: 'V-1040', customer: 'Sasha Lindqvist', total: 23800 },
  { code: 'V-1039', customer: 'Mara Becker', total: 7900 },
];

export const findings: ActionNeededItem[] = [
  {
    key: 'payment-V-1038',
    tone: 'critical',
    title: 'Payment declined',
    description: 'Order V-1038 waits for a new payment method.',
  },
  {
    key: 'stock-tote',
    tone: 'warning',
    title: 'Canvas tote bag is sold out',
    description: 'Customers cannot order it until you add stock.',
  },
];

export const settings: ShopSettings = {
  name: 'Alpine Outfitters',
  supportEmail: 'support@example.com',
  lowStockAlerts: true,
  currency: 'Euro (EUR)',
  timeZone: 'Europe/Vienna',
};
