import { create } from "zustand";
import type { AuthUser } from "../types/api";

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setSession: (token: string, user: AuthUser) => void;
  logout: () => void;
}

const readUser = () => {
  const value = localStorage.getItem("cassir.user");
  return value ? (JSON.parse(value) as AuthUser) : null;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem("cassir.token"),
  user: readUser(),
  setSession: (token, user) => {
    localStorage.setItem("cassir.token", token);
    localStorage.setItem("cassir.user", JSON.stringify(user));
    set({ token, user });
  },
  logout: () => {
    localStorage.removeItem("cassir.token");
    localStorage.removeItem("cassir.user");
    set({ token: null, user: null });
  }
}));
