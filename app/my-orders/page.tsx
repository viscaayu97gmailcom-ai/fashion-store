
"use client";
import CustomerSidebar from "../components/CustomerSidebar";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./my-orders.css";

const API_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(
    /\/$/,
    ""
  );

type Order = {
  idOrder: number;
  idCustomer: number;
  recipientName: string;
  phone: string;
  shippingAddress: string;
  paymentMethod: string;
  subtotal: string | number;
  shippingCost: string | number;
  total: string | number;
  status: string;
  createdAt: string;
};

function formatPrice(value: string | number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function MyOrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [customerName, setCustomerName] = useState("");

  const fetchOrders = useCallback(async (token: string) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/orders/my-orders`,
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
          data.message || "Gagal mengambil riwayat pesanan."
        );
      }

      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    const userData = sessionStorage.getItem("authUser");

    if (!token || !userData) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(userData);

      if (String(user.role).toUpperCase() !== "CUSTOMER") {
        router.replace("/login");
        return;
      }

      setCustomerName(user.name || user.fullName || "Customer");
      fetchOrders(token);
    } catch {
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("authUser");
      router.replace("/login");
    }
  }, [router, fetchOrders]);

return (
  <div className="customer-my-orders-layout">
    <CustomerSidebar />

    <main className="my-orders-page">
      <div className="my-orders-breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <span>My Orders</span>
      </div>

      <header className="my-orders-header">
        <span className="my-orders-eyebrow">
          YOUR ACCOUNT
        </span>

        <h1>My Orders</h1>

        <p>
          Hello, {customerName}. Here is your order history.
        </p>
      </header>

      <section className="my-orders-content">
        <div className="my-orders-heading">
          <div>
            <span className="my-orders-eyebrow">
              ORDER HISTORY
            </span>
            <h2>Your Purchases</h2>
            <p>{orders.length} orders recorded</p>
          </div>

          <button
            className="my-orders-refresh"
            onClick={() => {
              const token = sessionStorage.getItem("accessToken");
              if (token) fetchOrders(token);
            }}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh Orders"}
          </button>
        </div>

        {error && (
          <div className="my-orders-error">{error}</div>
        )}

        {loading ? (
          <div className="my-orders-empty">
            Loading your orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="my-orders-empty">
            <div className="my-orders-empty-icon">♡</div>
            <h3>No Orders Yet</h3>
            <p>
              You have not placed any orders.
            </p>

            <Link href="/shop" className="my-orders-shop-button">
              Explore Collection
            </Link>
          </div>
        ) : (
          <div className="my-orders-list">
            {orders.map((order) => (
              <article
                className="my-order-card"
                key={order.idOrder}
              >
                <div className="my-order-top">
                  <div>
                    <span>ORDER NUMBER</span>
                    <h3>#{order.idOrder}</h3>
                  </div>

                  <span
                    className={`my-order-status status-${order.status.toLowerCase()}`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="my-order-information">
                  <div>
                    <span>Order Date</span>
                    <strong>{formatDate(order.createdAt)}</strong>
                  </div>

                  <div>
                    <span>Payment Method</span>
                    <strong>
                      {order.paymentMethod === "BANK_TRANSFER"
                        ? "Bank Transfer"
                        : "Cash on Delivery"}
                    </strong>
                  </div>

                  <div>
                    <span>Recipient</span>
                    <strong>{order.recipientName}</strong>
                  </div>

                  <div>
                    <span>Shipping Address</span>
                    <strong>{order.shippingAddress}</strong>
                  </div>
                </div>

                <div className="my-order-bottom">
                  <div>
                    <span>Total Payment</span>
                    <strong>
                      {formatPrice(order.total)}
                    </strong>
                  </div>

                  <Link
                    href={`/my-orders/${order.idOrder}`}
                    className="my-order-detail-button"
                  >
                    View Details
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="my-orders-back">
          <Link href="/shop">← Continue Shopping</Link>
        </div>
      </section>
       </main>
  </div>
  );
}