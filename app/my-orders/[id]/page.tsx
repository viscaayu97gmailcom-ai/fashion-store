
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import "./detail.css";
import CustomerSidebar from "../../components/CustomerSidebar";

const API_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(
    /\/$/,
    ""
  );

type OrderItem = {
  idOrderItem: number;
  idOrder: number;
  idVariant: number;
  productName: string;
  color: string;
  size: string;
  qty: number;
  unitPrice: string | number;
};

type Shipment = {
  idShipment: number;
  idOrder: number;
  courier: string;
  trackingNumber: string;
  shippedAt: string | null;
  deliveredAt: string | null;
};
type Payment = {
  idPayment: number;
  idOrder: number;
  amount: string | number;
  method: string;
  status: "PENDING" | "PAID" | "REJECTED";
};

type OrderDetail = {
  idOrder: number;
  idCustomer: number;
  idAddress: number;
  recipientName: string;
  phone: string;
  shippingAddress: string;
  paymentMethod: string;
  subtotal: string | number;
  shippingCost: string | number;
  total: string | number;
  status: string;
  createdAt: string;
  items: OrderItem[];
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
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}

function OrderDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const idOrder = Number(params.id);

const [order, setOrder] = useState<OrderDetail | null>(null);
const [shipment, setShipment] = useState<Shipment | null>(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");
const [payment, setPayment] = useState<Payment | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchOrderDetail() {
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

        if (!Number.isInteger(idOrder) || idOrder <= 0) {
          throw new Error("ID pesanan tidak valid.");
        }

        setLoading(true);
        setError("");

const [response, shipmentResponse, paymentResponse] =
  await Promise.all([
    fetch(`${API_URL}/orders/my-orders/${idOrder}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }),

    fetch(`${API_URL}/shipments/my-shipments`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }),

    fetch(`${API_URL}/payments/my-payments`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }),
  ]);

const data = await response.json();
const shipmentData: Shipment[] = await shipmentResponse.json();

const paymentData: Payment[] = paymentResponse.ok
  ? await paymentResponse.json()
  : [];

if (!response.ok) {
  throw new Error(
    data.message || "Gagal mengambil detail pesanan."
  );
}

if (!shipmentResponse.ok) {
  throw new Error("Gagal mengambil data pengiriman.");
}
if (!cancelled) {
  setOrder(data);

  const matchingShipment = shipmentData.find(
    (item) => item.idOrder === idOrder
  );

  setShipment(matchingShipment || null);

  const matchingPayment = paymentData.find(
    (item) => item.idOrder === idOrder
  );

  setPayment(matchingPayment || null);
}
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Terjadi kesalahan."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchOrderDetail();

    return () => {
      cancelled = true;
    };
  }, [idOrder, router]);

if (loading) {
  return (
    <div className="customer-order-detail-layout">
      <CustomerSidebar />

      <main className="order-detail-page">
        <div className="order-detail-message">
          Loading order details...
        </div>
      </main>
    </div>
  );
}

if (error || !order) {
  return (
    <div className="customer-order-detail-layout">
      <CustomerSidebar />

      <main className="order-detail-page">
        <div className="order-detail-message">
          <h1>Order Not Found</h1>
          <p>{error || "Pesanan tidak ditemukan."}</p>

          <Link href="/my-orders" className="order-detail-back-button">
            Back to My Orders
          </Link>
        </div>
      </main>
    </div>
  );
}

return (
  <div className="customer-order-detail-layout">
    <CustomerSidebar />

    <main className="order-detail-page">
      <div className="order-detail-breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/my-orders">My Orders</Link>
        <span>/</span>
        <span>Order #{order.idOrder}</span>
      </div>

      <header className="order-detail-header">
        <span className="order-detail-eyebrow">ORDER INFORMATION</span>
        <h1>Order Details</h1>
        <p>Review the details of your purchase.</p>
      </header>

      <div className="order-detail-container">
        {/* ORDER INFORMATION */}
        <section className="order-detail-card">
          <div className="order-detail-card-heading">
            <div>
              <span className="order-detail-eyebrow">
                ORDER NUMBER
              </span>
              <h2>#{order.idOrder}</h2>
            </div>

            <span
              className={`order-detail-status status-${order.status.toLowerCase()}`}
            >
              {order.status}
            </span>
          </div>

          <div className="order-detail-info-grid">
            <div>
              <span>Order Date</span>
              <strong>{formatDate(order.createdAt)}</strong>
            </div>

            <div>
              <span>Payment Method</span>
              <strong>
                {order.paymentMethod === "BANK_TRANSFER"
                  ? "Bank Transfer"
                  : "Cash on Delivery (COD)"}
              </strong>
            </div>

            <div>
              <span>Customer</span>
              <strong>{order.recipientName}</strong>
            </div>

            <div>
              <span>Phone Number</span>
              <strong>{order.phone}</strong>
            </div>
          </div>
        </section>
        

        {/* SHIPPING ADDRESS */}
        <section className="order-detail-card">
          <span className="order-detail-eyebrow">
            DELIVERY INFORMATION
          </span>
          <h2>Shipping Address</h2>

          <div className="order-detail-address">
            <strong>{order.recipientName}</strong>
            <p>{order.phone}</p>
            <p>{order.shippingAddress}</p>
          </div>
        </section>
        {/* PAYMENT INFORMATION */}
<section className="order-detail-card">
  <span className="order-detail-eyebrow">
    PAYMENT INFORMATION
  </span>

  <h2>Payment Details</h2>

  {!payment ? (
    <div className="order-detail-shipment-empty">
      <strong>Payment Not Available Yet</strong>
      <p>
        Payment information has not been created for this order.
        Please contact the store administrator if needed.
      </p>
    </div>
  ) : (
    <>
      <div className="order-detail-info-grid">
        <div>
          <span>Payment ID</span>
          <strong>#{payment.idPayment}</strong>
        </div>

        <div>
          <span>Payment Method</span>
          <strong>
            {payment.method === "BANK_TRANSFER"
              ? "Bank Transfer / QRIS"
              : "Cash on Delivery (COD)"}
          </strong>
        </div>

        <div>
          <span>Payment Status</span>
          <strong>{payment.status}</strong>
        </div>

        <div>
          <span>Payment Amount</span>
          <strong>{formatPrice(payment.amount)}</strong>
        </div>
      </div>

      <Link
        href={`/payment/${payment.idPayment}`}
        className="order-detail-payment-button"
      >
        View Payment Details →
      </Link>
    </>
  )}
</section>

{/* SHIPMENT TRACKING */}
<section className="order-detail-card">
  <span className="order-detail-eyebrow">DELIVERY PROGRESS</span>
  <h2>Shipment Tracking</h2>

  {!shipment ? (
    <div className="order-detail-shipment-empty">
      <strong>No Shipment Available Yet</strong>
      <p>
        Your order is waiting to be processed by the store.
        Tracking information will appear here once your order has been shipped.
      </p>
    </div>
  ) : (
    <>
      <div className="order-detail-info-grid">
        <div>
          <span>Courier</span>
          <strong>{shipment.courier}</strong>
        </div>

        <div>
          <span>Tracking Number</span>
          <strong>{shipment.trackingNumber || "Not available"}</strong>
        </div>

        <div>
          <span>Shipped At</span>
          <strong>
            {shipment.shippedAt
              ? formatDate(shipment.shippedAt)
              : "Waiting for shipment"}
          </strong>
        </div>

        <div>
          <span>Delivered At</span>
          <strong>
            {shipment.deliveredAt
              ? formatDate(shipment.deliveredAt)
              : "Not delivered yet"}
          </strong>
        </div>
      </div>

      <div className="order-detail-shipment-status">
        <strong>
          {shipment.deliveredAt
            ? "Your package has been delivered."
            : shipment.shippedAt
              ? "Your package is on its way."
              : "Your shipment is being prepared."}
        </strong>
      </div>
    </>
  )}
</section>

        {/* ORDER ITEMS */}
        <section className="order-detail-card">
          <span className="order-detail-eyebrow">
            PURCHASE DETAILS
          </span>
          <h2>Ordered Products</h2>

          {order.items.length === 0 ? (
            <p className="order-detail-empty">
              No order items found.
            </p>
          ) : (
            <div className="order-detail-items">
              {order.items.map((item) => (
                <article
                  className="order-detail-item"
                  key={item.idOrderItem}
                >
                  <div className="order-detail-item-image">
                    {item.productName.trim().charAt(0).toUpperCase()}
                  </div>

                  <div className="order-detail-item-info">
                    <strong>{item.productName.trim()}</strong>
                    <span>
                      Color: {item.color} | Size: {item.size}
                    </span>
                    <span>Quantity: {item.qty}</span>
                    <span>
                      Unit Price: {formatPrice(item.unitPrice)}
                    </span>
                  </div>

                  <strong className="order-detail-item-total">
                    {formatPrice(Number(item.unitPrice) * item.qty)}
                  </strong>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* PAYMENT SUMMARY */}
        <section className="order-detail-card">
          <span className="order-detail-eyebrow">
            PAYMENT SUMMARY
          </span>
          <h2>Order Summary</h2>

          <div className="order-detail-summary-row">
            <span>Subtotal</span>
            <strong>{formatPrice(order.subtotal)}</strong>
          </div>

          <div className="order-detail-summary-row">
            <span>Shipping Cost</span>
            <strong>{formatPrice(order.shippingCost)}</strong>
          </div>

          <div className="order-detail-summary-divider" />

          <div className="order-detail-summary-total">
            <span>Total Payment</span>
            <strong>{formatPrice(order.total)}</strong>
          </div>
        </section>

        <div className="order-detail-actions">
          <Link
            href="/my-orders"
            className="order-detail-back-button"
          >
            ← Back to My Orders
          </Link>

          <Link
            href="/shop"
            className="order-detail-shop-button"
          >
            Continue Shopping
          </Link>
        </div>
           </div>
    </main>
  </div>
  );
}
export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
  <div className="customer-order-detail-layout">
    <CustomerSidebar />

    <main className="order-detail-page">
      <div className="order-detail-message">
        Loading order page...
      </div>
    </main>
  </div>
}
    >
      <OrderDetailContent />
    </Suspense>
  );
}
