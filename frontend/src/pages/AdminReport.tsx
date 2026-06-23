import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSalesReport } from "../api/reports";
import { getApiError } from "../api/client";
import { formatMoney } from "../components/Money";

export const AdminReport = () => {
  const [from, setFrom] = useState(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));

  const report = useQuery({
    queryKey: ["sales-report", from, to],
    queryFn: () => fetchSalesReport({ from, to })
  });

  return (
    <section className="page">
      <div className="page-header">
        <h1>Admin Sales Report</h1>
        <div className="filters">
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </div>
      </div>

      {report.isLoading && <p className="muted">Loading report...</p>}
      {report.isError && <p className="error">{getApiError(report.error)}</p>}

      {report.data && (
        <>
          <div className="metrics">
            <div><span>Revenue</span><strong>{formatMoney(report.data.totalRevenue)}</strong></div>
            <div><span>Margin</span><strong>{formatMoney(report.data.totalMargin)}</strong></div>
            <div><span>Orders</span><strong>{report.data.orderCount}</strong></div>
            <div><span>Cache</span><strong>{report.data.cached ? "Hit" : "Miss"}</strong></div>
          </div>
          <h2>Top Selling Products</h2>
          <div className="table">
            {report.data.topSellingProducts.map((product) => (
              <div className="table-row" key={product.productId}>
                <strong>{product.productName}</strong>
                <span>{product.quantitySold} sold</span>
                <span>{formatMoney(product.revenue)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
};
