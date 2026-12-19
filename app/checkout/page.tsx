
"use client";

import { useCallback, useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./checkout.css";
import CustomerSidebar from "../components/CustomerSidebar";

const API_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(
    /\/$/,
    ""
  );

type Address = {
  idAddress: number;
  recipientName: string;
  phone: string;
  fullAddress: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
};

type CartItem = {
  idCartItem: number;
  qty: number;
  variant: {
    color: string;
    size: string;
  };
  product: {
    name: string;
    price: string | number;
    imageUrl: string | null;
  };
  subtotal: number;
};

type CartResponse = {
  idCart: number;
  items: CartItem[];
  total: number;
};

type PaymentMethod = "BANK_TRANSFER" | "COD";

const SHIPPING_COST = 15000;

function formatPrice(value: number | string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export default function CheckoutPage() {
  const router = useRouter();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [cart, setCart] = useState<CartResponse | null>(null);

  const [selectedAddress, setSelectedAddress] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("BANK_TRANSFER");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);

  const fetchCheckoutData = useCallback(async (token: string) => {
    try {
      setLoading(true);
      setError("");

      const [addressResponse, cartResponse] = await Promise.all([
        fetch(`${API_URL}/addresses`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }),
        fetch(`${API_URL}/cart`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }),
      ]);

      const addressData = await addressResponse.json();
      const cartData = await cartResponse.json();

      if (!addressResponse.ok) {
        throw new Error(
          addressData.message || "Gagal mengambil alamat."
        );
      }

      if (!cartResponse.ok) {
        throw new Error(
          cartData.message || "Gagal mengambil keranjang."
        );
      }

      setAddresses(addressData);
      setCart(cartData);

      const defaultAddress = addressData.find(
        (address: Address) => address.isDefault
      );

      const initialAddress = defaultAddress || addressData[0];

      if (initialAddress) {
        setSelectedAddress(String(initialAddress.idAddress));
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data checkout."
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

      fetchCheckoutData(token);
    } catch {
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("authUser");
      router.replace("/login");
    }
  }, [router, fetchCheckoutData]);

  const items = cart?.items || [];
  const subtotal = Number(cart?.total || 0);
  const total = subtotal + SHIPPING_COST;

  async function handlePlaceOrder(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();

  if (!selectedAddress) {
    setError("Silakan pilih alamat pengiriman.");
    return;
  }

  if (items.length === 0) {
    return (
      <div className="customer-checkout-layout">
        <CustomerSidebar />

        <main className="checkout-page">
          <div className="checkout-message">
            <h1>Your Cart Is Empty</h1>
            <p>Add products to your cart before checkout.</p>
            <Link href="/shop" className="checkout-submit-button">
              Explore Collection
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const token = sessionStorage.getItem("accessToken");

  if (!token) {
    router.replace("/login");
    return;
  }

  let createdOrderId: number | null = null;

  try {
    setSubmitting(true);
    setError("");

    // 1. Membuat Order
    const orderResponse = await fetch(
      `${API_URL}/orders/checkout`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          idAddress: Number(selectedAddress),
          paymentMethod,
        }),
      }
    );

    const orderResult = await orderResponse.json().catch(() => null);

    if (!orderResponse.ok) {
      throw new Error(
        orderResult?.message || "Gagal membuat pesanan."
      );
    }

    // 2. Mengambil ID Order dari response backend
    const idOrder = Number(orderResult?.data?.order?.idOrder);

    if (!Number.isInteger(idOrder) || idOrder <= 0) {
      throw new Error(
        "Pesanan mungkin sudah dibuat, tetapi ID Order tidak ditemukan. Periksa riwayat pesanan sebelum mencoba checkout lagi."
      );
    }

    createdOrderId = idOrder;
    setOrderId(idOrder);

    // Backend sudah mengosongkan Cart setelah checkout berhasil
    setCart((previous) =>
      previous
        ? { ...previous, items: [], total: 0 }
        : previous
    );

    // 3. Otomatis membuat Payment berdasarkan Order
    const paymentResponse = await fetch(
      `${API_URL}/payments/orders/${idOrder}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const paymentResult = await paymentResponse.json().catch(() => null);

    if (!paymentResponse.ok) {
      throw new Error(
        paymentResult?.message || "Gagal membuat data pembayaran."
      );
    }

    // 4. Mengambil ID Payment
    const idPayment = Number(paymentResult?.data?.idPayment);

    if (!Number.isInteger(idPayment) || idPayment <= 0) {
      throw new Error(
        "Order berhasil dibuat, tetapi ID Payment tidak ditemukan."
      );
    }

    // 5. Mengarahkan Customer ke Payment Details
    router.replace(`/payment/${idPayment}`);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat checkout.";

    if (createdOrderId !== null) {
      // Order sudah berhasil dibuat, jangan ulangi Checkout
      setError(
        `Order #${createdOrderId} berhasil dibuat, tetapi Payment belum berhasil disiapkan. ${message} Jangan klik Place Order lagi. Silakan hubungi Admin untuk memeriksa pembayaran.`
      );

      setSuccess(true);
    } else {
      setError(message);
    }
  } finally {
    setSubmitting(false);
  }
}

if (loading) {
  return (
    <div className="customer-checkout-layout">
      <CustomerSidebar />

      <main className="checkout-page">
        <div className="checkout-message">
          Loading checkout...
        </div>
      </main>
    </div>
  );
}

if (success) {
  return (
    <div className="customer-checkout-layout">
      <CustomerSidebar />

      <main className="checkout-page">
        <div className="checkout-success">
          <div className="checkout-success-icon">✓</div>
          <span className="checkout-eyebrow">ORDER COMPLETED</span>
          <h1>Thank You for Your Order!</h1>
          <p>
            Your order has been successfully created.
            We appreciate your purchase.
          </p>

          {orderId && (
            <strong className="checkout-order-number">
              Order #{orderId}
            </strong>
          )}

          {error && (
  <div className="checkout-error">
    {error}
  </div>
)}

          <Link href="/shop" className="checkout-submit-button">
            Continue Shopping
          </Link>
                </div>
      </main>
    </div>
  );
}

  if (items.length === 0) {
    return (
      <main className="checkout-page">
        <div className="checkout-message">
          <h1>Your Cart Is Empty</h1>
          <p>Add products to your cart before checkout.</p>
          <Link href="/shop" className="checkout-submit-button">
            Explore Collection
          </Link>
        </div>
      </main>
    );
  }

return (
  <div className="customer-checkout-layout">
    <CustomerSidebar />

    <main className="checkout-page">
      <div className="checkout-breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/cart">Shopping Cart</Link>
        <span>/</span>
        <span>Checkout</span>
      </div>

      <header className="checkout-header">
        <span className="checkout-eyebrow">ALMOST YOURS</span>
        <h1>Checkout</h1>
        <p>Complete your information to place your order.</p>
      </header>

      {error && (
        <div className="checkout-error">
          {error}
        </div>
      )}

      <form
        className="checkout-layout"
        onSubmit={handlePlaceOrder}
      >
        <div className="checkout-main-content">
          {/* SHIPPING ADDRESS */}
          <section className="checkout-section">
            <div className="checkout-section-heading">
              <span>01</span>
              <div>
                <h2>Shipping Address</h2>
                <p>Select where you want your order delivered.</p>
              </div>
            </div>

            {addresses.length === 0 ? (
              <div className="checkout-message">
                <p>You have not added a shipping address yet.</p>
              </div>
            ) : (
              <div className="checkout-address-list">
                {addresses.map((address) => (
                  <label
                    key={address.idAddress}
                    className={`checkout-address-card ${
                      selectedAddress === String(address.idAddress)
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      value={address.idAddress}
                      checked={
                        selectedAddress === String(address.idAddress)
                      }
                      onChange={(e) =>
                        setSelectedAddress(e.target.value)
                      }
                    />

                    <div className="checkout-address-info">
                      <div className="checkout-address-top">
                        <strong>{address.recipientName}</strong>

                        {address.isDefault && (
                          <span className="checkout-default-badge">
                            DEFAULT
                          </span>
                        )}
                      </div>

                      <p>{address.phone}</p>
                      <p>{address.fullAddress}</p>
                      <p>
                        {address.city}, {address.postalCode}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </section>

          {/* PAYMENT METHOD */}
          <section className="checkout-section">
            <div className="checkout-section-heading">
              <span>02</span>
              <div>
                <h2>Payment Method</h2>
                <p>Choose your preferred payment method.</p>
              </div>
            </div>

            <div className="checkout-payment-list">
              <label
                className={`checkout-payment-card ${
                  paymentMethod === "BANK_TRANSFER" ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="BANK_TRANSFER"
                  checked={paymentMethod === "BANK_TRANSFER"}
                  onChange={() => setPaymentMethod("BANK_TRANSFER")}
                />

                <div>
                  <strong>Bank Transfer</strong>
                  <p>Pay through a manual bank transfer.</p>
                </div>
              </label>

              <label
                className={`checkout-payment-card ${
                  paymentMethod === "COD" ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="COD"
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                />

                <div>
                  <strong>Cash on Delivery (COD)</strong>
                  <p>Pay when your order arrives.</p>
                </div>
              </label>
            </div>
          </section>

          <Link href="/cart" className="checkout-back-link">
            ← Back to Cart
          </Link>
        </div>

        {/* ORDER SUMMARY */}
        <aside className="checkout-summary">
          <h2>Order Summary</h2>

          <div className="checkout-item-list">
            {items.map((item) => (
              <div
                className="checkout-item"
                key={item.idCartItem}
              >
                <div className="checkout-item-image">
                  {item.product.imageUrl ? (
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name}
                    />
                  ) : (
                    <span>No image</span>
                  )}
                </div>

                <div className="checkout-item-info">
                  <strong>{item.product.name.trim()}</strong>
                  <span>
                    {item.variant.color} / {item.variant.size}
                  </span>
                  <span>Qty: {item.qty}</span>
                </div>

                <strong className="checkout-item-price">
                  {formatPrice(item.subtotal)}
                </strong>
              </div>
            ))}
          </div>

          <div className="checkout-summary-row">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <div className="checkout-summary-row">
            <span>Shipping</span>
            <span>{formatPrice(SHIPPING_COST)}</span>
          </div>

          <div className="checkout-summary-divider" />

          <div className="checkout-summary-total">
            <span>Total</span>
            <strong>{formatPrice(total)}</strong>
          </div>

          <button
            type="submit"
            className="checkout-submit-button"
            disabled={submitting || !selectedAddress}
          >
            {submitting ? "Placing Order..." : "Place Order"}
          </button>

          <p className="checkout-note">
            Your order will be processed after it is successfully placed.
          </p>
        </aside>
      </form>
         </main>
    </div>
  );
}