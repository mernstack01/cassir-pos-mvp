import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { useCartStore } from "../store/cartStore";
import { formatMoney } from "../components/Money";

export const Cart = () => {
  const { lines, setQuantity, remove } = useCartStore();
  const total = lines.reduce((sum, line) => sum + line.product.salePrice * line.quantity, 0);

  return (
    <section className="page">
      <div className="page-header">
        <h1>Cart</h1>
        <Link className="button" to="/checkout">Checkout</Link>
      </div>

      {!lines.length && <p className="muted">Your cart is empty.</p>}

      <div className="table">
        {lines.map((line) => (
          <div className="table-row" key={line.product._id}>
            <strong>{line.product.name}</strong>
            <span>{formatMoney(line.product.salePrice)}</span>
            <input
              type="number"
              min={1}
              value={line.quantity}
              onChange={(event) => setQuantity(line.product._id, Number(event.target.value))}
            />
            <span>{formatMoney(line.product.salePrice * line.quantity)}</span>
            <button className="icon-button" onClick={() => remove(line.product._id)} aria-label="Remove item">
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>

      <div className="total-line">Total <strong>{formatMoney(total)}</strong></div>
    </section>
  );
};
