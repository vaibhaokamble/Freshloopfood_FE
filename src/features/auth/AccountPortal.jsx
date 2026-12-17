import { useEffect, useState } from "react";
import { apiRequest } from "../../shared/api/httpClient.js";
import { roleLabels } from "./accessApi.js";
import { formatCurrency } from "../../shared/formatters/currency.js";

export default function AccountPortal({ user, onLogout }) {
  const supplier = user.role === "SUPPLIER";
  const [page, setPage] = useState(0), [revision, setRevision] = useState(0);
  const [data, setData] = useState(null), [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError("");
    apiRequest("/portal/" + (supplier ? "supplier/orders" : "customer/products") + "?page=" + page,
      { signal: controller.signal }).then(setData).catch(failure => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, [supplier, page, revision]);
  return <div className="account-portal">
    <header className="portal-header">
      <div><strong>FreshLoop</strong><p>{user.store.name} · {roleLabels[user.role]}</p></div>
      <button className="button secondary" onClick={() => onLogout().catch(failure => setError(failure.message))}>Sign out</button>
    </header>
    <main>
      <h1>{supplier ? "Your supply orders" : "Store products"}</h1>
      <p>{supplier ? "Track what this store ordered from you and how much it has received."
        : "Browse the store’s products and selling prices. Contact the store to make a purchase."}</p>
      {error ? <div role="alert"><p>{error}</p><button className="button secondary" onClick={() => setRevision(value => value + 1)}>Try again</button></div>
        : !data ? <p role="status">Loading…</p> : <>
          {!data.items.length && <p>{supplier ? "You have no supply orders yet." : "This store has no products to show yet."}</p>}
          <div className="portal-items">
            {data.items.map((item, index) => <article key={item.reference || item.sku || index} className="access-card">
              <h2>{supplier ? item.productName : item.name}</h2>
              {supplier ? <><p>Order {item.reference} · {item.status.replaceAll("_", " ").toLowerCase()}</p>
                <dl className="detail-list"><div><dt>Ordered</dt><dd>{item.ordered} {item.unit}</dd></div>
                  <div><dt>Received</dt><dd>{item.received} {item.unit}</dd></div>
                  <div><dt>Still to deliver</dt><dd>{item.remaining} {item.unit}</dd></div></dl></>
                : <><p>{item.sku}</p><p><strong>{formatCurrency(item.price)}</strong> per {item.unit}</p></>}
            </article>)}
          </div>
          <div className="access-pagination">
            <button className="button secondary" disabled={page === 0} onClick={() => setPage(value => value - 1)}>Previous</button>
            <span>Page {page + 1} of {Math.max(1, data.totalPages)}</span>
            <button className="button secondary" disabled={page + 1 >= data.totalPages} onClick={() => setPage(value => value + 1)}>Next</button>
          </div>
        </>}
    </main>
  </div>;
}
