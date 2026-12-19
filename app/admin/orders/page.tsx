
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import "../admin.css";
import "./orders.css";
import AdminSidebar from "../components/AdminSidebar";

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type Order = {
  idOrder: number;
  idCustomer: number;
  idAddress: number;
  recipientName: string;
  phone: string;
  shippingAddress: string;
  paymentMethod: string;
  subtotal: string;
  shippingCost: string;
  total: string;
  status: string;
  createdAt: string;
};

type FilterStatus =
  | "ALL"
  | "PENDING"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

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

export default function OrdersPage() {
  const router = useRouter();

  const [user, setUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState<FilterStatus>("ALL");

  // Memeriksa login Admin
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

  // Mengambil seluruh pesanan dari Backend
  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    const fetchOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/orders`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Failed to load orders",
          );
        }

        if (!cancelled) {
          setOrders(result as Order[]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load orders",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchOrders();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Logout Admin
  const handleLogout = () => {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("authUser");
    router.replace("/login");
  };

  const filteredOrders =
    filter === "ALL"
      ? orders
      : orders.filter((order) => order.status === filter);

  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order.status === "PENDING",
  ).length;

  const processingOrders = orders.filter(
    (order) => order.status === "PROCESSING",
  ).length;

  const completedOrders = orders.filter(
    (order) => order.status === "DELIVERED",
  ).length;

  if (checking) {
    return <div className="orders-loading">Loading orders...</div>;
  }

  if (!user) return null;

  return (
    <main className="orders-dashboard">
      <AdminSidebar variant="admin" />

      <section className="orders-main">
        <header className="orders-topbar">
          <div>
            <span>ADMINISTRATION</span>
            <h2>Order Management</h2>
          </div>

          <div className="orders-profile">
            <div>
              <strong>{user.name}</strong>
              <span>Administrator</span>
            </div>

            <button onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <div className="orders-heading">
          <div>
            <span>STORE MANAGEMENT</span>
            <h1>All Orders</h1>
            <p>
              Monitor and manage customer orders from your store.
            </p>
          </div>

          <Link href="/admin" className="orders-back-button">
            Back to Dashboard
          </Link>
        </div>

        {/* Order Statistics */}
        <div className="orders-stats">
          <article>
            <span>Total Orders</span>
            <h2>{loading ? "..." : totalOrders}</h2>
            <p>All customer orders</p>
          </article>

          <article>
            <span>Pending</span>
            <h2>{loading ? "..." : pendingOrders}</h2>
            <p>Waiting for processing</p>
          </article>

          <article>
            <span>Processing</span>
            <h2>{loading ? "..." : processingOrders}</h2>
            <p>Orders being prepared</p>
          </article>

          <article>
            <span>Delivered</span>
            <h2>{loading ? "..." : completedOrders}</h2>
            <p>Successfully completed</p>
          </article>
        </div>

        {/* Order List */}
        <section className="orders-list-section">
          <div className="orders-list-heading">
            <div>
              <span>TRANSACTION HISTORY</span>
              <h2>Order List</h2>
            </div>

            <button
              className="orders-refresh-button"
              onClick={() => window.location.reload()}
            >
              Refresh Orders
            </button>
          </div>

          {/* Filter */}
          <div className="orders-filters">
            {(
              [
                "ALL",
                "PENDING",
                "PROCESSING",
                "SHIPPED",
                "DELIVERED",
                "CANCELLED",
              ] as FilterStatus[]
            ).map((status) => (
              <button
                key={status}
                className={
                  filter === status ? "active" : ""
                }
                onClick={() => setFilter(status)}
              >
                {status === "ALL" ? "All Orders" : status}
              </button>
            ))}
          </div>

          {error && (
            <div className="orders-error">
              {error}
            </div>
          )}

          {loading ? (
            <div className="orders-empty">
              Loading orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="orders-empty">
              <h3>No Orders Found</h3>
              <p>
                There are no orders in this category yet.
              </p>
            </div>
          ) : (
            <div className="orders-table-wrapper">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>ORDER ID</th>
                    <th>CUSTOMER</th>
                    <th>ORDER DATE</th>
                    <th>PAYMENT</th>
                    <th>TOTAL</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.idOrder}>
                      <td>
                        <strong>#{order.idOrder}</strong>
                      </td>

                      <td>
                        <strong>{order.recipientName}</strong>
                        <span className="orders-customer-id">
                          Customer #{order.idCustomer}
                        </span>
                      </td>

                      <td>{formatDate(order.createdAt)}</td>

                      <td>{formatPaymentMethod(order.paymentMethod)}</td>

                      <td className="orders-price">
                        {formatCurrency(order.total)}
                      </td>

                      <td>
                        <span
                          className={`orders-status status-${order.status.toLowerCase()}`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <Link
                            href={`/admin/orders/${order.idOrder}`}
                            className="order-detail-link"
  >
                            View Details
                        </Link>
                    </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
