import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { fetchReceipt } from "../api/orders";
import { getApiError } from "../api/client";
import { formatMoney } from "../components/Money";

export const Receipt = () => {
  const { orderId = "" } = useParams();
  const receipt = useQuery({
    queryKey: ["receipt", orderId],
    queryFn: () => fetchReceipt(orderId),
    enabled: Boolean(orderId),
    retry: false
  });

  return (
    <section className="page narrow">
      <h1>Receipt</h1>
      {receipt.isLoading && <p className="muted">Loading receipt...</p>}
      {receipt.isError && (
        <p className="error">{getApiError(receipt.error)}. The order may still be pending payment.</p>
      )}
      {receipt.data && (
        <div className="receipt">
          <p>Status: <strong>{receipt.data.status}</strong></p>
          {receipt.data.items.map((item) => (
            <div key={item.productId}>
              <span>{item.productName} × {item.quantity}</span>
              <strong>{formatMoney(item.lineTotal)}</strong>
            </div>
          ))}
          <div className="total-line">Paid <strong>{formatMoney(receipt.data.totalAmount)}</strong></div>
        </div>
      )}
    </section>
  );
};
