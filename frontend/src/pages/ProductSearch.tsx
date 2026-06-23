import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchProducts } from "../api/products";
import { getApiError } from "../api/client";
import { useCartStore } from "../store/cartStore";
import { formatMoney } from "../components/Money";

export const ProductSearch = () => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const add = useCartStore((state) => state.add);

  const products = useQuery({
    queryKey: ["products", search, page],
    queryFn: () => fetchProducts({ search, page, limit: 8 })
  });

  return (
    <section className="page">
      <div className="page-header">
        <h1>Product Search</h1>
        <input
          placeholder="Search by product name"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
      </div>

      {products.isLoading && <p className="muted">Loading products...</p>}
      {products.isError && <p className="error">{getApiError(products.error)}</p>}

      <div className="product-grid">
        {products.data?.items.map((product) => (
          <article className="product-card" key={product._id}>
            <div>
              <h2>{product.name}</h2>
              <p>{formatMoney(product.salePrice)}</p>
              <span className={product.stock > 0 ? "stock" : "stock empty"}>{product.stock} in stock</span>
            </div>
            <button disabled={product.stock < 1} onClick={() => add(product)}>Add</button>
          </article>
        ))}
      </div>

      {products.data && (
        <div className="pager">
          <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span>Page {products.data.page} of {products.data.totalPages || 1}</span>
          <button disabled={page >= products.data.totalPages} onClick={() => setPage((value) => value + 1)}>Next</button>
        </div>
      )}
    </section>
  );
};
