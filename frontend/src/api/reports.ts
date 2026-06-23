import { api } from "./client";
import type { SalesReport } from "../types/api";

export const fetchSalesReport = async (params: { from: string; to: string }) => {
  const { data } = await api.get<SalesReport>("/reports/sales", { params });
  return data;
};
