"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from "react";

import { useRouter } from "next/navigation";

import "./payments.css";
import "../products/products.css";
import AdminSidebar from "../components/AdminSidebar";
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

type Payment = {
  idPayment: number;
  idOrder: number;
  amount: string | number;
  method: string;
  status: "PENDING" | "PAID" | "REJECTED";
  verifiedById: number | null;
  proofImageUrl: string | null;
};

type Order = {
  idOrder: number;
  idCustomer: number;
  recipientName: string;
};

type Customer = {
  idCustomer: number;
  name: string;
  email: string;
};

function formatCurrency(amount: string | number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export default function AdminPaymentsPage() {
  const router = useRouter();
function handleLogout() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("authUser");

  router.replace("/login");
  router.refresh();
}
  const [payments, setPayments] = useState<Payment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [search, setSearch] = useState("");

const [loading, setLoading] = useState(true);
const [processingId, setProcessingId] = useState<number | null>(null);
const [error, setError] = useState("");

const [successTitle, setSuccessTitle] = useState("");
const [successMessage, setSuccessMessage] = useState("");
  const [confirmPayment, setConfirmPayment] = useState<{
  idPayment: number;
  status: "PAID" | "REJECTED";
} | null>(null);
  // QRIS toko
const [qrisUrl, setQrisUrl] = useState("");
const [qrisFile, setQrisFile] = useState<File | null>(null);
const [qrisPreview, setQrisPreview] = useState("");
const [qrisUploading, setQrisUploading] = useState(false);
const [qrisLoading, setQrisLoading] = useState(true);
const [qrisError, setQrisError] = useState("");
const [qrisVersion, setQrisVersion] = useState(0);


  // Mengambil data pembayaran, pesanan, dan customer
  async function fetchData(token: string) {
    try {
      setLoading(true);
      setError("");

      const [
  paymentResponse,
  orderResponse,
  customerResponse,
  qrisResponse,
] = await Promise.all([
  fetch(`${API_URL}/payments`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  }),
  fetch(`${API_URL}/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  }),
  fetch(`${API_URL}/customers`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  }),
  fetch(`${API_URL}/payments/qr-code`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  }),
]);
      const paymentData = await paymentResponse.json();
      const orderData = await orderResponse.json();
      const customerData = await customerResponse.json();
      const qrisData = await qrisResponse.json();

      if (!paymentResponse.ok) {
        throw new Error(
          paymentData.message || "Gagal mengambil data pembayaran."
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

      if (!qrisResponse.ok) {
  throw new Error(
    qrisData.message || "Gagal mengambil QRIS toko."
  );
}

setQrisUrl(qrisData.data?.imageUrl || "");
setQrisVersion(Date.now());

      setPayments(paymentData);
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
  setQrisLoading(false);
}
  }


  // Preview QRIS sebelum upload
  useEffect(() => {
    if (!qrisFile) {
      setQrisPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(qrisFile);
    setQrisPreview(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [qrisFile]);

  // Memilih file QRIS
  function handleQrisChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setQrisError("Format gambar harus JPG, PNG, atau WEBP.");
      setQrisFile(null);
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setQrisError("Ukuran gambar maksimal 5 MB.");
      setQrisFile(null);
      e.target.value = "";
      return;
    }

    setQrisError("");
    setQrisFile(file);
  }

  // Upload QRIS ke backend
  async function handleQrisUpload() {
    if (!qrisFile) {
      setQrisError("Silakan pilih gambar QRIS terlebih dahulu.");
      return;
    }

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      setQrisError("Sesi login tidak ditemukan.");
      return;
    }

    try {
      setQrisUploading(true);
      setQrisError("");

      const formData = new FormData();
      formData.append("file", qrisFile);

      const response = await fetch(`${API_URL}/payments/qr-code`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Gagal mengunggah QRIS."
        );
      }

      setQrisUrl(data.data.imageUrl);
      setQrisVersion(Date.now());
      setQrisFile(null);

setSuccessTitle("QRIS Updated!");
setSuccessMessage("QRIS toko berhasil diperbarui!");
    } catch (err) {
      setQrisError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    } finally {
      setQrisUploading(false);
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

  // Mencari informasi customer berdasarkan order
  function getCustomerName(idOrder: number) {
    const order = orders.find((item) => item.idOrder === idOrder);

    if (!order) return "Customer unavailable";

    const customer = customers.find(
      (item) => item.idCustomer === order.idCustomer
    );

    return customer?.name || "Customer unavailable";
  }

  function getRecipientName(idOrder: number) {
  const order = orders.find(
    (item) => item.idOrder === idOrder
  );

  return order?.recipientName || "Not available";
}

  // Mengubah status pembayaran
  async function handleStatusUpdate(
    idPayment: number,
    status: "PAID" | "REJECTED"
  ) {


    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      setError("Sesi login tidak ditemukan.");
      return;
    }

    try {
      setProcessingId(idPayment);
      setError("");

      const response = await fetch(
        `${API_URL}/payments/${idPayment}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal memperbarui status pembayaran."
        );
      }

await fetchData(token);

setSuccessTitle(
  status === "PAID"
    ? "Payment Approved!"
    : "Payment Rejected!"
);

setSuccessMessage(
  status === "PAID"
    ? "Pembayaran berhasil diverifikasi!"
    : "Pembayaran berhasil ditolak!"
);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // Filter pembayaran
  const filteredPayments = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return payments.filter((payment) => {
      const matchesStatus =
        selectedStatus === "ALL" ||
        payment.status === selectedStatus;

      const customerName = getCustomerName(payment.idOrder);

      const matchesSearch =
        String(payment.idPayment).includes(keyword) ||
        String(payment.idOrder).includes(keyword) ||
        customerName.toLowerCase().includes(keyword);

      return matchesStatus && matchesSearch;
    });
  }, [payments, selectedStatus, search, orders, customers]);

  const pendingCount = payments.filter(
    (payment) => payment.status === "PENDING"
  ).length;

  const paidCount = payments.filter(
    (payment) => payment.status === "PAID"
  ).length;

  const rejectedCount = payments.filter(
    (payment) => payment.status === "REJECTED"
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
    <h1>Payment Management</h1>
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

        <section className="payments-content">
          <div className="payments-heading">
            <span className="product-eyebrow">STORE MANAGEMENT</span>
            <h2>Customer Payments</h2>
            <p>Review and verify customer payments.</p>
          </div>


{/* STORE QRIS MANAGEMENT */}
<div className="payments-qris-section">
  <div className="payments-qris-heading">
    <div>
      <span className="product-eyebrow">PAYMENT SETTINGS</span>
      <h3>Store QRIS</h3>
      <p>Manage the QRIS code used by customers for payment.</p>
    </div>

    <span className="payments-qris-badge">
      {qrisUrl ? "QRIS Available" : "QRIS Not Set"}
    </span>
  </div>

  <div className="payments-qris-body">
    <div className="payments-qris-preview">
      {qrisLoading ? (
        <p>Loading QRIS...</p>
      ) : qrisPreview ? (
        <img src={qrisPreview} alt="New QRIS preview" />
      ) : qrisUrl ? (
        <img
          src={`${API_URL}${qrisUrl}?v=${qrisVersion}`}
          alt="Current store QRIS"
        />
      ) : (
        <div className="payments-qris-placeholder">
          <span>QRIS image has not been uploaded.</span>
        </div>
      )}
    </div>

    <div className="payments-qris-upload">
      <label htmlFor="qrisFile">Upload QRIS Image</label>

      <input
        id="qrisFile"
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onChange={handleQrisChange}
      />

      <p>
        Select the official QRIS image of your store.
        Supported formats: JPG, PNG, WEBP. Maximum 5 MB.
      </p>

      {qrisFile && (
        <div className="payments-qris-file">
          Selected: {qrisFile.name}
        </div>
      )}

      {qrisError && (
        <div className="payments-qris-error">
          {qrisError}
        </div>
      )}

      <button
        type="button"
        className="payments-qris-upload-button"
        onClick={handleQrisUpload}
        disabled={!qrisFile || qrisUploading}
      >
        {qrisUploading
          ? "Uploading QRIS..."
          : qrisUrl
            ? "Replace QRIS"
            : "Upload QRIS"}
      </button>
    </div>
  </div>
</div>


          {/* STATISTICS */}
          <div className="payments-stats">
            <div className="payments-stat-card">
              <span>Total Payments</span>
              <strong>{payments.length}</strong>
            </div>

            <div className="payments-stat-card">
              <span>Pending</span>
              <strong>{pendingCount}</strong>
            </div>

            <div className="payments-stat-card">
              <span>Paid</span>
              <strong>{paidCount}</strong>
            </div>

            <div className="payments-stat-card">
              <span>Rejected</span>
              <strong>{rejectedCount}</strong>
            </div>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="payments-toolbar">
            <input
              type="search"
              placeholder="Search payment, order, or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              aria-label="Filter payment status"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="PAID">Paid</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {/* ERROR */}
          {error && (
            <div className="payments-error">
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

          {/* PAYMENT TABLE */}
          <div className="payments-table-container">
            <table className="payments-table">
              <thead>
  <tr>
    <th>Payment ID</th>
    <th>Order ID</th>
    <th>Customer</th>
    <th>Amount</th>
    <th>Method</th>
    <th>Payment Proof</th>
    <th>Status</th>
    <th>Actions</th>
  </tr>
</thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="payments-empty">
                      Loading payments...
                    </td>
                  </tr>
                ) : filteredPayments.length > 0 ? (
                  filteredPayments.map((payment) => (
                    <tr key={payment.idPayment}>
                      <td>#{payment.idPayment}</td>

                      <td>#{payment.idOrder}</td>

                      <td>
  <div className="payments-customer-cell">
    <strong>
      {getCustomerName(payment.idOrder)}
    </strong>

    <span>
      Recipient: {getRecipientName(payment.idOrder)}
    </span>
  </div>
</td>

                      <td>
                        <strong>
                          {formatCurrency(payment.amount)}
                        </strong>
                      </td>

                      <td>
                        <span className="payment-method">
                          {payment.method.replaceAll("_", " ")}
                        </span>
                      </td>
<td>
  {payment.proofImageUrl ? (
    <a
      href={`${API_URL}${payment.proofImageUrl}`}
      target="_blank"
      rel="noopener noreferrer"
      className="payment-proof-link"
    >
      <img
        src={`${API_URL}${payment.proofImageUrl}`}
        alt={`Payment proof ${payment.idPayment}`}
        className="payment-proof-thumbnail"
      />
      <span>View Proof</span>
    </a>
  ) : (
    <span className="payment-proof-empty">
      Not uploaded
    </span>
  )}
</td>
                      <td>
                        <span
                          className={`payment-status ${payment.status.toLowerCase()}`}
                        >
                          {payment.status}
                        </span>
                      </td>

                      <td>
                        {payment.status === "PENDING" ? (
                          <div className="payment-actions">
                            <button
  type="button"
  className="payment-approve-button"
  disabled={
    processingId === payment.idPayment ||
    (
      payment.method === "BANK_TRANSFER" &&
      !payment.proofImageUrl
    )
  }
  title={
    payment.method === "BANK_TRANSFER" &&
    !payment.proofImageUrl
      ? "Customer must upload payment proof first"
      : "Verify payment"
  }
onClick={() =>
  setConfirmPayment({
    idPayment: payment.idPayment,
    status: "PAID",
  })
}
>
  
                              {processingId === payment.idPayment
                                ? "Processing..."
                                : "Verify"}
                            </button>
{payment.method === "BANK_TRANSFER" &&
  !payment.proofImageUrl && (
    <small className="payment-proof-required">
      Waiting for payment proof
    </small>
  )}
                            <button
                              type="button"
                              className="payment-reject-button"
                              disabled={processingId === payment.idPayment}
                              onClick={() =>
  setConfirmPayment({
    idPayment: payment.idPayment,
    status: "REJECTED",
  })
}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="payment-processed">
                            Processed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="payments-empty">
                      No payments found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="payments-footer">
            Showing {loading ? 0 : filteredPayments.length} of{" "}
            {payments.length} payments
          </div>
        </section>
        {confirmPayment && (
  <div
    className="payments-confirm-overlay"
    onClick={() => setConfirmPayment(null)}
  >
    <div
      className="payments-confirm-modal"
      role="dialog"
      aria-modal="true"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="payments-confirm-icon">
        !
      </div>

      <span>PAYMENT MANAGEMENT</span>

      <h2>
        {confirmPayment.status === "PAID"
          ? "Verify Payment?"
          : "Reject Payment?"}
      </h2>

      <p>
        {confirmPayment.status === "PAID"
          ? `Apakah kamu yakin ingin menyetujui Payment #${confirmPayment.idPayment}?`
          : `Apakah kamu yakin ingin menolak Payment #${confirmPayment.idPayment}?`}
      </p>

      <div className="payments-confirm-actions">
        <button
          type="button"
          className="payments-confirm-cancel"
          onClick={() => setConfirmPayment(null)}
        >
          Cancel
        </button>

        <button
          type="button"
          className={
            confirmPayment.status === "PAID"
              ? "payments-confirm-submit"
              : "payments-confirm-reject"
          }
          disabled={processingId !== null}
          onClick={() => {
            const selected = confirmPayment;
            setConfirmPayment(null);

            void handleStatusUpdate(
              selected.idPayment,
              selected.status
            );
          }}
        >
          {confirmPayment.status === "PAID"
            ? "Yes, Verify Payment"
            : "Yes, Reject Payment"}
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
            aria-labelledby="payment-success-title"
          >
            <div className="product-success-icon">✓</div>

            <span className="product-confirm-label">
              PAYMENT MANAGEMENT
            </span>

            <h2 id="payment-success-title">
              {successTitle}
            </h2>

            <p>{successMessage}</p>

            <div className="product-confirm-actions">
              <button
                type="button"
                className="product-confirm-submit"
                onClick={() => {
                  setSuccessTitle("");
                  setSuccessMessage("");
                }}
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