
"use client";
import AdminSidebar from "../components/AdminSidebar";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./products.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type Product = {
  idProduct: number;
  name: string;
  description: string;
  idCategory: number;
  imageUrl: string | null;
  price: string | number;
  isActive: boolean;
  createdAt: string;
};

export default function AdminProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [adminName, setAdminName] = useState("Store Admin");
  const [confirmProduct, setConfirmProduct] = useState<Product | null>(null);
const [deactivatingId, setDeactivatingId] = useState<number | null>(null);

  async function fetchProducts() {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("accessToken");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/products`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Gagal mengambil data produk.");
      }

      const data = await response.json();
      setProducts(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

    async function handleDelete(product: Product) {
  try {
    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      router.replace("/login");
      return;
    }

    setDeactivatingId(product.idProduct);

    const response = await fetch(
      `${API_URL}/products/${product.idProduct}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      const data = await response.json().catch(() => null);

      throw new Error(
        data?.message || "Gagal menonaktifkan produk."
      );
    }

   setConfirmProduct(null);

setSuccessMessage("Produk berhasil dinonaktifkan!");
await fetchProducts();
  } catch (err) {
  setError(
    err instanceof Error
      ? err.message
      : "Terjadi kesalahan."
  );
} finally {
    setDeactivatingId(null);
  }
}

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

      setAdminName(user.name || user.fullName || "Store Admin");
      fetchProducts();
    } catch {
      router.replace("/login");
    }
  }, [router]);

  function formatCurrency(price: string | number) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(price));
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function handleLogout() {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("authUser");
    router.push("/login");
  }

  const filteredProducts = products.filter((product) => {
    if (filter === "ACTIVE") return product.isActive;
    if (filter === "INACTIVE") return !product.isActive;
    return true;
  });

  const activeCount = products.filter((p) => p.isActive).length;
  const inactiveCount = products.filter((p) => !p.isActive).length;

  return (
    <div className="product-admin-layout">
      <AdminSidebar variant="product" />

      <main className="product-main">
        <header className="product-topbar">
          <div>
            <span className="product-eyebrow">ADMINISTRATION</span>
            <h1>Product Management</h1>
          </div>

          <div className="product-admin-profile">
            <div>
              <strong>{adminName}</strong>
              <span>Administrator</span>
            </div>
            <button onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <section className="product-content">
          <div className="product-heading">
            <div>
              <span className="product-eyebrow">STORE MANAGEMENT</span>
              <h2>All Products</h2>
              <p>Manage and monitor products from your store.</p>
            </div>

            <div className="product-heading-actions">
  <Link href="/admin/products/create" className="product-add-button">
    + Add Product
  </Link>

  <button className="product-refresh" onClick={fetchProducts}>
    Refresh Products
  </button>
</div>
          </div>

          <div className="product-stat-grid">
            <div className="product-stat-card">
              <span>Total Products</span>
              <strong>{products.length}</strong>
              <small>All registered products</small>
            </div>

            <div className="product-stat-card">
              <span>Active Products</span>
              <strong>{activeCount}</strong>
              <small>Available products</small>
            </div>

            <div className="product-stat-card">
              <span>Inactive Products</span>
              <strong>{inactiveCount}</strong>
              <small>Unavailable products</small>
            </div>
          </div>

          <section className="product-table-section">
            <div className="product-list-heading">
              <div>
                <span className="product-eyebrow">INVENTORY</span>
                <h3>Product List</h3>
              </div>
            </div>

            <div className="product-filters">
              {["ALL", "ACTIVE", "INACTIVE"].map((item) => (
                <button
                  key={item}
                  className={filter === item ? "selected" : ""}
                  onClick={() => setFilter(item)}
                >
                  {item}
                </button>
              ))}
            </div>

{error && <p className="product-error">{error}</p>}
            {loading ? (
              <p className="product-message">Loading products...</p>
            ) : filteredProducts.length === 0 ? (
              <p className="product-message">No products found.</p>
            ) : (
              <div className="product-table-wrapper">
                <table className="product-table">
                  <thead>
                    <tr>
                      <th>PRODUCT ID</th>
                      <th>PRODUCT</th>
                      <th>CATEGORY</th>
                      <th>PRICE</th>
                      <th>CREATED AT</th>
                      <th>STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product.idProduct}>
                        <td>#{product.idProduct}</td>

                        <td>
                          <strong>{product.name}</strong>
                          <span className="product-description">
                            {product.description}
                          </span>
                        </td>

                        <td>Category #{product.idCategory}</td>

                        <td className="product-price">
                          {formatCurrency(product.price)}
                        </td>

                        <td>{formatDate(product.createdAt)}</td>

                        <td>
                          <span
                            className={
                              product.isActive
                                ? "product-status active"
                                : "product-status inactive"
                            }
                          >
                            {product.isActive ? "ACTIVE" : "INACTIVE"}
                          </span>
                        </td>

                        <td>
  <div className="product-action-buttons">
    <Link
      href={`/admin/products/${product.idProduct}`}
      className="product-edit-link"
    >
      Edit
    </Link>

    {product.isActive && (
      <button
  type="button"
  className="product-delete-button"
  onClick={() => setConfirmProduct(product)}
>
  Deactivate
</button>
    )}
  </div>
</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </section>
      </main>
           {/* MODAL KONFIRMASI DEACTIVATE */}
      {confirmProduct && (
        <div
          className="product-confirm-overlay"
          onClick={() => {
            if (deactivatingId === null) {
              setConfirmProduct(null);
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
              PRODUCT MANAGEMENT
            </span>

            <h2>Deactivate Product?</h2>

            <p>
              Apakah kamu yakin ingin menonaktifkan produk{" "}
              <strong>{confirmProduct.name}</strong>?
              Produk tidak akan tersedia untuk dibeli customer.
            </p>

            <div className="product-confirm-actions">
              <button
                type="button"
                className="product-confirm-cancel"
                disabled={deactivatingId !== null}
                onClick={() => setConfirmProduct(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="product-confirm-submit"
                disabled={deactivatingId !== null}
                onClick={() => {
                  void handleDelete(confirmProduct);
                }}
              >
                {deactivatingId === confirmProduct.idProduct
                  ? "Deactivating..."
                  : "Yes, Deactivate"}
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
            <div className="product-success-icon">
              ✓
            </div>

            <span className="product-confirm-label">
              PRODUCT MANAGEMENT
            </span>

            <h2>Product Deactivated!</h2>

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
      )}   </div>
  );
}
