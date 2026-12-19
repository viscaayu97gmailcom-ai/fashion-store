
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./shipments.css";
import "../products/products.css";
import AdminSidebar from "../components/AdminSidebar";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

type Shipment = {
  idShipment: number;
  idOrder: number;
  courier: string;
  trackingNumber: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
};

type Order = {
  idOrder: number;
  idCustomer: number;
  recipientName: string;
  status: string;
};

type Customer = {
  idCustomer: number;
  name: string;
  email: string;
};

function formatDate(date: string | null) {
  if (!date) return "-";

  return new Date(date).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminShipmentsPage() {
  const router = useRouter();
function handleLogout() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("authUser");

  router.replace("/login");
  router.refresh();
}
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [confirmShipment, setConfirmShipment] = useState<{
  idShipment: number;
  action: "ship" | "deliver";
} | null>(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Mengambil data Shipment, Order, dan Customer
  async function fetchData(token: string) {
    try {
      setLoading(true);
      setError("");

      const [shipmentResponse, orderResponse, customerResponse] =
        await Promise.all([
          fetch(`${API_URL}/shipments`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }),
          fetch(`${API_URL}/orders`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }),
          fetch(`${API_URL}/customers`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }),
        ]);

      const shipmentData = await shipmentResponse.json();
      const orderData = await orderResponse.json();
      const customerData = await customerResponse.json();

      if (!shipmentResponse.ok) {
        throw new Error(
          shipmentData.message || "Gagal mengambil data pengiriman."
        );
      }

      if (!orderResponse.ok) {
        throw new Error(
          orderData.message || "Gagal mengambil data pesanan."
        );
      }

      if (!customerResponse.ok) {
        throw new Error(
          customerData.message || "Gagal mengambil data customer."
        );
      }

      setShipments(shipmentData);
      setOrders(orderData);
      setCustomers(customerData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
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

      fetchData(token);
    } catch {
      router.replace("/login");
    }
  }, [router]);

  function getOrder(idOrder: number) {
    return orders.find((order) => order.idOrder === idOrder);
  }

  function getCustomerName(idOrder: number) {
    const order = getOrder(idOrder);

    if (!order) return "Customer unavailable";

    const customer = customers.find(
      (item) => item.idCustomer === order.idCustomer
    );

    return customer?.name || "Customer unavailable";
  }

  function getShipmentStatus(shipment: Shipment) {
    if (shipment.deliveredAt) return "DELIVERED";
    if (shipment.shippedAt) return "SHIPPED";
    return "READY TO SHIP";
  }

  // Memproses pengiriman
  async function handleShipmentAction(
    idShipment: number,
    action: "ship" | "deliver"
  ) {

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      setError("Sesi login tidak ditemukan.");
      return;
    }

    try {
      setProcessingId(idShipment);
      setError("");

      const response = await fetch(
        `${API_URL}/shipments/${idShipment}/${action}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal memperbarui status pengiriman."
        );
      }

      await fetchData(token);

setSuccessMessage(
  action === "ship"
    ? `Shipment #${idShipment} berhasil ditandai sebagai Shipped!`
    : `Shipment #${idShipment} berhasil ditandai sebagai Delivered!`
);

      await fetchData(token);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memproses pengiriman."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // Filter pencarian dan status
  const filteredShipments = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return shipments.filter((shipment) => {
      const status = getShipmentStatus(shipment);
      const customerName = getCustomerName(shipment.idOrder);

      const matchesStatus =
        selectedStatus === "ALL" || status === selectedStatus;

      const matchesSearch =
        String(shipment.idShipment).includes(keyword) ||
        String(shipment.idOrder).includes(keyword) ||
        shipment.courier.toLowerCase().includes(keyword) ||
        (shipment.trackingNumber || "").toLowerCase().includes(keyword) ||
        customerName.toLowerCase().includes(keyword);

      return matchesStatus && matchesSearch;
    });
  }, [shipments, orders, customers, search, selectedStatus]);

  const readyCount = shipments.filter(
    (item) => !item.shippedAt && !item.deliveredAt
  ).length;

  const shippedCount = shipments.filter(
    (item) => item.shippedAt && !item.deliveredAt
  ).length;

  const deliveredCount = shipments.filter(
    (item) => item.deliveredAt
  ).length;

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

  <div className="product-admin-profile">
    <div>
      <strong>Store Admin</strong>
      <span>Administrator</span>
    </div>

    <button type="button" onClick={handleLogout}>
      Logout
    </button>
  </div>
</header>

        <section className="shipments-content">
          {/* HEADING */}
          <div className="shipments-heading">
            <div>
              <span className="product-eyebrow">STORE MANAGEMENT</span>
              <h2>Customer Shipments</h2>
              <p>Manage couriers, tracking numbers, and delivery progress.</p>
            </div>

            <Link
              href="/admin/shipments/create"
              className="shipment-add-button"
            >
              + Add Shipment
            </Link>
          </div>

          {/* STATISTICS */}
          <div className="shipments-stats">
            <div className="shipments-stat-card">
              <span>Total Shipments</span>
              <strong>{shipments.length}</strong>
            </div>

            <div className="shipments-stat-card">
              <span>Ready to Ship</span>
              <strong>{readyCount}</strong>
            </div>

            <div className="shipments-stat-card">
              <span>Shipped</span>
              <strong>{shippedCount}</strong>
            </div>

            <div className="shipments-stat-card">
              <span>Delivered</span>
              <strong>{deliveredCount}</strong>
            </div>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="shipments-toolbar">
            <input
              type="search"
              placeholder="Search order, customer, courier, or tracking number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              aria-label="Filter shipment status"
            >
              <option value="ALL">All Status</option>
              <option value="READY TO SHIP">Ready to Ship</option>
              <option value="SHIPPED">Shipped</option>
              <option value="DELIVERED">Delivered</option>
            </select>
          </div>

          {/* ERROR */}
          {error && (
            <div className="shipments-error">
              <span>{error}</span>

              <button
                type="button"
                onClick={() => {
                  const token = sessionStorage.getItem("accessToken");
                  if (token) fetchData(token);
                }}
              >
                Try Again
              </button>
            </div>
          )}

          {/* SHIPMENT TABLE */}
          <div className="shipments-table-container">
            <table className="shipments-table">
              <thead>
                <tr>
                  <th>Shipment ID</th>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Courier</th>
                  <th>Tracking Number</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="shipments-empty">
                      Loading shipments...
                    </td>
                  </tr>
                ) : filteredShipments.length > 0 ? (
                  filteredShipments.map((shipment) => {
                    const status = getShipmentStatus(shipment);

                    return (
                      <tr key={shipment.idShipment}>
                        <td>#{shipment.idShipment}</td>

                        <td>#{shipment.idOrder}</td>

                        <td>
                          <div className="shipment-customer-cell">
                            <strong>
                              {getCustomerName(shipment.idOrder)}
                            </strong>
                            <span>
                              Recipient:{" "}
                              {getOrder(shipment.idOrder)?.recipientName ||
                                "Not available"}
                            </span>
                          </div>
                        </td>

                        <td>{shipment.courier}</td>

                        <td>
                          {shipment.trackingNumber || "Not available"}
                        </td>

                        <td>
                          <span
                            className={`shipment-status ${status
                              .toLowerCase()
                              .replaceAll(" ", "-")}`}
                          >
                            {status}
                          </span>
                        </td>

                        <td>
                          <div className="shipment-actions">
                            {!shipment.shippedAt &&
                            !shipment.deliveredAt ? (
                              <>
                                <Link
                                  href={`/admin/shipments/${shipment.idShipment}`}
                                  className="shipment-edit-button"
                                >
                                  Edit
                                </Link>

                                <button
                                  type="button"
                                  className="shipment-ship-button"
                                  disabled={
                                    processingId === shipment.idShipment
                                  }
                                  onClick={() =>
  setConfirmShipment({
    idShipment: shipment.idShipment,
    action: "ship",
  })
}
                                >
                                  Mark Shipped
                                </button>
                              </>
                            ) : shipment.shippedAt && !shipment.deliveredAt ? (
                              <button
                                type="button"
                                className="shipment-deliver-button"
                                disabled={
                                  processingId === shipment.idShipment
                                }
                                onClick={() =>
  setConfirmShipment({
    idShipment: shipment.idShipment,
    action: "deliver",
  })
}
                              >
                                Mark Delivered
                              </button>
                            ) : (
                              <span className="shipment-processed">
                                Completed
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="shipments-empty">
                      No shipments found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="shipments-footer">
            Showing {loading ? 0 : filteredShipments.length} of{" "}
            {shipments.length} shipments
          </div>
        </section>
        {confirmShipment && (
  <div
    className="shipment-confirm-overlay"
    onClick={() => setConfirmShipment(null)}
  >
    <div
      className="shipment-confirm-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shipment-confirm-title"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="shipment-confirm-icon">!</div>

      <span>SHIPMENT MANAGEMENT</span>

      <h2 id="shipment-confirm-title">
        {confirmShipment.action === "ship"
          ? "Mark as Shipped?"
          : "Mark as Delivered?"}
      </h2>

      <p>
        Apakah kamu yakin ingin{" "}
        {confirmShipment.action === "ship" ? "mengirim" : "menyelesaikan pengiriman"}{" "}
        Shipment #{confirmShipment.idShipment}?
      </p>

      <div className="shipment-confirm-actions">
        <button
          type="button"
          className="shipment-confirm-cancel"
          onClick={() => setConfirmShipment(null)}
        >
          Cancel
        </button>

        <button
          type="button"
          className="shipment-confirm-submit"
          disabled={processingId !== null}
          onClick={() => {
            const selected = confirmShipment;
            setConfirmShipment(null);

            void handleShipmentAction(
              selected.idShipment,
              selected.action
            );
          }}
        >
          {confirmShipment.action === "ship"
            ? "Yes, Ship Order"
            : "Yes, Complete Delivery"}
        </button>
      </div>
    </div>
  </div>
)}
           </main>

      {/* SUCCESS MODAL */}
      {successMessage && (
        <div className="product-confirm-overlay">
          <div
            className="product-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shipment-action-success-title"
          >
            <div className="product-success-icon">✓</div>

            <span className="product-confirm-label">
              SHIPMENT MANAGEMENT
            </span>

            <h2 id="shipment-action-success-title">
              Shipment Updated!
            </h2>

            <p>{successMessage}</p>

            <div className="product-confirm-actions">
              <button
                type="button"
                className="product-confirm-submit"
                onClick={() => setSuccessMessage("")}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}