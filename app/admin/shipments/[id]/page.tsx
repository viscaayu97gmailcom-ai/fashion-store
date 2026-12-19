
"use client";

import {
  Suspense,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import "../../products/products.css";
import "../shipments.css";
import "./edit.css";
import AdminSidebar from "../../components/AdminSidebar";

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

function EditShipmentContent() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  function handleLogout() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("authUser");

  router.replace("/login");
  router.refresh();
}

  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [courier, setCourier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");

const [loading, setLoading] = useState(true);
const [saving, setSaving] = useState(false);
const [error, setError] = useState("");
const [successMessage, setSuccessMessage] = useState("");

  // Mengambil detail Shipment
  useEffect(() => {
    async function fetchShipment() {
      try {
        setLoading(true);
        setError("");

        const token = sessionStorage.getItem("accessToken");
        const userData = sessionStorage.getItem("authUser");

        if (!token || !userData) {
          router.replace("/login");
          return;
        }

        const user = JSON.parse(userData);

        if (String(user.role).toUpperCase() !== "ADMIN") {
          router.replace("/login");
          return;
        }

        const response = await fetch(`${API_URL}/shipments/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Gagal mengambil detail pengiriman."
          );
        }

        const shipmentData: Shipment = data;

        setShipment(shipmentData);
        setCourier(shipmentData.courier);
        setTrackingNumber(shipmentData.trackingNumber || "");

      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchShipment();
  }, [id, router]);

  // Menyimpan perubahan Shipment
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!courier.trim()) {
      setError("Nama kurir wajib diisi.");
      return;
    }

    if (shipment?.shippedAt || shipment?.deliveredAt) {
      setError("Shipment yang sudah dikirim tidak dapat diedit.");
      return;
    }

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      setError("Sesi login tidak ditemukan.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/shipments/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courier: courier.trim(),
          trackingNumber: trackingNumber.trim() || null,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message || "Gagal memperbarui pengiriman.";

        throw new Error(message);
      }

setSuccessMessage("Data pengiriman berhasil diperbarui!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memperbarui pengiriman."
      );
    } finally {
      setSaving(false);
    }
  }

  const isAlreadyShipped = Boolean(
    shipment?.shippedAt || shipment?.deliveredAt
  );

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
      className="shipment-edit-back"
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

        <section className="shipment-edit-content">
          {loading ? (
            <p>Loading shipment...</p>
          ) : shipment ? (
            <>
              <div className="shipment-edit-heading">
                <span className="product-eyebrow">STORE MANAGEMENT</span>
                <h2>Edit Shipment</h2>
                <p>
                  Update shipment information for Shipment #
                  {shipment.idShipment}.
                </p>
              </div>

              <div className="shipment-edit-summary">
                <strong>Order #{shipment.idOrder}</strong>
                <span>
                  Current Courier: {shipment.courier}
                </span>
                <span>
                  Current Tracking Number:{" "}
                  {shipment.trackingNumber || "Not available"}
                </span>
              </div>

              {isAlreadyShipped ? (
                <div className="shipment-edit-locked">
                  Shipment details cannot be changed after shipping.
                </div>
              ) : (
                <form
                  className="shipment-edit-form"
                  onSubmit={handleSubmit}
                >
                  <div className="shipment-edit-group">
                    <label htmlFor="courier">Courier</label>

                    <input
                      id="courier"
                      type="text"
                      maxLength={100}
                      value={courier}
                      onChange={(e) => setCourier(e.target.value)}
                      placeholder="Example: JNE, J&T, SiCepat"
                      required
                    />
                  </div>

                  <div className="shipment-edit-group">
                    <label htmlFor="trackingNumber">
                      Tracking Number
                    </label>

                    <input
                      id="trackingNumber"
                      type="text"
                      maxLength={100}
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="Enter tracking number"
                    />

                    <span className="shipment-edit-help">
                      Tracking number can be left empty.
                    </span>
                  </div>

                  {error && (
                    <div className="shipment-edit-error">
                      {error}
                    </div>
                  )}

                  <div className="shipment-edit-actions">
                    <Link href="/admin/shipments">
                      Cancel
                    </Link>

                    <button type="submit" disabled={saving}>
                      {saving ? "Saving Changes..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}

              {isAlreadyShipped && (
                <Link
                  href="/admin/shipments"
                  className="shipment-edit-return"
                >
                  Back to Shipments
                </Link>
              )}
            </>
          ) : (
            <div className="shipment-edit-error">
              {error || "Shipment not found."}
              <p>
                <Link href="/admin/shipments">Back to Shipments</Link>
              </p>
            </div>
          )}
        </section>
            </main>

      {/* SUCCESS MODAL */}
      {successMessage && (
        <div className="product-confirm-overlay">
          <div
            className="product-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-shipment-success-title"
          >
            <div className="product-success-icon">✓</div>

            <span className="product-confirm-label">
              SHIPMENT MANAGEMENT
            </span>

            <h2 id="edit-shipment-success-title">
              Shipment Updated!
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

export default function EditShipmentPage() {
  return (
    <Suspense
      fallback={
        <div className="product-message">
          Loading edit shipment page...
        </div>
      }
    >
      <EditShipmentContent />
    </Suspense>
  );
}
