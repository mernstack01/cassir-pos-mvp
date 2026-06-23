import { api } from "./client";
import type { AuthUser } from "../types/api";

export const login = async (payload: { tenantId: string; email: string; password: string }) => {
  const { data } = await api.post<{ token: string; user: AuthUser }>("/auth/login", payload);
  return data;
};
