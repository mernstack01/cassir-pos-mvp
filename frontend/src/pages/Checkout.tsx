import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createOrder, payOrderInDevelopment } from "../api/orders";
import { getApiError } from "../api/client";
import { useCartStore } from "../store/cartStore";
import { formatMoney } from "../components/Money";
import type { Order } from "../types/api";

export const Checkout = () => {
  const navigate = useNavigate();
  const { lines, clear } = useCartStore();
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const total = lines.reduce((sum, line) => sum + line.product.salePrice * line.quantity, 0);

  const createMutation = useMutation({
    mutationFn: () => createOrder(lines.map((line) => ({ productId: line.product._id, quantity: line.quantity }))),
    onSuccess: (order) => {
      clear();
      setCreatedOrder(order);
    }
  });

  const payMutation = useMutation({
    mutationFn: (orderId: string) => payOrderInDevelopment(orderId),
    onSuccess: (_result, orderId) => {
      navigate(`/receipt/${orderId}`);
    }
  });

  return (
    <section className="page narrow">
      <h1>Checkout</h1>
      <p className="muted">The server will re-read prices and stock before creating the order.</p>

      {createdOrder ? (
        <div className="summary">
          <div>
            <span>Order</span>
            <strong>{createdOrder._id}</strong>
          </div>
          <div>
            <span>Status</span>
            <strong>{createdOrder.status}</strong>
          </div>
          <div className="total-line">Total <strong>{formatMoney(createdOrder.totalAmount)}</strong></div>
          {payMutation.isError && <p className="error">Payment simulation failed: {getApiError(payMutation.error)}</p>}
          <button disabled={payMutation.isPending} onClick={() => payMutation.mutate(createdOrder._id)}>
            {payMutation.isPending ? "Confirming payment..." : "Simulate Payment Webhook"}
          </button>
          <p className="hint">This development helper signs a webhook payload and processes the same payment flow as the provider endpoint.</p>
        </div>
      ) : (
        <>
          <div className="summary">
            {lines.map((line) => (
              <div key={line.product._id}>
                <span>{line.product.name} × {line.quantity}</span>
                <strong>{formatMoney(line.product.salePrice * line.quantity)}</strong>
              </div>
            ))}
          </div>
          <div className="total-line">Estimated total <strong>{formatMoney(total)}</strong></div>
          {createMutation.isError && <p className="error">Stock/payment setup issue: {getApiError(createMutation.error)}</p>}
          <button disabled={!lines.length || createMutation.isPending} onClick={() => createMutation.mutate()}>
            {createMutation.isPending ? "Creating order..." : "Create Order"}
          </button>
          <p className="hint">Orders start as pending_payment. Confirm payment before opening the receipt.</p>
        </>
      )}
    </section>
  );
};
