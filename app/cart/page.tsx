
"use client";
import CustomerSidebar from "../components/CustomerSidebar";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./cart.css";

const API_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(
    /\/$/,
    ""
  );

type CartItem = {
  idCartItem: number;
  idVariant: number;
  qty: number;
  variant: {
    idVariant: number;
    size: string;
    color: string;
    sku: string;
  };
  product: {
    idProduct: number;
    name: string;
    price: string | number;
    imageUrl: string | null;
  };
  subtotal: number;
};

type CartResponse = {
  idCart: number;
  idCustomer: number;
  items: CartItem[];
  total: number;
};

const formatPrice = (price: string | number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price));
};

export default function CartPage() {
  const router = useRouter();

  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<CartItem | null>(null);
const [removeSuccess, setRemoveSuccess] = useState("");
const [removeError, setRemoveError] = useState("");

  // Mengambil keranjang Customer dari database
  const fetchCart = useCallback(async (token: string) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/cart`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal mengambil data keranjang."
        );
      }

      setCart(data);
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

  // Memeriksa login dan role Customer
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

      fetchCart(token);
    } catch {
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("authUser");
      router.replace("/login");
    }
  }, [router, fetchCart]);

  // Mengubah jumlah produk melalui Backend
  async function changeQuantity(item: CartItem, change: number) {
    const newQty = item.qty + change;

    if (newQty < 1) return;

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setProcessingId(item.idCartItem);
      setActionError("");

      const response = await fetch(
        `${API_URL}/cart/items/${item.idCartItem}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            qty: newQty,
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Gagal mengubah jumlah produk."
        );
      }

      await fetchCart(token);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    } finally {
      setProcessingId(null);
    }
  }

 // Menghapus produk melalui Backend
async function handleRemove(item: CartItem) {
  const token = sessionStorage.getItem("accessToken");

  if (!token) {
    router.replace("/login");
    return;
  }

  try {
    setProcessingId(item.idCartItem);
    setRemoveError("");

    const response = await fetch(
      `${API_URL}/cart/items/${item.idCartItem}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.message || "Gagal menghapus produk."
      );
    }

    setConfirmRemove(null);
    setRemoveSuccess(
      `${item.product.name} berhasil dihapus dari keranjang.`
    );

    await fetchCart(token);
  } catch (err) {
    setRemoveError(
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat menghapus produk."
    );
  } finally {
    setProcessingId(null);
  }
}

  const items = cart?.items || [];

  const totalItems = items.reduce(
    (total, item) => total + item.qty,
    0
  );

  const subtotal = Number(cart?.total || 0);

return (
  <div className="customer-cart-layout">
    <CustomerSidebar />

    <main className="cart-page">
      <div className="cart-breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <span>Shopping Cart</span>
      </div>

      <header className="cart-header">
        <span className="cart-eyebrow">YOUR SELECTION</span>
        <h1>Shopping Cart</h1>
        <p>
          {totalItems} {totalItems === 1 ? "item" : "items"} in your bag
        </p>
      </header>

      {loading ? (
        <div className="cart-empty">
          <h2>Loading your cart...</h2>
        </div>
      ) : error ? (
        <div className="cart-empty">
          <h2>Unable to load cart</h2>
          <p>{error}</p>
          <button
            className="cart-continue-button"
            onClick={() => {
              const token = sessionStorage.getItem("accessToken");
              if (token) fetchCart(token);
            }}
          >
            Try Again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="cart-empty">
          <div className="cart-empty-icon">♡</div>
          <h2>Your bag is empty</h2>
          <p>
            Looks like you haven&apos;t added anything to your bag yet.
          </p>

          <Link href="/shop" className="cart-continue-button">
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-items-section">
            <div className="cart-section-heading">
              <h2>Your Items</h2>
              <span>{totalItems} items</span>
            </div>

            {actionError && (
              <p className="cart-action-error">{actionError}</p>
            )}

            <div className="cart-items-list">
              {items.map((item) => (
                <article
                  className="cart-item"
                  key={item.idCartItem}
                >
                  <div className="cart-item-image">
                    {item.product.imageUrl ? (
                      <img
                        src={item.product.imageUrl}
                        alt={item.product.name}
                      />
                    ) : (
                      <div>No image</div>
                    )}
                  </div>

                  <div className="cart-item-info">
                    <span className="cart-item-category">
                      {item.variant.sku}
                    </span>

                    <h3>{item.product.name.trim()}</h3>

                    <p className="cart-item-variant">
                      Color: {item.variant.color} | Size:{" "}
                      {item.variant.size}
                    </p>

                    <p className="cart-item-price">
                      {formatPrice(item.product.price)}
                    </p>

                    <div className="cart-item-actions">
                      <div className="cart-quantity-control">
                        <button
                          onClick={() => changeQuantity(item, -1)}
                          disabled={
                            item.qty <= 1 ||
                            processingId !== null
                          }
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>

                        <span>{item.qty}</span>

                        <button
                          onClick={() => changeQuantity(item, 1)}
                          disabled={processingId !== null}
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                  <button
  className="cart-remove-button"
  onClick={() => {
    setRemoveError("");
    setConfirmRemove(item);
  }}
  disabled={processingId !== null}
>
  Remove
</button>
                    </div>
                  </div>

                  <div className="cart-item-subtotal">
                    {formatPrice(item.subtotal)}
                  </div>
                </article>
              ))}
            </div>

            <Link href="/shop" className="cart-back-link">
              ← Continue Shopping
            </Link>
          </section>

          <aside className="cart-summary">
            <h2>Order Summary</h2>

            <div className="cart-summary-row">
              <span>Subtotal ({totalItems} items)</span>
              <span>{formatPrice(subtotal)}</span>
            </div>

            <div className="cart-summary-row">
              <span>Shipping</span>
              <span>Calculated at checkout</span>
            </div>

            <div className="cart-summary-divider" />

            <div className="cart-summary-total">
              <span>Total</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>

            <button
  className="cart-checkout-button"
  onClick={() => router.push("/checkout")}
>
  Proceed to Checkout
</button>

            <p className="cart-summary-note">
              Shipping costs will be calculated during checkout.
            </p>
          </aside>
        </div>
      )}
      {/* MODAL KONFIRMASI REMOVE */}
{confirmRemove && (
  <div
    className="cart-modal-overlay"
    onClick={() => {
      if (processingId === null) {
        setConfirmRemove(null);
        setRemoveError("");
      }
    }}
  >
    <div
      className="cart-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-confirm-title"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className="cart-modal-close"
        disabled={processingId !== null}
        onClick={() => {
          setConfirmRemove(null);
          setRemoveError("");
        }}
        aria-label="Close modal"
      >
        ×
      </button>

      <div className="cart-modal-icon warning">!</div>

      <span className="cart-modal-eyebrow">
        STUDIO. SHOPPING BAG
      </span>

      <h2 id="cart-confirm-title">Remove Item?</h2>

      <p>
        Are you sure you want to remove{" "}
        <strong>{confirmRemove.product.name}</strong>{" "}
        from your shopping cart?
      </p>

      {removeError && (
        <div className="cart-modal-error">
          {removeError}
        </div>
      )}

      <div className="cart-modal-actions">
        <button
          type="button"
          className="cart-modal-cancel"
          disabled={processingId !== null}
          onClick={() => {
            setConfirmRemove(null);
            setRemoveError("");
          }}
        >
          Cancel
        </button>

        <button
          type="button"
          className="cart-modal-delete"
          disabled={processingId !== null}
          onClick={() => {
            void handleRemove(confirmRemove);
          }}
        >
          {processingId === confirmRemove.idCartItem
            ? "Removing..."
            : "Yes, Remove"}
        </button>
      </div>
    </div>
  </div>
)}

{/* MODAL BERHASIL DIHAPUS */}
{removeSuccess && (
  <div className="cart-modal-overlay">
    <div
      className="cart-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-success-title"
    >
      <div className="cart-modal-icon success">✓</div>

      <span className="cart-modal-eyebrow">
        STUDIO. SHOPPING BAG
      </span>

      <h2 id="cart-success-title">Item Removed!</h2>

      <p>{removeSuccess}</p>

      <button
        type="button"
        className="cart-modal-success-button"
        onClick={() => setRemoveSuccess("")}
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