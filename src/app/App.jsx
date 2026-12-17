import { useEffect, useState, useCallback } from "react";
import ApplicationShell from "./layouts/ApplicationShell.jsx";
import { canNavigate } from "./navigation/workspaceNavigation.js";
import {
  ArrowDownUp,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  Truck,
  X,
} from "lucide-react";
import { listRecords } from "../shared/api/httpClient.js";
import { useCatalog, useDebouncedValue } from "../shared/hooks/useCatalog.js";
import ProductForm from "../features/products/ProductForm.jsx";
import ProductDetail from "../features/products/ProductDetail.jsx";
import ProductsPage from "../features/products/ProductsPage.jsx";
import SupplierForm from "../features/suppliers/SupplierForm.jsx";
import SupplierDetail from "../features/suppliers/SupplierDetail.jsx";
import SuppliersPage from "../features/suppliers/SuppliersPage.jsx";
import CatalogDeleteConfirmation from "../shared/components/CatalogDeleteConfirmation.jsx";
import ReceivingPage from "../features/inventory/ReceivingPage.jsx";
import SupplierReturnsPage from '../features/inventory/SupplierReturnsPage.jsx';
import PurchaseOrdersPage from "../features/purchasing/PurchaseOrdersPage.jsx";
import InventoryPage from "../features/inventory/InventoryPage.jsx";
import SalesPage from "../features/sales/SalesPage.jsx";
import WastePage from "../features/waste/WastePage.jsx";
import RiskPage from "../features/risk/RiskPage.jsx";
import DashboardPage from "../features/dashboard/DashboardPage.jsx";
import SignInPage from "../features/auth/SignInPage.jsx";
import SignUpPage from "../features/auth/SignUpPage.jsx";
import EmailVerificationPage from "../features/auth/EmailVerificationPage.jsx";
import PasswordResetPage from "../features/auth/PasswordResetPage.jsx";
import JoinAccountPage from "../features/auth/JoinAccountPage.jsx";
import TeamPage from "../features/auth/TeamPage.jsx";
import AccountPortal from "../features/auth/AccountPortal.jsx";
import AuthenticationLayout from "../features/auth/AuthenticationLayout.jsx";
import { currentUser, signOut } from "../features/auth/authApi.js";
import { PageHeader } from "../shared/components/PageHeader.jsx";
import { ToastContainer } from "../shared/components/Toast.jsx";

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

function pendingVerificationEmail() {
  try { return sessionStorage.getItem("freshloop:verification-email") || ""; }
  catch { return ""; }
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [joinLink, setJoinLink] = useState(() => window.location.hash);
  const [verificationEmail, setVerificationEmail] = useState(pendingVerificationEmail);
  const [authenticationView, setAuthenticationView] = useState(() =>
    /(?:^|&)(invite|store)=/.test(window.location.hash.slice(1)) ? "join"
      : pendingVerificationEmail() ? "verifyEmail" : "signIn");

  function rememberVerification(email) {
    setVerificationEmail(email);
    try {
      if (email) sessionStorage.setItem("freshloop:verification-email", email);
      else sessionStorage.removeItem("freshloop:verification-email");
    } catch { /* Verification also works when browser storage is unavailable. */ }
  }

  useEffect(() => {
    currentUser(AbortSignal.timeout(5000)).then(setUser).catch(() => setUser(null)).finally(() => setChecking(false));
    const expire = () => { setUser(null); setSessionExpired(true); };
    window.addEventListener("freshloop:session-expired", expire);
    const openJoinLink = () => {
      if (/(?:^|&)(invite|store)=/.test(window.location.hash.slice(1))) {
        setJoinLink(window.location.hash);
        setAuthenticationView("join");
      }
    };
    window.addEventListener("hashchange", openJoinLink);
    return () => {
      window.removeEventListener("freshloop:session-expired", expire);
      window.removeEventListener("hashchange", openJoinLink);
    };
  }, []);

  if (checking) return <div className="sign-in-loading" role="status">Opening FreshLoop…</div>;
  if (!user && authenticationView === "join") return <JoinAccountPage key={joinLink}
    onRegistered={({ email }) => { rememberVerification(email); setAuthenticationView("verifyEmail"); }}
    onBack={() => setAuthenticationView("signIn")} />;
  if (!user && authenticationView === "signUp") return <SignUpPage
    onSignedUp={({ email }) => { rememberVerification(email); setSessionExpired(false); setAuthenticationView("verifyEmail"); }}
    onSignIn={() => setAuthenticationView("signIn")} />;
  if (!user && authenticationView === "verifyEmail") return <EmailVerificationPage
    email={verificationEmail}
    onCodeSent={rememberVerification}
    onCreateStore={() => { rememberVerification(""); setAuthenticationView("signUp"); }}
    onJoin={() => { rememberVerification(""); setAuthenticationView("join"); }}
    onVerified={() => { rememberVerification(""); setAuthNotice("Your email is verified. Sign in to get started."); setAuthenticationView("signIn"); }}
    onBack={() => { rememberVerification(""); setAuthenticationView("signIn"); }} />;
  if (!user && authenticationView === "passwordReset") return <PasswordResetPage
    onComplete={message => { rememberVerification(""); setSessionExpired(false); setAuthNotice(message); setAuthenticationView("signIn"); }}
    onCreateStore={() => { rememberVerification(""); setAuthenticationView("signUp"); }}
    onJoin={() => { rememberVerification(""); setAuthenticationView("join"); }}
    onVerifyEmail={() => { rememberVerification(""); setAuthenticationView("verifyEmail"); }}
    onBack={() => setAuthenticationView("signIn")} />;
  if (!user) return <SignInPage
    onSignedIn={signedIn => { setUser(signedIn); setSessionExpired(false); setAuthNotice(""); }}
    notice={authNotice}
    onForgotPassword={() => { rememberVerification(""); setAuthNotice(""); setAuthenticationView("passwordReset"); }}
    onCreateStore={() => setAuthenticationView("signUp")}
    onJoin={() => setAuthenticationView("join")}
    onVerifyEmail={() => { rememberVerification(""); setAuthenticationView("verifyEmail"); }}
    sessionExpired={sessionExpired} />;
  const logout = async () => { await signOut(); setUser(null); };
  if (authenticationView === "join") return <AuthenticationLayout><section className="sign-in-card">
    <h1>Use your signup link</h1>
    <p>You are signed in as {user.username}. Sign out to create an account using this link.</p>
    {authNotice && <p role="alert">{authNotice}</p>}
    <button className="button primary" onClick={() => logout().catch(error => setAuthNotice(error.message))}>Sign out and continue</button>
    <button className="text-button" onClick={() => {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setAuthenticationView("signIn");
    }}>Keep using my account</button>
  </section></AuthenticationLayout>;
  if (["SUPPLIER", "CUSTOMER"].includes(user.role)) return <AccountPortal user={user} onLogout={logout} />;
  return <Workspace user={user} onLogout={logout} />;
}

function Workspace({ user, onLogout }) {
  const isAdmin = user.role === "ADMIN";
  const isClerk = user.role === "CLERK";
  const [section, setSection] = useState(isClerk ? "sales" : "dashboard");
  const [navigationState, setNavigationState] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [pendingStockChange, setPendingStockChange] = useState(false);
  const debouncedSearch = useDebouncedValue(searchText);

  const showToast = useCallback((notification) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { ...notification, id }]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);
  const productsPage = section === "products";
  const receivingPage = section === "receiving";
  const purchasingPage = section === "purchase-orders";
  const inventoryPage = section === "inventory";
  const returnsPage = section === 'supplier-returns';
  const salesPage = section === "sales";
  const wastePage = section === "waste";
  const riskPage = section === "risk";
  const dashboardPage = section === "dashboard";
  const catalogPage = productsPage || section === "suppliers";
  const title = dashboardPage
    ? "Dashboard"
    : purchasingPage ? "Purchase orders"
    : returnsPage ? 'Supplier returns'
    : receivingPage
    ? "Receive stock"
    : salesPage
      ? "Sales"
      : wastePage
        ? "Waste"
        : inventoryPage
          ? "Inventory"
          : productsPage
            ? "Products"
            : riskPage
              ? "Risk review"
              : "Suppliers";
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
    catalogPage,
  );

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      listRecords("products", { size: 1 }, controller.signal),
      listRecords("products", { size: 1, active: true }, controller.signal),
      ...(isClerk ? [] : [listRecords("suppliers", { size: 1 }, controller.signal)]),
    ])
      .then(([products, activeProducts, suppliers]) =>
        setStatistics({
          products: products.totalElements,
          activeProducts: activeProducts.totalElements,
          suppliers: suppliers?.totalElements,
        }),
      )
      .catch(() => setStatistics(null));
    return () => controller.abort();
  }, [revision, isClerk]);

  useEffect(() => {
    if (!pendingStockChange) return;
    const preventUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", preventUnload);
    return () => window.removeEventListener("beforeunload", preventUnload);
  }, [pendingStockChange]);

  function navigate(nextSection, nextState = null) {
    if (!canNavigate(user.role, nextSection)) return false;
    if (pendingStockChange && nextSection !== section) {
      showToast({
        kind: "warning",
        title: "Action needed",
        message: salesPage
          ? "Recover the unconfirmed sale before leaving Sales."
          : wastePage ? "Recover the unconfirmed disposal before leaving Waste."
          : "Complete or recover the pending receipt or purchase order before leaving.",
      });
      return;
    }
    setSection(nextSection);
    setNavigationState(nextSection === "purchase-orders" ? nextState : null);
    setSearchText("");
    setActiveFilter("");
    setSort("name");
    setPage(0);
    return true;
  }
  function saved(message) {
    setDialog(null);
    showToast({ kind: "success", title: "Saved", message });
    setRevision((previous) => previous + 1);
  }
  function requestSignOut() {
    if (pendingStockChange) {
      showToast({
        kind: "warning",
        title: "Action needed",
        message: salesPage
          ? "Recover the unconfirmed sale before signing out."
          : wastePage ? "Recover the unconfirmed disposal before signing out."
          : "Complete or recover the pending receipt or purchase order before signing out.",
      });
      return;
    }
    onLogout().catch((error) => showToast({ kind: "error", title: "Error", message: error.message }));
  }
  const records = data?.items || [];
  const firstRecord = data?.totalElements ? data.page * data.size + 1 : 0;
  const lastRecord = data
    ? Math.min((data.page + 1) * data.size, data.totalElements)
    : 0;

  return (
    <ApplicationShell user={user} section={section} onNavigate={navigate} onLogout={requestSignOut}
      onAction={action => { if (navigate(action.section) && action.dialog && isAdmin) setDialog({ type: action.dialog }); }}
      onRecord={(resource, record) => { if (navigate(resource)) setDialog(resource === 'products' ? { type: 'detail', productId: record.id } : { type: 'supplierDetail', supplierId: record.id }); }}>
          {!dashboardPage && !productsPage && !inventoryPage && !receivingPage && !salesPage && !riskPage && !wastePage && !returnsPage && section !== 'team' && section !== 'suppliers' && <PageHeader
            title={section === "team" ? "Team & access" : dashboardPage ? "What needs attention today" : title}
            description={
              section === "team" ? "Invite staff and suppliers, manage account access and share customer signup."
                : dashboardPage
                ? "Live stock, recorded transactions and the latest risk estimate."
                : purchasingPage
                ? "Order from suppliers, receive partial deliveries and track what remains."
                : receivingPage
                ? "Record each delivery with its own quantity and expiry date."
                : salesPage
                ? "Choose a product and quantity to record a sale, or open a past sale to see which batches were used."
                : wastePage
                ? "Record stock you disposed of and review its cost by batch."
                : inventoryPage
                ? (isClerk ? "Open a batch to check how much you can sell and see its stock history."
                  : "Open a batch to check its balance, record a physical count or return stock to a supplier.")
                : productsPage
                ? (isAdmin ? "Add products and manage their units, selling prices and reorder settings."
                  : "Look up a product by name or SKU to check its unit and selling price.")
                : riskPage
                ? "Review expiry and potential surplus using recent sales and captured stock."
                : (isAdmin ? "Add suppliers and manage their contact details." : "Find a supplier and view their contact details.")
            }
            actions={
              catalogPage && isAdmin && (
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
              )
            }
          />}
          {section === "team" ? <TeamPage user={user} /> : dashboardPage ? (
            <DashboardPage user={user} onNavigate={navigate}
              onAction={action => { if (navigate(action.section) && action.dialog && isAdmin) setDialog({ type: action.dialog }); }} />
          ) : productsPage ? (
            <ProductsPage isAdmin={isAdmin} revision={revision} onAdd={() => setDialog({ type: 'createProduct' })}
              onOpen={productId => setDialog({ type: 'detail', productId })} />
          ) : section === 'suppliers' ? (
            <SuppliersPage isAdmin={isAdmin} revision={revision} onAdd={() => setDialog({ type: 'createSupplier' })}
              onOpen={supplierId => setDialog({ type: 'supplierDetail', supplierId })} />
          ) : purchasingPage ? (
            <PurchaseOrdersPage
              draft={navigationState}
              onDraftConsumed={() => setNavigationState(null)}
              onPendingChange={setPendingStockChange}
            />
          ) : riskPage ? (
            <RiskPage onNavigate={navigate} />
          ) : receivingPage ? (
            <ReceivingPage
              onNavigate={navigate}
              onPendingChange={setPendingStockChange}
              onReceived={() => setRevision((previous) => previous + 1)}
            />
          ) : returnsPage ? (
            <SupplierReturnsPage />
          ) : salesPage ? (
            <SalesPage onPendingChange={setPendingStockChange} />
          ) : wastePage ? (
            <WastePage onPendingChange={setPendingStockChange} />
          ) : inventoryPage ? (
            <InventoryPage canManage={!isClerk} />
          ) : (
            <>
              <section className="summary-grid" aria-label="Catalog overview">
                {(productsPage
                  ? [
                      ["Products", statistics?.products, "in catalog"],
                      ["Active products", statistics?.activeProducts, "available to use"],
                      ...(!isClerk ? [["Suppliers", statistics?.suppliers, "delivery partners"]] : []),
                    ]
                  : [
                      ["Suppliers", statistics?.suppliers, "delivery partners"],
                      ["Active products", statistics?.activeProducts, "available to use"],
                      ["Products", statistics?.products, "in catalog"],
                    ]
                ).map(([label, value, detail], index) => (
                  <div className={index === 0 ? "summary-card featured" : "summary-card"} key={label}>
                    <span className="summary-label">{label}</span>
                    <div className="summary-number">{value ?? "—"}</div>
                    <span className="summary-detail">{detail}</span>
                  </div>
                ))}
              </section>
              <section
                className="catalog-panel"
                aria-label={title + " catalog"}
              >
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
                        {productsPage ? (
                          <Package size={28} />
                        ) : (
                          <Truck size={28} />
                        )}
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
                      {isAdmin && !searchText && !activeFilter && (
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
                                      : {
                                          type: "supplierDetail",
                                          supplierId: record.id,
                                        },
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
                                : record.phone || (
                                    <span className="muted">—</span>
                                  )}
                            </td>
                            <td>
                              <Status active={record.active} />
                            </td>
                            <td>
                              <button
                                className="row-action"
                                aria-label={"View " + record.name}
                                onClick={() =>
                                  setDialog(
                                    productsPage
                                      ? { type: "detail", productId: record.id }
                                      : {
                                          type: "supplierDetail",
                                          supplierId: record.id,
                                        },
                                  )
                                }
                              >
                                View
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
            </>
          )}
      {(dialog?.type === "createProduct" || dialog?.type === "editProduct") && (
        <ProductForm
          product={dialog.product}
          onClose={() => setDialog(null)}
          onSuccess={(product) =>
            saved(
              product.name +
                (dialog.type === "editProduct"
                  ? " updated."
                  : " added to your catalog."),
            )
          }
          onConflict={() => setRevision((previous) => previous + 1)}
        />
      )}
      {dialog?.type === "detail" && (
        <ProductDetail
          productId={dialog.productId}
          onClose={() => setDialog(null)}
          onEdit={isAdmin ? (product) => setDialog({ type: "editProduct", product }) : null}
          onDelete={isAdmin ? (record) =>
            setDialog({ type: "deleteCatalog", resource: "products", record })
          : null}
        />
      )}
      {dialog?.type === "supplierDetail" && (
        <SupplierDetail
          supplierId={dialog.supplierId}
          onClose={() => setDialog(null)}
          onNavigate={navigate}
          onEdit={isAdmin ? (supplier) => setDialog({ type: "editSupplier", supplier }) : null}
          onDelete={isAdmin ? (record) =>
            setDialog({ type: "deleteCatalog", resource: "suppliers", record })
          : null}
        />
      )}
      {dialog?.type === "deleteCatalog" && (
        <CatalogDeleteConfirmation
          resource={dialog.resource}
          record={dialog.record}
          onClose={() => setDialog(null)}
          onConflict={() => setRevision((previous) => previous + 1)}
          onEdit={(record) =>
            setDialog(
              dialog.resource === "products"
                ? { type: "editProduct", product: record }
                : { type: "editSupplier", supplier: record },
            )
          }
          onSuccess={(record) => {
            setPage(0);
            saved(record.name + " deleted.");
          }}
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
      <ToastContainer notifications={toasts} onDismiss={dismissToast} />
    </ApplicationShell>
  );
}
