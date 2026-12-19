
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import "../../admin.css";
import "../orders.css";
import "./detail.css";
import AdminSidebar from "../../components/AdminSidebar";

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type OrderItem = {
  idOrderItem: number;
  idOrder: number;
  idVariant: number;
  productName: string;
  color: string;
  size: string;
  qty: number;
  unitPrice: string;
};

type Payment = {
  idPayment: number;
  idOrder: number;
  amount: string;
  method: string;
  status: string;
  verifiedById: number | null;
} | null;

type Shipment = {
  idShipment: number;
  idOrder: number;
  courier: string;
  trackingNumber: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
} | null;

type OrderDetail = {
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
  items: OrderItem[];
  payment: Payment;
  shipment: Shipment;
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

const formatDate = (value: string | null) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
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

function OrderDetailContent() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const idOrder = params.id;

  const [user, setUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  // Mengambil detail Order dari Backend
  useEffect(() => {
    if (!token || !idOrder) return;

    let cancelled = false;

    const fetchOrder = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/orders/${idOrder}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          },
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Failed to load order details",
          );
        }

        if (!cancelled) {
          setOrder(result as OrderDetail);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load order details",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchOrder();

    return () => {
      cancelled = true;
    };
  }, [token, idOrder]);

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("authUser");
    router.replace("/login");
  };

  if (checking) {
    return <div className="orders-loading">Loading...</div>;
  }

  if (!user) return null;

  return (
    <main className="orders-dashboard">
      {/* SIDEBAR */}
<AdminSidebar variant="admin" />
      {/* MAIN CONTENT */}
      <section className="orders-main">
        <header className="orders-topbar">
          <div>
            <span>ADMINISTRATION</span>
            <h2>Order Details</h2>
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

        {/* PAGE HEADING */}
        <div className="order-detail-heading">
          <div>
            <span>TRANSACTION DETAILS</span>
            <h1>Order #{idOrder}</h1>
            <p>View complete customer order information.</p>
          </div>

          <Link
            href="/admin/orders"
            className="orders-back-button"
          >
            Back to Orders
          </Link>
        </div>

        {/* LOADING / ERROR / DATA */}
        {loading ? (
          <div className="orders-empty">
            Loading order details...
          </div>
        ) : error ? (
          <div className="orders-error">{error}</div>
        ) : !order ? (
          <div className="orders-empty">
            <h3>Order Not Found</h3>
            <p>The requested order could not be found.</p>
          </div>
        ) : (
          <>
            {/* ORDER INFORMATION */}
            <section className="order-detail-card">
              <div className="order-detail-card-header">
                <div>
                  <span>ORDER INFORMATION</span>
                  <h2>Order #{order.idOrder}</h2>
                </div>

                <span
                  className={`orders-status status-${order.status.toLowerCase()}`}
                >
                  {order.status}
                </span>
              </div>

              <div className="order-detail-grid">
                <div>
                  <span>Order Date</span>
                  <strong>{formatDate(order.createdAt)}</strong>
                </div>

                <div>
                  <span>Customer ID</span>
                  <strong>#{order.idCustomer}</strong>
                </div>

                <div>
                  <span>Payment Method</span>
<strong>{formatPaymentMethod(order.paymentMethod)}</strong>                </div>

                <div>
                  <span>Payment Status</span>
                  <strong>
                    {order.payment?.status || "Not created"}
                  </strong>
                </div>
              </div>
            </section>

            {/* ORDER ITEMS */}
            <section className="order-detail-card">
              <div className="order-detail-section-heading">
                <span>PRODUCT INFORMATION</span>
                <h2>Order Items</h2>
              </div>

              <div className="order-detail-table-wrapper">
                <table className="order-detail-table">
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>VARIANT</th>
                      <th>QTY</th>
                      <th>UNIT PRICE</th>
                      <th>SUBTOTAL</th>
                    </tr>
                  </thead>

                  <tbody>
                    {order.items?.length > 0 ? (
                      order.items.map((item) => (
                        <tr key={item.idOrderItem}>
                          <td>
                            <strong>{item.productName}</strong>
                            <span>
                              Variant #{item.idVariant}
                            </span>
                          </td>

                          <td>
                            {item.color} / {item.size}
                          </td>

                          <td>{item.qty}</td>

                          <td>
                            {formatCurrency(item.unitPrice)}
                          </td>

                          <td>
                            {formatCurrency(
                              Number(item.unitPrice) * item.qty,
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5}>
                          No order items found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* SHIPPING ADDRESS */}
            <section className="order-detail-card">
              <div className="order-detail-section-heading">
                <span>DELIVERY INFORMATION</span>
                <h2>Shipping Address</h2>
              </div>

              <div className="order-detail-grid">
                <div>
                  <span>Recipient</span>
                  <strong>{order.recipientName}</strong>
                </div>

                <div>
                  <span>Phone</span>
                  <strong>{order.phone}</strong>
                </div>

                <div className="order-detail-full">
                  <span>Full Address</span>
                  <strong>{order.shippingAddress}</strong>
                </div>
              </div>
            </section>

            {/* PAYMENT AND SHIPMENT */}
            <div className="order-detail-two-columns">
              <section className="order-detail-card">
                <div className="order-detail-section-heading">
                  <span>PAYMENT</span>
                  <h2>Payment Information</h2>
                </div>

                <div className="order-detail-info">
                  <span>Payment ID</span>
                  <strong>
                    {order.payment
                      ? `#${order.payment.idPayment}`
                      : "-"}
                  </strong>

                  <span>Method</span>
                  <strong>
                    {formatPaymentMethod(
  order.payment?.method || order.paymentMethod
)}
                  </strong>

                  <span>Status</span>
                  <strong>
                    {order.payment?.status || "Not created"}
                  </strong>

                  <span>Amount</span>
                  <strong>
                    {formatCurrency(
                      order.payment?.amount || order.total,
                    )}
                  </strong>
                </div>
              </section>

              <section className="order-detail-card">
                <div className="order-detail-section-heading">
                  <span>SHIPMENT</span>
                  <h2>Shipping Information</h2>
                </div>

                <div className="order-detail-info">
                  <span>Courier</span>
                  <strong>
                    {order.shipment?.courier || "Not assigned"}
                  </strong>

                  <span>Tracking Number</span>
                  <strong>
                    {order.shipment?.trackingNumber || "-"}
                  </strong>

                  <span>Shipped At</span>
                  <strong>
                    {formatDate(order.shipment?.shippedAt || null)}
                  </strong>

                  <span>Delivered At</span>
                  <strong>
                    {formatDate(order.shipment?.deliveredAt || null)}
                  </strong>
                </div>
              </section>
            </div>

            {/* TOTAL SUMMARY */}
            <section className="order-detail-total">
              <div>
                <span>Subtotal</span>
                <strong>{formatCurrency(order.subtotal)}</strong>
              </div>

              <div>
                <span>Shipping Cost</span>
                <strong>{formatCurrency(order.shippingCost)}</strong>
              </div>

              <div className="order-detail-grand-total">
                <span>Grand Total</span>
                <strong>{formatCurrency(order.total)}</strong>
              </div>
            </section>
          </>
        )}
      </section>
    </main>
  );
}
export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="orders-loading">
          Loading order details...
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}