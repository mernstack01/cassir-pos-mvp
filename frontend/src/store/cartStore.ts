import { create } from "zustand";
import type { Product } from "../types/api";

export interface CartLine {
  product: Product;
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  add: (product: Product) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  lines: [],
  add: (product) =>
    set((state) => {
      const existing = state.lines.find((line) => line.product._id === product._id);
      if (existing) {
        return {
          lines: state.lines.map((line) =>
            line.product._id === product._id
              ? { ...line, quantity: Math.min(line.quantity + 1, product.stock) }
              : line
          )
        };
      }
      return { lines: [...state.lines, { product, quantity: 1 }] };
    }),
  setQuantity: (productId, quantity) =>
    set((state) => ({
      lines: state.lines
        .map((line) => line.product._id === productId ? { ...line, quantity: Math.max(1, quantity) } : line)
        .filter((line) => line.quantity > 0)
    })),
  remove: (productId) => set((state) => ({ lines: state.lines.filter((line) => line.product._id !== productId) })),
  clear: () => set({ lines: [] })
}));
