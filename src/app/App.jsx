import { useEffect, useState } from "react";
import {
  ArrowDownUp,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Leaf,
  LoaderCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  Sprout,
  Truck,
  X,
} from "lucide-react";
import { listRecords } from "../shared/api/httpClient.js";
import { useCatalog, useDebouncedValue } from "../shared/hooks/useCatalog.js";
import ProductForm from "../features/products/ProductForm.jsx";
import ProductDetail from "../features/products/ProductDetail.jsx";
import SupplierForm from "../features/suppliers/SupplierForm.jsx";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

function Status({ active }) {
  return (
    <span className={"status " + (active ? "active" : "inactive")}>
      <span />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

export default function App() {
  const [section, setSection] = useState("products");
  const [searchText, setSearchText] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [notification, setNotification] = useState("");
  const [statistics, setStatistics] = useState(null);
  const debouncedSearch = useDebouncedValue(searchText);
  const productsPage = section === "products";
  const title = productsPage ? "Products" : "Suppliers";
  const { data, loading, error } = useCatalog(
    section,
    {
      q: debouncedSearch,
      page,
      size: 10,
      sort,
      ...(productsPage ? { active: activeFilter } : {}),
    },
    revision,
  );

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      listRecords("products", { size: 1 }, controller.signal),
      listRecords("products", { size: 1, active: true }, controller.signal),
      listRecords("suppliers", { size: 1 }, controller.signal),
    ])
      .then(([products, activeProducts, suppliers]) =>
        setStatistics({
          products: products.totalElements,
          activeProducts: activeProducts.totalElements,
          suppliers: suppliers.totalElements,
        }),
      )
      .catch(() => setStatistics(null));
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!notification) return;
    const timeout = setTimeout(() => setNotification(""), 6000);
    return () => clearTimeout(timeout);
  }, [notification]);

  function navigate(nextSection) {
    setSection(nextSection);
    setSearchText("");
    setActiveFilter("");
    setSort("name");
    setPage(0);
  }
  function saved(message) {
    setDialog(null);
    setNotification(message);
    setRevision((previous) => previous + 1);
  }
  const records = data?.items || [];
  const firstRecord = data?.totalElements ? data.page * data.size + 1 : 0;
  const lastRecord = data
    ? Math.min((data.page + 1) * data.size, data.totalElements)
    : 0;

  return (
    <div className="application">
      <aside className="sidebar">
        <a
          className="brand"
          href="#products"
          onClick={(event) => {
            event.preventDefault();
            navigate("products");
          }}
          aria-label="FreshLoop products"
        >
          <span className="brand-mark">
            <Sprout size={23} strokeWidth={1.8} />
          </span>
          FreshLoop<span className="brand-period">.</span>
        </a>
        <div className="workspace-label">STORE WORKSPACE</div>
        <nav aria-label="Main navigation">
          <button
            className={
              productsPage ? "navigation-item selected" : "navigation-item"
            }
            onClick={() => navigate("products")}
            aria-current={productsPage ? "page" : undefined}
          >
            <Package size={19} />
            Products
            {statistics && (
              <span className="nav-count">{statistics.products}</span>
            )}
          </button>
          <button
            className={
              !productsPage ? "navigation-item selected" : "navigation-item"
            }
            onClick={() => navigate("suppliers")}
            aria-current={!productsPage ? "page" : undefined}
          >
            <Truck size={19} />
            Suppliers
            {statistics && (
              <span className="nav-count">{statistics.suppliers}</span>
            )}
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="store-avatar">
            <Leaf size={20} />
          </div>
          <div>
            <strong>FreshLoop workspace</strong>
            <span>Local development</span>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <ChevronRight size={13} />
            <strong>{title}</strong>
          </div>
          <div className="topbar-right">
            <span className="development-tag">Development</span>
            <span className="date">
              {new Intl.DateTimeFormat("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              }).format(new Date())}
            </span>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <h1>
                {productsPage ? "Product catalog" : "Your suppliers"}
                <span className="heading-period">.</span>
              </h1>
              <p>
                {productsPage
                  ? "Manage product names, units and selling prices."
                  : "Manage delivery partners and their contact details."}
              </p>
            </div>
            <button
              className="button primary"
              onClick={() =>
                setDialog({
                  type: productsPage ? "createProduct" : "createSupplier",
                })
              }
            >
              <Plus size={18} />
              Add {productsPage ? "product" : "supplier"}
            </button>
          </div>
          <section className="summary-grid" aria-label="Catalog overview">
            <div className="summary-card featured">
              <div className="summary-label">
                <Package size={17} />
                Total products
              </div>
              <div className="summary-number">
                {statistics?.products ?? "—"}
                <span>in your catalog</span>
              </div>
              <Package className="summary-art" size={80} strokeWidth={0.8} />
            </div>
            <div className="summary-card">
              <div className="summary-label">
                <CircleCheck size={17} />
                Active products
              </div>
              <div className="summary-number">
                {statistics?.activeProducts ?? "—"}
                <span>available to use</span>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-label">
                <Truck size={17} />
                Supplier partners
              </div>
              <div className="summary-number">
                {statistics?.suppliers ?? "—"}
                <span>in your directory</span>
              </div>
            </div>
          </section>
          <section className="catalog-panel" aria-label={title + " catalog"}>
            <div className="panel-heading">
              <div className="panel-title">
                <h2>All {section}</h2>
                {data && (
                  <span className="result-badge">{data.totalElements}</span>
                )}
              </div>
              <button
                className="text-button"
                onClick={() => setRevision((previous) => previous + 1)}
                disabled={loading}
              >
                <RefreshCw size={15} className={loading ? "spin" : ""} />
                Refresh
              </button>
            </div>
            <div className="toolbar">
              <div className="search-field">
                <Search size={18} />
                <input
                  aria-label={"Search " + section}
                  placeholder={
                    productsPage
                      ? "Search by product name or SKU…"
                      : "Search suppliers…"
                  }
                  maxLength={100}
                  value={searchText}
                  onChange={(event) => {
                    setSearchText(event.target.value);
                    setPage(0);
                  }}
                />
                {searchText && (
                  <button
                    className="icon-button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchText("");
                      setPage(0);
                    }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
              <div className="filters">
                {productsPage && (
                  <div className="select-wrap">
                    <select
                      aria-label="Product status"
                      value={activeFilter}
                      onChange={(event) => {
                        setActiveFilter(event.target.value);
                        setPage(0);
                      }}
                    >
                      <option value="">All statuses</option>
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                    <ChevronDown size={14} />
                  </div>
                )}
                <div className="select-wrap sort-select">
                  <ArrowDownUp size={15} />
                  <select
                    aria-label="Sort catalog"
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value);
                      setPage(0);
                    }}
                  >
                    <option value="name">Name</option>
                    {productsPage && <option value="sku">SKU</option>}
                    <option value="createdAt">Date created</option>
                  </select>
                  <ChevronDown size={14} />
                </div>
              </div>
            </div>
            <div
              className="table-region"
              role="region"
              aria-label={title + " table"}
              tabIndex={0}
              aria-busy={loading}
            >
              {loading ? (
                <div className="table-state" role="status">
                  <LoaderCircle className="spin" size={26} />
                  <h3>Loading {section}</h3>
                  <p>Getting the latest from your store.</p>
                </div>
              ) : error ? (
                <div className="table-state" role="alert">
                  <Box size={28} />
                  <h3>We couldn’t load your {section}</h3>
                  <p>{error.message}</p>
                  <button
                    className="button secondary"
                    onClick={() => setRevision((previous) => previous + 1)}
                  >
                    Try again
                  </button>
                </div>
              ) : records.length === 0 ? (
                <div className="table-state">
                  <span className="empty-icon">
                    {productsPage ? <Package size={28} /> : <Truck size={28} />}
                  </span>
                  <h3>
                    {searchText || activeFilter
                      ? "No matches found"
                      : "A fresh start for your catalog"}
                  </h3>
                  <p>
                    {searchText || activeFilter
                      ? "Try another search or adjust your filters."
                      : "Add your first " +
                        (productsPage
                          ? "product to start organizing your stock."
                          : "supplier to build your delivery directory.")}
                  </p>
                  {!searchText && !activeFilter && (
                    <button
                      className="button secondary"
                      onClick={() =>
                        setDialog({
                          type: productsPage
                            ? "createProduct"
                            : "createSupplier",
                        })
                      }
                    >
                      <Plus size={16} />
                      Add {productsPage ? "product" : "supplier"}
                    </button>
                  )}
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>{productsPage ? "Product" : "Supplier"}</th>
                      <th>{productsPage ? "SKU" : "Contact"}</th>
                      <th>{productsPage ? "Unit" : "Email"}</th>
                      <th>{productsPage ? "Selling price" : "Phone"}</th>
                      <th>Status</th>
                      <th>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record) => (
                      <tr key={record.id}>
                        <td>
                          <button
                            className="record-name"
                            onClick={() =>
                              setDialog(
                                productsPage
                                  ? { type: "detail", productId: record.id }
                                  : { type: "editSupplier", supplier: record },
                              )
                            }
                          >
                            <span
                              className={
                                "record-avatar tone-" +
                                (record.name.charCodeAt(0) % 4)
                              }
                            >
                              {productsPage ? (
                                <Package size={20} strokeWidth={1.5} />
                              ) : (
                                record.name.slice(0, 2).toUpperCase()
                              )}
                            </span>
                            <span>{record.name}</span>
                          </button>
                        </td>
                        <td>
                          {productsPage ? (
                            <span className="sku">{record.sku}</span>
                          ) : (
                            record.contactName || (
                              <span className="muted">—</span>
                            )
                          )}
                        </td>
                        <td>
                          {productsPage ? (
                            <span className="unit">{record.unit}</span>
                          ) : record.email ? (
                            <a
                              className="contact-link"
                              href={"mailto:" + record.email}
                            >
                              {record.email}
                            </a>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        <td className={productsPage ? "price" : ""}>
                          {productsPage
                            ? currency.format(record.sellingPrice)
                            : record.phone || <span className="muted">—</span>}
                        </td>
                        <td>
                          <Status active={record.active} />
                        </td>
                        <td>
                          <button
                            className="row-action"
                            aria-label={
                              (productsPage ? "View " : "Edit ") + record.name
                            }
                            onClick={() =>
                              setDialog(
                                productsPage
                                  ? { type: "detail", productId: record.id }
                                  : { type: "editSupplier", supplier: record },
                              )
                            }
                          >
                            {productsPage ? "View" : "Edit"}
                            <ChevronRight size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <footer className="table-footer">
              <span>
                {!loading && data
                  ? "Showing " +
                    firstRecord +
                    "–" +
                    lastRecord +
                    " of " +
                    data.totalElements +
                    " " +
                    section
                  : " "}
              </span>
              <div className="pagination">
                <button
                  className="icon-button"
                  aria-label="Previous page"
                  disabled={loading || page === 0}
                  onClick={() => setPage((previous) => previous - 1)}
                >
                  <ChevronLeft size={17} />
                </button>
                <span>Page {page + 1}</span>
                <button
                  className="icon-button"
                  aria-label="Next page"
                  disabled={loading || !data || page + 1 >= data.totalPages}
                  onClick={() => setPage((previous) => previous + 1)}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </footer>
          </section>
        </main>
      </div>
      {dialog?.type === "createProduct" && (
        <ProductForm
          onClose={() => setDialog(null)}
          onSuccess={(product) =>
            saved(product.name + " added to your catalog.")
          }
        />
      )}
      {dialog?.type === "detail" && (
        <ProductDetail
          productId={dialog.productId}
          onClose={() => setDialog(null)}
        />
      )}
      {(dialog?.type === "createSupplier" ||
        dialog?.type === "editSupplier") && (
        <SupplierForm
          supplier={dialog.supplier}
          onClose={() => setDialog(null)}
          onSuccess={(supplier) =>
            saved(
              supplier.name +
                (dialog.type === "editSupplier"
                  ? " updated."
                  : " added to your directory."),
            )
          }
          onConflict={() => setRevision((previous) => previous + 1)}
        />
      )}
      {notification && (
        <div className="toast" role="status">
          <CircleCheck size={19} />
          <span>{notification}</span>
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => setNotification("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
