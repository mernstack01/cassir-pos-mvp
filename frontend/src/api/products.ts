import { api } from "./client";
import type { Product } from "../types/api";

export const fetchProducts = async (params: { search: string; page: number; limit: number }) => {
  const { data } = await api.get<{
    items: Product[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  }>("/products", { params });
  return data;
};
