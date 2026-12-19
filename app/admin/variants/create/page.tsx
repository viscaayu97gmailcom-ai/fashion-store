
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "../../products/products.css";
import "./create.css";
import AdminSidebar from "../../components/AdminSidebar";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

type Product = {
  idProduct: number;
  name: string;
  isActive: boolean;
};

export default function CreateVariantPage() {
  const router = useRouter();
function handleLogout() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("authUser");

  router.replace("/login");
  router.refresh();
}
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const [idProduct, setIdProduct] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [sku, setSku] = useState("");
  const [stock, setStock] = useState("0");

const [loading, setLoading] = useState(false);
const [error, setError] = useState("");
const [successMessage, setSuccessMessage] = useState("");
  

  // Mengambil produk aktif dari backend
  async function fetchProducts(token: string) {
    try {
      setProductsLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/products`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengambil data produk.");
      }

      const activeProducts: Product[] = data.filter(
        (product: Product) => product.isActive
      );

      setProducts(activeProducts);

      if (activeProducts.length > 0) {
        setIdProduct(String(activeProducts[0].idProduct));
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil produk."
      );
    } finally {
      setProductsLoading(false);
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

      fetchProducts(token);
    } catch {
      router.replace("/login");
    }
  }, [router]);

  // Menambahkan variant
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!idProduct) {
      setError("Silakan pilih produk terlebih dahulu.");
      return;
    }

    if (Number(stock) < 0 || !Number.isInteger(Number(stock))) {
      setError("Stok harus berupa bilangan bulat minimal 0.");
      return;
    }

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      setError("Sesi login tidak ditemukan. Silakan login kembali.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/variants`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          idProduct: Number(idProduct),
          size: size.trim(),
          color: color.trim(),
          sku: sku.trim(),
          stock: Number(stock),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message || "Gagal menambahkan varian.";

        throw new Error(message);
      }

setSuccessMessage("Varian berhasil ditambahkan!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan varian."
      );
    } finally {
      setLoading(false);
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
    <Link href="/admin/variants" className="variant-create-back">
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

        <section className="variant-create-content">
          <div className="variant-create-heading">
            <span className="product-eyebrow">STORE MANAGEMENT</span>
            <h2>Add New Variant</h2>
            <p>Enter the product variant information below.</p>
          </div>

          <form
            className="variant-create-form"
            onSubmit={handleSubmit}
          >
            {/* PRODUCT */}
            <div className="variant-form-group">
              <label htmlFor="idProduct">Product</label>

              <select
                id="idProduct"
                value={idProduct}
                onChange={(e) => setIdProduct(e.target.value)}
                disabled={productsLoading || products.length === 0}
                required
              >
                <option value="">
                  {productsLoading
                    ? "Loading products..."
                    : "Select Product"}
                </option>

                {products.map((product) => (
                  <option
                    key={product.idProduct}
                    value={product.idProduct}
                  >
                    {product.name} (#{product.idProduct})
                  </option>
                ))}
              </select>

              {!productsLoading && products.length === 0 && (
                <span className="variant-form-help">
                  No active products available. Activate a product first.
                </span>
              )}
            </div>

            {/* COLOR AND SIZE */}
            <div className="variant-form-row">
              <div className="variant-form-group">
                <label htmlFor="color">Color</label>

                <input
                  id="color"
                  type="text"
                  placeholder="Example: Black"
                  maxLength={50}
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  required
                />
              </div>

              <div className="variant-form-group">
                <label htmlFor="size">Size</label>

                <input
                  id="size"
                  type="text"
                  placeholder="Example: M"
                  maxLength={20}
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* SKU */}
            <div className="variant-form-group">
              <label htmlFor="sku">SKU</label>

              <input
                id="sku"
                type="text"
                placeholder="Example: TSHIRT-OVR-BLK-L-04"
                maxLength={100}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                required
              />

              <span className="variant-form-help">
                SKU must be unique for every product variant.
              </span>
            </div>

            {/* STOCK */}
            <div className="variant-form-group">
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
              <div className="variant-create-error">
                {error}
              </div>
            )}

            {/* ACTIONS */}
            <div className="variant-create-actions">
              <Link href="/admin/variants">
                Cancel
              </Link>

              <button
                type="submit"
                disabled={
                  loading ||
                  productsLoading ||
                  products.length === 0
                }
              >
                {loading ? "Saving Variant..." : "Save Variant"}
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
            aria-labelledby="create-variant-success-title"
          >
            <div className="product-success-icon">✓</div>

            <span className="product-confirm-label">
              VARIANT MANAGEMENT
            </span>

            <h2 id="create-variant-success-title">
              Variant Created!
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