
"use client";
import AdminSidebar from "../components/AdminSidebar";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./variants.css";
import "../products/products.css";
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

export default function AdminVariantsPage() {
  const router = useRouter();
function handleLogout() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("authUser");

  router.replace("/login");
  router.refresh();
}
  const [variants, setVariants] = useState<Variant[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmVariant, setConfirmVariant] = useState<Variant | null>(null);
const [deletingId, setDeletingId] = useState<number | null>(null);
const [successMessage, setSuccessMessage] = useState("");

  // Mengambil data Variant dan Product
  async function fetchData(token: string) {
    try {
      setLoading(true);
      setError("");

      const [variantResponse, productResponse] = await Promise.all([
        fetch(`${API_URL}/variants`, {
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

      if (!variantResponse.ok) {
        throw new Error("Gagal mengambil data varian.");
      }

      if (!productResponse.ok) {
        throw new Error("Gagal mengambil data produk.");
      }

      const variantData: Variant[] = await variantResponse.json();
      const productData: Product[] = await productResponse.json();

      setVariants(variantData);
      setProducts(productData);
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
  // Menghapus variant
async function handleDelete(idVariant: number) {
  try {
    setError("");

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      router.replace("/login");
      return;
    }

    setDeletingId(idVariant);

    const response = await fetch(
      `${API_URL}/variants/${idVariant}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || "Gagal menghapus varian."
      );
    }

    setConfirmVariant(null);
    setSuccessMessage("Varian berhasil dihapus!");

    await fetchData(token);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat menghapus varian."
    );
  } finally {
    setDeletingId(null);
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

  // Filter pencarian dan produk
  const filteredVariants = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return variants.filter((variant) => {
      const product = products.find(
        (item) => item.idProduct === variant.idProduct
      );

      const matchesSearch =
        variant.sku.toLowerCase().includes(keyword) ||
        variant.color.toLowerCase().includes(keyword) ||
        variant.size.toLowerCase().includes(keyword) ||
        (product?.name || "").toLowerCase().includes(keyword);

      const matchesProduct =
        selectedProduct === "ALL" ||
        variant.idProduct === Number(selectedProduct);

      return matchesSearch && matchesProduct;
    });
  }, [variants, products, search, selectedProduct]);

  function getProductName(idProduct: number) {
    const product = products.find(
      (item) => item.idProduct === idProduct
    );

    return product?.name || `Product #${idProduct}`;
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

        <section className="variants-content">
          {/* PAGE HEADING */}
         <div className="variants-heading">
  <div>
    <span className="product-eyebrow">STORE MANAGEMENT</span>
    <h2>Product Variants</h2>
    <p>
      Manage product sizes, colors, SKU, and stock.
    </p>
  </div>

  <Link
    href="/admin/variants/create"
    className="variant-add-button"
  >
    + Add New Variant
  </Link>
</div>  

          {/* STATISTICS */}
          <div className="variants-stats">
            <div className="variants-stat-card">
              <span>Total Variants</span>
              <strong>{variants.length}</strong>
            </div>

            <div className="variants-stat-card">
              <span>Total Products</span>
              <strong>{products.length}</strong>
            </div>

            <div className="variants-stat-card">
              <span>Filtered Results</span>
              <strong>{filteredVariants.length}</strong>
            </div>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="variants-toolbar">
            <input
              type="search"
              placeholder="Search product, color, size, or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              aria-label="Filter by product"
            >
              <option value="ALL">All Products</option>

              {products.map((product) => (
                <option
                  key={product.idProduct}
                  value={product.idProduct}
                >
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          {/* ERROR */}
          {error && (
            <div className="variants-error">
              {error}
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

          {/* VARIANT TABLE */}
          <div className="variants-table-container">
            <table className="variants-table">
              <thead>
  <tr>
    <th>Product</th>
    <th>Color</th>
    <th>Size</th>
    <th>SKU</th>
    <th>Stock</th>
    <th>Actions</th>
  </tr>
</thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="variants-empty">
                      Loading variants...
                    </td>
                  </tr>
                ) : filteredVariants.length > 0 ? (
                  filteredVariants.map((variant) => (
                    <tr key={variant.idVariant}>
                      <td>
                        <div className="variant-product-name">
                          <strong>
                            {getProductName(variant.idProduct)}
                          </strong>
                          <span>
                            Product #{variant.idProduct}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="variant-color">
                          {variant.color}
                        </span>
                      </td>

                      <td>
                        <span className="variant-size">
                          {variant.size}
                        </span>
                      </td>

                      <td>
                        <span className="variant-sku">
                          {variant.sku}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            Number(variant.stock) > 0
                              ? "variant-stock available"
                              : "variant-stock empty"
                          }
                        >
                          {variant.stock}
                        </span>
                      </td>
                      <td>
  <div className="variant-row-actions">
    <Link
      href={`/admin/variants/${variant.idVariant}`}
      className="variant-edit-button"
    >
      Edit
    </Link>

    <button
  type="button"
  className="variant-delete-button"
  onClick={() => setConfirmVariant(variant)}
>
  Delete
</button>
  </div>
</td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="variants-empty">
                      No variants found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="variants-footer">
            Showing {loading ? 0 : filteredVariants.length} of{" "}
            {variants.length} variants
          </div>
        </section>
      </main>
      {/* MODAL KONFIRMASI DELETE */}
{confirmVariant && (
  <div
    className="product-confirm-overlay"
    onClick={() => {
      if (deletingId === null) {
        setConfirmVariant(null);
      }
    }}
  >
    <div
      className="product-confirm-modal"
      role="dialog"
      aria-modal="true"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="product-confirm-icon">!</div>

      <span className="product-confirm-label">
        VARIANT MANAGEMENT
      </span>

      <h2>Delete Variant?</h2>

      <p>
        Apakah kamu yakin ingin menghapus varian ini?
      </p>

      <p>
  <strong>SKU:</strong> {confirmVariant.sku}
  <br />
  <strong>Product:</strong> {getProductName(confirmVariant.idProduct)}
  <br />
  <strong>Color:</strong> {confirmVariant.color}
  <br />
  <strong>Size:</strong> {confirmVariant.size}
</p>

      <div className="product-confirm-actions">
        <button
          type="button"
          className="product-confirm-cancel"
          disabled={deletingId !== null}
          onClick={() => setConfirmVariant(null)}
        >
          Cancel
        </button>

        <button
          type="button"
          className="product-confirm-submit"
          disabled={deletingId !== null}
          onClick={() => {
            void handleDelete(confirmVariant.idVariant);
          }}
        >
          {deletingId === confirmVariant.idVariant
            ? "Deleting..."
            : "Yes, Delete"}
        </button>
      </div>
    </div>
  </div>
)}

{/* MODAL SUKSES */}
{successMessage && (
  <div className="product-confirm-overlay">
    <div
      className="product-confirm-modal"
      role="dialog"
      aria-modal="true"
    >
      <div className="product-success-icon">✓</div>

      <span className="product-confirm-label">
        VARIANT MANAGEMENT
      </span>

      <h2>Variant Deleted!</h2>

      <p>{successMessage}</p>

      <div className="product-confirm-actions">
        <button
          type="button"
          className="product-confirm-submit"
          onClick={() => setSuccessMessage("")}
        >
          OK
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
}
