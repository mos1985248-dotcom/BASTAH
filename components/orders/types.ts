// components/orders/types.ts
export interface OrderDetail {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  fulfillmentMethod?: "PICKUP" | "SHIPPING";
  subtotal: number;
  shippingCost: number;
  codFee: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  shippingCity: string;
  shippingAddress: string;
  store: { nameAr: string; nameEn?: string|null; slug: string };
  items: { nameAr: string; nameEn?: string | null; quantity: number; total: number; image?: string | null }[];
  bankAccount?: { iban: string | null; accountHolder: string | null; bankName: string | null };
  pickupInfo?: { city: string | null; region: string | null; latitude: number | null; longitude: number | null };
  bankTransferSubmittedAt: string | null;
}
