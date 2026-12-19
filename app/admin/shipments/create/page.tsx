
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "../../products/products.css";
import "../shipments.css";
import "./create.css";
import AdminSidebar from "../../components/AdminSidebar";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

type Order = {
  idOrder: number;
  idCustomer: number;
  recipientName: string;
  paymentMethod: string;
  status: string;
  total: string | number;
};

type Payment = {
  idPayment: number;
  idOrder: number;
  status: string;
};

type Shipment = {
  idShipment: number;
  idOrder: number;
};

export default function CreateShipmentPage() {
  const router = useRouter();
function handleLogout() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("authUser");

  router.replace("/login");
  router.refresh();
}
  const [eligibleOrders, setEligibleOrders] = useState<Order[]>([]);
  const [idOrder, setIdOrder] = useState("");
  const [courier, setCourier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");

const [dataLoading, setDataLoading] = useState(true);
const [saving, setSaving] = useState(false);
const [error, setError] = useState("");
const [successMessage, setSuccessMessage] = useState("");
  // Mengambil Order, Payment, dan Shipment
  async function fetchEligibleOrders(token: string) {
    try {
      setDataLoading(true);
      setError("");

      const [orderResponse, paymentResponse, shipmentResponse] =
        await Promise.all([
          fetch(`${API_URL}/orders`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }),
          fetch(`${API_URL}/payments`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }),
          fetch(`${API_URL}/shipments`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }),
        ]);

      const orderData = await orderResponse.json();
      const paymentData = await paymentResponse.json();
      const shipmentData = await shipmentResponse.json();

      if (!orderResponse.ok) {
        throw new Error(
          orderData.message || "Gagal mengambil data pesanan."
        );
      }

      if (!paymentResponse.ok) {
        throw new Error(
          paymentData.message || "Gagal mengambil data pembayaran."
        );
      }

      if (!shipmentResponse.ok) {
        throw new Error(
          shipmentData.message || "Gagal mengambil data pengiriman."
        );
      }

      const payments: Payment[] = paymentData;
      const shipments: Shipment[] = shipmentData;
      const existingOrderIds = new Set(
        shipments.map((shipment) => shipment.idOrder)
      );

      // Menyesuaikan pilihan dengan aturan backend
      const eligible = (orderData as Order[]).filter((order) => {
        if (order.status !== "PROCESSING") return false;

        if (existingOrderIds.has(order.idOrder)) return false;

        if (order.paymentMethod === "BANK_TRANSFER") {
          const payment = payments.find(
            (item) => item.idOrder === order.idOrder
          );

          return payment?.status === "PAID";
        }

        if (order.paymentMethod === "COD") {
          return true;
        }

        return false;
      });

      setEligibleOrders(eligible);

      if (eligible.length > 0) {
        setIdOrder(String(eligible[0].idOrder));
      } else {
        setIdOrder("");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setDataLoading(false);
    }
  }

  // Validasi Admin
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    const userData = sessionStorage.getItem("authUser");

    if (!token || !userData) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(userData);

      if (String(user.role).toUpperCase() !== "ADMIN") {
        router.replace("/login");
        return;
      }

      fetchEligibleOrders(token);
    } catch {
      router.replace("/login");
    }
  }, [router]);

  const selectedOrder = eligibleOrders.find(
    (order) => order.idOrder === Number(idOrder)
  );

  // Membuat Shipment
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!idOrder) {
      setError("Tidak ada Order yang dapat dibuatkan pengiriman.");
      return;
    }

    if (!courier.trim()) {
      setError("Nama kurir wajib diisi.");
      return;
    }

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      setError("Sesi login tidak ditemukan. Silakan login kembali.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/shipments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          idOrder: Number(idOrder),
          courier: courier.trim(),
          trackingNumber: trackingNumber.trim() || null,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message || "Gagal membuat data pengiriman.";

        throw new Error(message);
      }

setSuccessMessage("Shipment berhasil dibuat!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat membuat pengiriman."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="product-admin-layout">
      {/* SIDEBAR */}
<AdminSidebar variant="product" />

      {/* MAIN CONTENT */}
      <main className="product-main">
       <header className="product-topbar">
  <div>
    <span className="product-eyebrow">ADMINISTRATION</span>
    <h1>Shipment Management</h1>
  </div>

  <div className="product-topbar-actions">
    <Link
      href="/admin/shipments"
      className="shipment-create-back"
    >
      Back to Shipments
    </Link>

    <div className="product-admin-profile">
      <div>
        <strong>Store Admin</strong>
        <span>Administrator</span>
      </div>

      <button type="button" onClick={handleLogout}>
        Logout
      </button>
    </div>
  </div>
</header>

        <section className="shipment-create-content">
          <div className="shipment-create-heading">
            <span className="product-eyebrow">STORE MANAGEMENT</span>
            <h2>Add New Shipment</h2>
            <p>Enter courier and tracking information for an order.</p>
          </div>

          <form
            className="shipment-create-form"
            onSubmit={handleSubmit}
          >
            {/* ORDER */}
            <div className="shipment-form-group">
              <label htmlFor="idOrder">Select Order</label>

              {dataLoading ? (
                <div className="shipment-loading">
                  Loading eligible orders...
                </div>
              ) : eligibleOrders.length > 0 ? (
                <select
                  id="idOrder"
                  value={idOrder}
                  onChange={(e) => setIdOrder(e.target.value)}
                  required
                >
                  {eligibleOrders.map((order) => (
                    <option
                      key={order.idOrder}
                      value={order.idOrder}
                    >
                      Order #{order.idOrder} — {order.recipientName} —{" "}
                      {order.paymentMethod.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="shipment-no-orders">
                  No eligible orders available for shipment.
                </div>
              )}

              <span className="shipment-form-help">
                Only PROCESSING orders without an existing shipment are listed.
                Bank transfers must already be PAID.
              </span>
            </div>

            {/* ORDER SUMMARY */}
            {selectedOrder && (
              <div className="shipment-order-summary">
                <span>Selected Order</span>

                <strong>Order #{selectedOrder.idOrder}</strong>

                <div>
                  Recipient: {selectedOrder.recipientName}
                </div>

                <div>
                  Payment Method:{" "}
                  {selectedOrder.paymentMethod.replaceAll("_", " ")}
                </div>

                <div>
                  Total:{" "}
                  {new Intl.NumberFormat("id-ID", {
                    style: "currency",
                    currency: "IDR",
                    maximumFractionDigits: 0,
                  }).format(Number(selectedOrder.total))}
                </div>
              </div>
            )}

            {/* COURIER */}
            <div className="shipment-form-group">
              <label htmlFor="courier">Courier</label>

              <input
                id="courier"
                type="text"
                maxLength={100}
                placeholder="Example: JNE, J&T, SiCepat"
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                required
              />
            </div>

            {/* TRACKING NUMBER */}
            <div className="shipment-form-group">
              <label htmlFor="trackingNumber">
                Tracking Number
              </label>

              <input
                id="trackingNumber"
                type="text"
                maxLength={100}
                placeholder="Enter tracking number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
              />

              <span className="shipment-form-help">
                Tracking number is optional and can be updated later.
              </span>
            </div>

            {/* ERROR */}
            {error && (
              <div className="shipment-create-error">
                {error}
              </div>
            )}

            {/* BUTTONS */}
            <div className="shipment-create-actions">
              <Link href="/admin/shipments">
                Cancel
              </Link>

              <button
                type="submit"
                disabled={
                  saving ||
                  dataLoading ||
                  eligibleOrders.length === 0
                }
              >
                {saving ? "Saving Shipment..." : "Save Shipment"}
              </button>
            </div>
          </form>
        </section>
            </main>

      {/* SUCCESS MODAL */}
      {successMessage && (
        <div className="product-confirm-overlay">
          <div
            className="product-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-shipment-success-title"
          >
            <div className="product-success-icon">✓</div>

            <span className="product-confirm-label">
              SHIPMENT MANAGEMENT
            </span>

            <h2 id="create-shipment-success-title">
              Shipment Created!
            </h2>

            <p>{successMessage}</p>

            <div className="product-confirm-actions">
              <button
                type="button"
                className="product-confirm-submit"
                onClick={() => {
                  setSuccessMessage("");
                  router.push("/admin/shipments");
                  router.refresh();
                }}
              >
                Back to Shipments
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}