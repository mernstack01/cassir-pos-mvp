import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createOrder } from "../api/orders";
import { getApiError } from "../api/client";
import { useCartStore } from "../store/cartStore";
import { formatMoney } from "../components/Money";

export const Checkout = () => {
  const navigate = useNavigate();
  const { lines, clear } = useCartStore();
  const total = lines.reduce((sum, line) => sum + line.product.salePrice * line.quantity, 0);

  const mutation = useMutation({
    mutationFn: () => createOrder(lines.map((line) => ({ productId: line.product._id, quantity: line.quantity }))),
    onSuccess: (order) => {
      clear();
      navigate(`/receipt/${order._id}`);
    }
  });

  return (
    <section className="page narrow">
      <h1>Checkout</h1>
      <p className="muted">The server will re-read prices and stock before creating the order.</p>
      <div className="summary">
        {lines.map((line) => (
          <div key={line.product._id}>
            <span>{line.product.name} × {line.quantity}</span>
            <strong>{formatMoney(line.product.salePrice * line.quantity)}</strong>
          </div>
        ))}
      </div>
      <div className="total-line">Estimated total <strong>{formatMoney(total)}</strong></div>
      {mutation.isError && <p className="error">Stock/payment setup issue: {getApiError(mutation.error)}</p>}
      <button disabled={!lines.length || mutation.isPending} onClick={() => mutation.mutate()}>
        {mutation.isPending ? "Creating order..." : "Create Order"}
      </button>
      <p className="hint">Orders start as pending_payment. Use the payment webhook to mark them paid before receipt lookup succeeds.</p>
    </section>
  );
};
