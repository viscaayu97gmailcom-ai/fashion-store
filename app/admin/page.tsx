
"use client";
import AdminSidebar from "./components/AdminSidebar";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "./admin.css";

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type QueueOrder = {
  queueNumber: number;
  idOrder: number;
  idCustomer: number;
  recipientName: string;
  phone: string;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus: string | null;
  status: string;
  subtotal: string;
  shippingCost: string;
  total: string;
  createdAt: string;
  canProcess: boolean;
};

type QueueResponse = {
  totalQueue: number;
  data: QueueOrder[];
};

type DashboardStats = {
  products: number;
  categories: number;
  customers: number;
  orders: number;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

const formatCurrency = (value: string | number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));
};

const formatDate = (value: string) => {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
};
const formatPaymentMethod = (method: string) => {
  switch (method.toUpperCase()) {
    case "BANK_TRANSFER":
      return "Bank Transfer";
    case "COD":
      return "COD";
    default:
      return method.replaceAll("_", " ");
  }
};

export default function AdminDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const [queue, setQueue] = useState<QueueOrder[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [queueError, setQueueError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [processingId, setProcessingId] = useState<number | null>(null);
  const [confirmOrderId, setConfirmOrderId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dashboardStats, setDashboardStats] =
  useState<DashboardStats>({
    products: 0,
    categories: 0,
    customers: 0,
    orders: 0,
  });

const [loadingStats, setLoadingStats] = useState(true);
const [statsError, setStatsError] = useState("");

  // Memeriksa autentikasi Admin
  useEffect(() => {
    const storedToken = sessionStorage.getItem("accessToken");
    const storedUser = sessionStorage.getItem("authUser");

    if (!storedToken || !storedUser) {
      router.replace("/login");
      return;
    }

    try {
      const parsedUser: AdminUser = JSON.parse(storedUser);

      if (parsedUser.role !== "ADMIN") {
        router.replace("/shop");
        return;
      }

      setUser(parsedUser);
      setToken(storedToken);
      setChecking(false);
    } catch {
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("authUser");
      router.replace("/login");
    }
  }, [router]);

  // Mengambil antrean dari Backend
  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    const fetchQueue = async () => {
      setLoadingQueue(true);
      setQueueError("");

      try {
        const response = await fetch(`${API_URL}/orders/queue`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Failed to load order queue",
          );
        }

        if (!cancelled) {
          const queueResult = result as QueueResponse;
          setQueue(queueResult.data);
        }
      } catch (error) {
        if (!cancelled) {
          setQueueError(
            error instanceof Error
              ? error.message
              : "Failed to load order queue",
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingQueue(false);
        }
      }
    };

    fetchQueue();

    return () => {
      cancelled = true;
    };
  }, [token, refreshKey]);


// Mengambil statistik toko dari Backend
useEffect(() => {
  if (!token) return;

  let cancelled = false;

  async function fetchDashboardStats() {
    try {
      setLoadingStats(true);
      setStatsError("");

      const endpoints = [
        "products",
        "categories",
        "customers",
        "orders",
      ];

      const results = await Promise.all(
        endpoints.map(async (endpoint) => {
          const response = await fetch(
            `${API_URL}/${endpoint}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              cache: "no-store",
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(
              data.message ||
              `Gagal mengambil data ${endpoint}`
            );
          }

          if (Array.isArray(data)) {
            return data;
          }

          if (Array.isArray(data.data)) {
            return data.data;
          }

          return [];
        })
      );

      if (!cancelled) {
        setDashboardStats({
          products: results[0].length,
          categories: results[1].length,
          customers: results[2].length,
          orders: results[3].length,
        });
      }
    } catch (error) {
      if (!cancelled) {
        setStatsError(
          error instanceof Error
            ? error.message
            : "Gagal mengambil statistik toko."
        );
      }
    } finally {
      if (!cancelled) {
        setLoadingStats(false);
      }
    }
  }

  fetchDashboardStats();

  return () => {
    cancelled = true;
  };
}, [token, refreshKey]);


  // Admin mengambil pesanan dari antrean
  const handleProcessOrder = async (idOrder: number) => {
    if (!token || processingId !== null) return;

    setProcessingId(idOrder);
setSuccessMessage("");
    setActionError("");

    try {
      const response = await fetch(
        `${API_URL}/orders/${idOrder}/process`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to process order",
        );
      }

setSuccessMessage(
  `Order #${idOrder} berhasil diambil dan sedang diproses.`,
);

      // Memuat ulang antrean setelah berhasil diproses
      setRefreshKey((previous) => previous + 1);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Failed to process order",
      );

      // Memuat ulang antrean untuk mendapatkan status terbaru
      setRefreshKey((previous) => previous + 1);
    } finally {
      setProcessingId(null);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("authUser");
    router.replace("/login");
  };

  const readyOrders = queue.filter(
    (order) => order.canProcess,
  ).length;

  const waitingPaymentOrders = queue.filter(
    (order) => !order.canProcess,
  ).length;

  if (checking) {
    return <div className="admin-loading">Loading dashboard...</div>;
  }

  if (!user) return null;

  return (
    <main className="admin-dashboard">
     <AdminSidebar variant="admin" />

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <span>ADMINISTRATION</span>
            <h2>Dashboard</h2>
          </div>

          <div className="admin-profile">
            <div>
              <strong>{user.name}</strong>
              <span>Administrator</span>
            </div>

            <button onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <div className="admin-welcome">
          <span>WELCOME BACK</span>
          <h1>Hello, {user.name}!</h1>
          <p>
            Welcome to STUDIO administration dashboard.
            Manage your fashion store from here.
          </p>
        </div>

        
{/* STORE OVERVIEW STATISTICS */}
<section className="admin-store-overview">
  <div className="admin-overview-heading">
    <span>STORE OVERVIEW</span>
    <h2>Store Summary</h2>
    <p>Overview of your fashion store performance.</p>
  </div>

  {statsError && (
    <div className="admin-queue-error">
      {statsError}
    </div>
  )}

  <div className="admin-overview-grid">
    <article className="admin-overview-card">
      <span>Total Products</span>
      <h2>
        {loadingStats ? "..." : dashboardStats.products}
      </h2>
      <p>Registered products</p>
    </article>

    <article className="admin-overview-card">
      <span>Total Categories</span>
      <h2>
        {loadingStats ? "..." : dashboardStats.categories}
      </h2>
      <p>Product categories</p>
    </article>

    <article className="admin-overview-card">
      <span>Total Customers</span>
      <h2>
        {loadingStats ? "..." : dashboardStats.customers}
      </h2>
      <p>Registered customers</p>
    </article>

    <article className="admin-overview-card">
      <span>Total Orders</span>
      <h2>
        {loadingStats ? "..." : dashboardStats.orders}
      </h2>
      <p>All recorded orders</p>
    </article>
  </div>
</section>

        {/* Order Queue Statistics */}
        <div className="admin-stats">
          <article className="admin-stat-card">
            <span>Total Pending Orders</span>
            <h2>{loadingQueue ? "..." : queue.length}</h2>
            <p>Orders waiting in queue</p>
          </article>

          <article className="admin-stat-card">
            <span>Ready to Process</span>
            <h2>{loadingQueue ? "..." : readyOrders}</h2>
            <p>Orders ready for Admin</p>
          </article>

          <article className="admin-stat-card">
            <span>Waiting Payment</span>
            <h2>{loadingQueue ? "..." : waitingPaymentOrders}</h2>
            <p>Orders awaiting verification</p>
          </article>

          <article className="admin-stat-card">
            <span>Queue System</span>
            <h2>FIFO</h2>
            <p>First In, First Out</p>
          </article>
        </div>

        {/* Order Queue */}
        <section className="admin-queue-section" id="order-queue">
          <div className="admin-queue-header">
            <div>
              <span>ORDER MANAGEMENT</span>
              <h2>Order Queue</h2>
              <p>
                Manage incoming orders and start processing them.
              </p>
            </div>

            <button
              className="admin-refresh-button"
              onClick={() => setRefreshKey((previous) => previous + 1)}
              disabled={loadingQueue}
            >
              {loadingQueue ? "Loading..." : "Refresh Queue"}
            </button>
          </div>


          {actionError && (
            <div className="admin-queue-error">
              {actionError}
            </div>
          )}

          {queueError && (
            <div className="admin-queue-error">
              {queueError}
            </div>
          )}

          {loadingQueue ? (
            <div className="admin-queue-empty">
              Loading order queue...
            </div>
          ) : queue.length === 0 ? (
            <div className="admin-queue-empty">
              <h3>No Pending Orders</h3>
              <p>
                There are currently no orders waiting in the queue.
              </p>
            </div>
          ) : (
            <div className="admin-queue-list">
              {queue.map((order) => (
                <article
                  className="admin-queue-card"
                  key={order.idOrder}
                >
                  <div className="admin-queue-card-top">
                    <div>
                      <span className="admin-queue-number">
                        QUEUE #{String(order.queueNumber).padStart(3, "0")}
                      </span>
                      <h3>Order #{order.idOrder}</h3>
                    </div>

                    <span className="admin-queue-status">
                      {order.status}
                    </span>
                  </div>

                  <div className="admin-queue-details">
                    <div>
                      <span>Customer</span>
                      <strong>{order.recipientName}</strong>
                    </div>

                    <div>
                      <span>Order Date</span>
                      <strong>{formatDate(order.createdAt)}</strong>
                    </div>

                    <div>
  <span>Payment Method</span>
  <strong>{formatPaymentMethod(order.paymentMethod)}</strong>
</div>

                    <div>
                      <span>Payment Status</span>
                      <strong>
                        {order.paymentStatus || "Not required yet"}
                      </strong>
                    </div>
                  </div>

                  <div className="admin-queue-address">
                    <span>Shipping Address</span>
                    <p>{order.shippingAddress}</p>
                    <p>{order.phone}</p>
                  </div>

                  <div className="admin-queue-total">
                    <div>
                      <span>Subtotal</span>
                      <strong>{formatCurrency(order.subtotal)}</strong>
                    </div>

                    <div>
                      <span>Shipping</span>
                      <strong>
                        {formatCurrency(order.shippingCost)}
                      </strong>
                    </div>

                    <div className="admin-queue-grand-total">
                      <span>Total Order</span>
                      <strong>{formatCurrency(order.total)}</strong>
                    </div>
                  </div>

                  <div className="admin-queue-action">
                    {order.canProcess ? (
                      <button
                        className="admin-process-button"
                        onClick={() => setConfirmOrderId(order.idOrder)}
                        disabled={processingId !== null}
                      >
                        {processingId === order.idOrder
                          ? "Processing..."
                          : "Process Order"}
                      </button>
                    ) : (
                      <button
                        className="admin-process-button"
                        disabled
                      >
                        Waiting for Payment Verification
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        {confirmOrderId !== null && (
  <div
    className="admin-confirm-overlay"
    onClick={() => setConfirmOrderId(null)}
  >
    <div
      className="admin-confirm-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-order-title"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="admin-confirm-icon">
        <span>!</span>
      </div>

      <span className="admin-confirm-label">
        ORDER MANAGEMENT
      </span>

      <h2 id="confirm-order-title">
        Process Order #{confirmOrderId}?
      </h2>

      <p>
        Apakah kamu yakin ingin memproses Order #{confirmOrderId}?
        Setelah dikonfirmasi, pesanan akan masuk ke tahap persiapan.
      </p>

      <div className="admin-confirm-actions">
        <button
          type="button"
          className="admin-confirm-cancel"
          onClick={() => setConfirmOrderId(null)}
        >
          Cancel
        </button>

        <button
          type="button"
          className="admin-confirm-submit"
          disabled={processingId !== null}
          onClick={() => {
            const id = confirmOrderId;
            setConfirmOrderId(null);
            void handleProcessOrder(id);
          }}
        >
          Yes, Process Order
        </button>
      </div>
    </div>
  </div>
)}

{/* MODAL SUKSES PROCESS ORDER */}
{successMessage && (
  <div className="admin-confirm-overlay">
    <div
      className="admin-confirm-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-order-title"
    >
      <div className="admin-confirm-icon">
        <span>✓</span>
      </div>

      <span className="admin-confirm-label">
        ORDER MANAGEMENT
      </span>

      <h2 id="success-order-title">
        Order Processed!
      </h2>

      <p>{successMessage}</p>

      <div className="admin-confirm-actions">
        <button
          type="button"
          className="admin-confirm-submit"
          onClick={() => setSuccessMessage("")}
        >
          OK
        </button>
      </div>
    </div>
  </div>
)}
      </section>
    </main>
  );
}
