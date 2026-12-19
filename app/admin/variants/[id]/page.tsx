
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
import "../variants.css";
import "./edit.css";
import AdminSidebar from "../../components/AdminSidebar";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

type Variant = {
  idVariant: number;
  idProduct: number;
  size: string;
  color: string;
  sku: string;
  stock: number;
};

type Product = {
  idProduct: number;
  name: string;
  isActive: boolean;
};

function EditVariantContent() {
  const router = useRouter();
  const params = useParams();
  const id = String(params.id);

  function handleLogout() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("authUser");

  router.replace("/login");
  router.refresh();
}

  const [variant, setVariant] = useState<Variant | null>(null);
  const [products, setProducts] = useState<Product[]>([]);

  const [idProduct, setIdProduct] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [sku, setSku] = useState("");
  const [stock, setStock] = useState("0");

const [loading, setLoading] = useState(true);
const [saving, setSaving] = useState(false);
const [error, setError] = useState("");
const [successMessage, setSuccessMessage] = useState("");

  // Mengambil detail variant dan daftar produk
  useEffect(() => {
    async function fetchData() {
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

        const [variantResponse, productResponse] = await Promise.all([
          fetch(`${API_URL}/variants/${id}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }),
          fetch(`${API_URL}/products`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }),
        ]);

        const variantData = await variantResponse.json();
        const productData = await productResponse.json();

        if (!variantResponse.ok) {
          throw new Error(
            variantData.message || "Gagal mengambil detail varian."
          );
        }

        if (!productResponse.ok) {
          throw new Error(
            productData.message || "Gagal mengambil data produk."
          );
        }

        setVariant(variantData);
        setProducts(productData);

        setIdProduct(String(variantData.idProduct));
        setSize(variantData.size);
        setColor(variantData.color);
        setSku(variantData.sku);
        setStock(String(variantData.stock));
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

    fetchData();
  }, [id, router]);

  // Menyimpan perubahan variant
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!variant) return;

    if (!idProduct) {
      setError("Silakan pilih produk.");
      return;
    }

    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      setError("Stok harus berupa bilangan bulat minimal 0.");
      return;
    }

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      setError("Sesi login tidak ditemukan. Silakan login kembali.");
      return;
    }

    try {
      setSaving(true);

      const updateData = {
        ...(Number(idProduct) !== variant.idProduct && {
          idProduct: Number(idProduct),
        }),
        size: size.trim(),
        color: color.trim(),
        sku: sku.trim(),
        stock: Number(stock),
      };

      const response = await fetch(`${API_URL}/variants/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message || "Gagal memperbarui varian.";

        throw new Error(message);
      }

setSuccessMessage("Varian berhasil diperbarui!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memperbarui varian."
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
    <h1>Variant Management</h1>
  </div>

  <div className="product-topbar-actions">
    <Link href="/admin/variants" className="variant-edit-back">
      Back to Variants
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

        <section className="variant-edit-content">
          {loading ? (
            <p>Loading variant...</p>
          ) : error && !variant ? (
            <p className="variant-edit-error">{error}</p>
          ) : variant ? (
            <>
              <div className="variant-edit-heading">
                <span className="product-eyebrow">STORE MANAGEMENT</span>
                <h2>Edit Variant</h2>
                <p>Update information for variant #{variant.idVariant}.</p>
              </div>

              <form
                className="variant-edit-form"
                onSubmit={handleSubmit}
              >
                {/* PRODUCT */}
                <div className="variant-edit-group">
                  <label htmlFor="idProduct">Product</label>

                  <select
                    id="idProduct"
                    value={idProduct}
                    onChange={(e) => setIdProduct(e.target.value)}
                    required
                  >
                    <option value="">Select Product</option>

                    {products.map((product) => (
                      <option
                        key={product.idProduct}
                        value={product.idProduct}
                        disabled={
                          !product.isActive &&
                          String(product.idProduct) !== idProduct
                        }
                      >
                        {product.name} (#{product.idProduct})
                        {!product.isActive ? " - Inactive" : ""}
                      </option>
                    ))}
                  </select>

                  <span className="variant-edit-help">
                    Inactive products cannot be assigned to a different variant.
                  </span>
                </div>

                {/* COLOR AND SIZE */}
                <div className="variant-edit-row">
                  <div className="variant-edit-group">
                    <label htmlFor="color">Color</label>

                    <input
                      id="color"
                      type="text"
                      maxLength={50}
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      required
                    />
                  </div>

                  <div className="variant-edit-group">
                    <label htmlFor="size">Size</label>

                    <input
                      id="size"
                      type="text"
                      maxLength={20}
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* SKU */}
                <div className="variant-edit-group">
                  <label htmlFor="sku">SKU</label>

                  <input
                    id="sku"
                    type="text"
                    maxLength={100}
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    required
                  />

                  <span className="variant-edit-help">
                    SKU must be unique for every product variant.
                  </span>
                </div>

                {/* STOCK */}
                <div className="variant-edit-group">
                  <label htmlFor="stock">Stock Quantity</label>

                  <input
                    id="stock"
                    type="number"
                    min="0"
                    step="1"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    required
                  />
                </div>

                {/* ERROR */}
                {error && (
                  <div className="variant-edit-error">{error}</div>
                )}

                {/* ACTIONS */}
                <div className="variant-edit-actions">
                  <Link href="/admin/variants">Cancel</Link>

                  <button type="submit" disabled={saving}>
                    {saving ? "Saving Changes..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </>
          ) : null}
        </section>
            </main>

      {/* SUCCESS MODAL */}
      {successMessage && (
        <div className="product-confirm-overlay">
          <div
            className="product-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-variant-success-title"
          >
            <div className="product-success-icon">✓</div>

            <span className="product-confirm-label">
              VARIANT MANAGEMENT
            </span>

            <h2 id="edit-variant-success-title">
              Variant Updated!
            </h2>

            <p>{successMessage}</p>

            <div className="product-confirm-actions">
              <button
                type="button"
                className="product-confirm-submit"
                onClick={() => {
                  setSuccessMessage("");
                  router.push("/admin/variants");
                  router.refresh();
                }}
              >
                Back to Variants
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function EditVariantPage() {
  return (
    <Suspense
      fallback={
        <div className="product-message">
          Loading edit variant page...
        </div>
      }
    >
      <EditVariantContent />
    </Suspense>
  );
}
