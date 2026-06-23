import { api } from "./client";
import type { Order } from "../types/api";

export const createOrder = async (items: Array<{ productId: string; quantity: number }>) => {
  const { data } = await api.post<{ order: Order }>("/orders", { items });
  return data.order;
};

export const fetchReceipt = async (orderId: string) => {
  const { data } = await api.get<{ order: Order }>(`/orders/${orderId}/receipt`);
  return data.order;
};

export const payOrderInDevelopment = async (orderId: string) => {
  const { data } = await api.post<{ ok: true; duplicate: boolean; paidNow: boolean }>(`/dev/pay-order/${orderId}`);
  return data;
};
