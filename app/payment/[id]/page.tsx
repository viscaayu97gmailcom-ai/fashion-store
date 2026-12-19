"use client";
import CustomerSidebar from "../../components/CustomerSidebar";
import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import "./payment.css";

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

function formatPrice(value: string | number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function PaymentDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // QRIS toko
  const [qrisUrl, setQrisUrl] = useState("");
  const [qrisLoading, setQrisLoading] = useState(false);
  const [qrisError, setQrisError] = useState("");
  const [qrisVersion, setQrisVersion] = useState(0);

  // Upload bukti pembayaran
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState("");
  const [proofUploading, setProofUploading] = useState(false);
  const [proofError, setProofError] = useState("");
  const [proofSuccess, setProofSuccess] = useState("");

  // Membersihkan URL preview ketika berubah atau komponen ditutup
  useEffect(() => {
    return () => {
      if (proofPreview) {
        URL.revokeObjectURL(proofPreview);
      }
    };
  }, [proofPreview]);

  // Memeriksa login dan mengambil data pembayaran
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

      fetchPayment(token);
    } catch {
      router.replace("/login");
    }
  }, [params.id, router]);

  // Mengambil detail Payment dan QRIS toko
  async function fetchPayment(token: string) {
    try {
      setLoading(true);
      setError("");
      setQrisError("");
      setQrisUrl("");

      const response = await fetch(
        `${API_URL}/payments/my-payments/${params.id}`,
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
          data.message || "Gagal mengambil detail pembayaran."
        );
      }

      const paymentData: Payment = data.data || data;
      setPayment(paymentData);

      // QRIS hanya diambil untuk Bank Transfer yang masih Pending
      if (
        paymentData.method === "BANK_TRANSFER" &&
        paymentData.status === "PENDING"
      ) {
        try {
          setQrisLoading(true);

          const qrisResponse = await fetch(
            `${API_URL}/payments/qr-code`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              cache: "no-store",
            }
          );

          const qrisData = await qrisResponse.json();

          if (!qrisResponse.ok) {
            throw new Error(
              qrisData.message || "Gagal mengambil QRIS toko."
            );
          }

          setQrisUrl(qrisData.data?.imageUrl || "");
          setQrisVersion(Date.now());
        } catch (err) {
          setQrisError(
            err instanceof Error
              ? err.message
              : "QRIS toko tidak dapat dimuat."
          );
        } finally {
          setQrisLoading(false);
        }
      }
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

  // Upload bukti pembayaran ke Backend
  async function uploadProof() {
    if (!proofFile || !payment) {
      setProofError("Silakan pilih gambar bukti pembayaran.");
      return;
    }

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setProofUploading(true);
      setProofError("");
      setProofSuccess("");

      const formData = new FormData();
      formData.append("file", proofFile);

      const response = await fetch(
        `${API_URL}/payments/my-payments/${payment.idPayment}/proof`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Gagal mengunggah bukti pembayaran."
        );
      }

      const updatedPayment: Payment = data.data || data;

      setPayment(updatedPayment);
      setProofFile(null);
      setProofPreview("");
      setProofSuccess(
        data.message || "Bukti pembayaran berhasil diunggah."
      );
    } catch (err) {
      setProofError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengunggah bukti."
      );
    } finally {
      setProofUploading(false);
    }
  }

 if (loading) {
  return (
    <div className="customer-payment-layout">
      <CustomerSidebar />

      <main className="payment-page">
        <div className="payment-message">
          Loading payment details...
        </div>
      </main>
    </div>
  );
}

if (error || !payment) {
  return (
    <div className="customer-payment-layout">
      <CustomerSidebar />

      <main className="payment-page">
        <div className="payment-message">
          <h1>Payment Not Found</h1>
          <p>{error || "Payment data is unavailable."}</p>
          <Link href="/shop" className="payment-button">
            Back to Shop
          </Link>
        </div>
      </main>
    </div>
  );
}

return (
  <div className="customer-payment-layout">
    <CustomerSidebar />

    <main className="payment-page">
      <div className="payment-breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/shop">Shop</Link>
        <span>/</span>
        <span>Payment</span>
      </div>

      <header className="payment-header">
        <span className="payment-eyebrow">STUDIO. PAYMENT</span>
        <h1>Payment Details</h1>
        <p>Review your payment information below.</p>
      </header>

      <section className="payment-card">
        {/* PAYMENT INFORMATION */}
        <div className="payment-card-heading">
          <div>
            <span className="payment-eyebrow">
              PAYMENT INFORMATION
            </span>
            <h2>Order #{payment.idOrder}</h2>
          </div>

          <span
            className={`payment-status payment-status-${payment.status.toLowerCase()}`}
          >
            {payment.status}
          </span>
        </div>

        <div className="payment-information">
          <div>
            <span>Payment ID</span>
            <strong>#{payment.idPayment}</strong>
          </div>

          <div>
            <span>Order ID</span>
            <strong>#{payment.idOrder}</strong>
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
        </div>

        {/* AMOUNT */}
        <div className="payment-amount">
          <span>Amount to Pay</span>
          <h2>{formatPrice(payment.amount)}</h2>
        </div>

        {/* BANK TRANSFER */}
        {payment.method === "BANK_TRANSFER" && (
          <div className="payment-instructions">
            <h3>QRIS Payment Instructions</h3>

            {payment.status === "PENDING" ? (
              <>
                <p>
                  Scan the QRIS below using your mobile banking
                  or e-wallet application. Enter the exact payment
                  amount displayed above.
                </p>

                {/* QRIS CARD */}
                <div className="payment-qris-card">
                  <span className="payment-qris-label">
                    OFFICIAL STORE QRIS
                  </span>

                  {qrisLoading ? (
                    <div className="payment-qris-message">
                      Loading store QRIS...
                    </div>
                  ) : qrisError ? (
                    <div className="payment-qris-error">
                      {qrisError}
                    </div>
                  ) : qrisUrl ? (
                    <img
                      className="payment-qris-image"
                      src={`${API_URL}${qrisUrl}?v=${qrisVersion}`}
                      alt="Official Store QRIS"
                    />
                  ) : (
                    <div className="payment-qris-message">
                      Store QRIS has not been uploaded yet.
                      Please contact the store administrator.
                    </div>
                  )}

                  <div className="payment-qris-amount">
                    <span>Exact Amount to Pay</span>
                    <strong>{formatPrice(payment.amount)}</strong>
                  </div>
                </div>

                {/* PAYMENT NOTE */}
                <div className="payment-instruction-note">
                  <strong>Important</strong>
                  <p>
                    This store uses a static QRIS. Please enter
                    the exact amount shown above when making
                    your payment. After completing payment,
                    wait for the store administrator to verify it.
                  </p>
                </div>

                {/* UPLOAD PAYMENT PROOF */}
                <div className="payment-proof-section">
                  <h3>Upload Payment Proof</h3>

                  <p>
                    After completing your QRIS payment, upload
                    a screenshot of your successful transaction.
                  </p>

                  {/* EXISTING PROOF */}
                  {payment.proofImageUrl && (
                    <div className="payment-proof-existing">
                      <p>Previously Uploaded Proof:</p>

                      <a
                        href={`${API_URL}${payment.proofImageUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <img
                          src={`${API_URL}${payment.proofImageUrl}`}
                          alt="Uploaded Payment Proof"
                          className="payment-proof-image"
                        />
                      </a>

                      <p>
                        You can upload a new image to replace
                        the previous proof while payment
                        is still pending.
                      </p>
                    </div>
                  )}

                  {/* SELECT IMAGE */}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];

                      if (!file) return;

                      setProofError("");
                      setProofSuccess("");

                      const allowedTypes = [
                        "image/jpeg",
                        "image/png",
                        "image/webp",
                      ];

                      if (!allowedTypes.includes(file.type)) {
                        setProofFile(null);
                        setProofPreview("");
                        setProofError(
                          "Format gambar harus JPG, PNG, atau WEBP."
                        );
                        event.currentTarget.value = "";
                        return;
                      }

                      if (file.size > 5 * 1024 * 1024) {
                        setProofFile(null);
                        setProofPreview("");
                        setProofError(
                          "Ukuran gambar maksimal 5 MB."
                        );
                        event.currentTarget.value = "";
                        return;
                      }

                      setProofFile(file);
                      setProofPreview(
                        URL.createObjectURL(file)
                      );
                    }}
                  />

                  {/* PREVIEW */}
                  {proofPreview && (
                    <div className="payment-proof-preview">
                      <p>Preview Bukti Pembayaran:</p>

                      <img
                        src={proofPreview}
                        alt="Payment Proof Preview"
                        className="payment-proof-image"
                      />
                    </div>
                  )}

                  {/* ERROR MESSAGE */}
                  {proofError && (
                    <div className="payment-notice rejected">
                      {proofError}
                    </div>
                  )}


                  {/* UPLOAD BUTTON */}
                  <button
                    type="button"
                    className="payment-button"
                    onClick={uploadProof}
                    disabled={!proofFile || proofUploading}
                  >
                    {proofUploading
                      ? "Uploading..."
                      : "Upload Payment Proof"}
                  </button>
                </div>
              </>
            ) : payment.status === "PAID" ? (
              <p>
                Your QRIS payment has been successfully verified
                by the store administrator.
              </p>
            ) : (
              <p>
                Your payment was rejected. Please contact the
                store administrator for further assistance.
              </p>
            )}
          </div>
        )}

        {/* COD */}
        {payment.method === "COD" && (
          <div className="payment-instructions">
            <h3>Cash on Delivery (COD)</h3>
            <p>
              Please prepare the payment amount when your package
              arrives at your delivery address.
            </p>
          </div>
        )}

        {/* PAYMENT STATUS NOTICE */}
        {payment.status === "PENDING" && (
          <div className="payment-notice pending">
            Your payment is waiting for verification by the
            store administrator.
          </div>
        )}

        {payment.status === "PAID" && (
          <div className="payment-notice paid">
            Your payment has been successfully verified.
            Thank you!
          </div>
        )}

        {payment.status === "REJECTED" && (
          <div className="payment-notice rejected">
            Your payment was rejected. Please contact the store
            administrator for further assistance.
          </div>
        )}

        <div className="payment-actions">
          <Link href="/shop" className="payment-button">
            Continue Shopping
          </Link>
        </div>
            </section>
            {/* PAYMENT PROOF SUCCESS MODAL */}
{proofSuccess && (
  <div
    className="payment-modal-overlay"
    onClick={() => setProofSuccess("")}
  >
    <div
      className="payment-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className="payment-modal-close"
        onClick={() => setProofSuccess("")}
        aria-label="Close modal"
      >
        ×
      </button>

      <div className="payment-modal-icon">
        ✓
      </div>

      <span className="payment-modal-eyebrow">
        STUDIO. PAYMENT
      </span>

      <h2 id="payment-modal-title">
        Proof Uploaded!
      </h2>

      <p>{proofSuccess}</p>

      <button
        type="button"
        className="payment-modal-button"
        onClick={() => setProofSuccess("")}
      >
        Continue
      </button>
    </div>
  </div>
)}
    </main>
  </div>
  );
}

export default function PaymentDetailPage() {
  return (
    <Suspense
fallback={
  <div className="customer-payment-layout">
    <CustomerSidebar />

    <main className="payment-page">
      <div className="payment-message">
        Loading payment page...
      </div>
    </main>
  </div>
}
    >
      <PaymentDetailContent />
    </Suspense>
  );
}
