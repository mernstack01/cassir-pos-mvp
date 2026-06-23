export type Role = "admin" | "cashier";

export interface AuthUser {
  userId: string;
  tenantId: string;
  role: Role;
  name: string;
  email: string;
}

export interface Product {
  _id: string;
  name: string;
  salePrice: number;
  stock: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  salePrice: number;
  lineTotal: number;
}

export interface Order {
  _id: string;
  items: OrderItem[];
  totalAmount: number;
  status: "pending_payment" | "paid";
  paidAt?: string;
  createdAt: string;
}

export interface SalesReport {
  totalRevenue: number;
  totalMargin: number;
  orderCount: number;
  cached: boolean;
  topSellingProducts: Array<{
    productId: string;
    productName: string;
    quantitySold: number;
    revenue: number;
  }>;
}
