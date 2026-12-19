
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminSidebar from "../components/AdminSidebar";
import "./product-colors.css";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

type Product = {
  idProduct: number;
  name: string;
  imageUrl: string | null;
  isActive: boolean;
};

type ProductColor = {
  idProductColor: number;
  idProduct: number;
  color: string;
  imageUrl: string;
};

export default function AdminProductColorsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [productColors, setProductColors] = useState<ProductColor[]>([]);

  const [color, setColor] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  const [adminName, setAdminName] = useState("Store Admin");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ProductColor | null>(null);
const [deleting, setDeleting] = useState(false);
  function getToken() {
    return sessionStorage.getItem("accessToken");
  }

  async function fetchProducts() {
    const token = getToken();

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
      throw new Error("Gagal mengambil daftar produk.");
    }

    const data: Product[] = await response.json();
    setProducts(data);

    if (data.length > 0) {
      setSelectedProductId(String(data[0].idProduct));
    }
  }

  async function fetchProductColors(productId: string) {
    if (!productId) {
      setProductColors([]);
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/product-colors/${productId}`,
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("Gagal mengambil warna produk.");
      }

      const data: ProductColor[] = await response.json();
      setProductColors(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    }
  }

  useEffect(() => {
    async function initialize() {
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

        await fetchProducts();
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          router.replace("/login");
        }
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, [router]);

  useEffect(() => {
    if (selectedProductId) {
      fetchProductColors(selectedProductId);
    } else {
      setProductColors([]);
    }

    resetForm();
  }, [selectedProductId]);

  function resetForm() {
    setColor("");
    setImageFile(null);
    setImagePreview("");
    setEditingId(null);
  }

  function handleImageChange(file: File | null) {
    setImageFile(file);

    if (file) {
      setImagePreview(URL.createObjectURL(file));
    } else {
      setImagePreview("");
    }
  }

  async function uploadImage(token: string) {
    if (!imageFile) return "";

    const formData = new FormData();
    formData.append("file", imageFile);

    const response = await fetch(
      `${API_URL}/product-colors/upload-image`,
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
        data?.message || "Gagal mengunggah gambar."
      );
    }

    return data.data.imageUrl as string;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedProductId) {
      setError("Pilih produk terlebih dahulu.");
      return;
    }

    if (!color.trim()) {
      setError("Nama warna wajib diisi.");
      return;
    }

    if (!editingId && !imageFile) {
      setError("Silakan pilih gambar untuk warna produk.");
      return;
    }

    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      let imageUrl = "";

      if (imageFile) {
        imageUrl = await uploadImage(token);
      }

      const editingColor = productColors.find(
        (item) => item.idProductColor === editingId
      );

      if (editingId && !imageFile) {
        imageUrl = editingColor?.imageUrl || "";
      }


const body = editingId
  ? {
      color: color.trim(),
      imageUrl,
    }
  : {
      idProduct: Number(selectedProductId),
      color: color.trim(),
      imageUrl,
    };


      const response = await fetch(
        editingId
          ? `${API_URL}/product-colors/${editingId}`
          : `${API_URL}/product-colors`,
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Gagal menyimpan warna produk."
        );
      }

      resetForm();
      await fetchProductColors(selectedProductId);

      setSuccess(
        editingId
          ? "Warna produk berhasil diperbarui."
          : "Warna produk berhasil ditambahkan."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item: ProductColor) {
    setEditingId(item.idProductColor);
    setColor(item.color);
    setImageFile(null);
    setImagePreview(item.imageUrl);
    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

function handleDelete(item: ProductColor) {
  setDeleteTarget(item);
  setError("");
  setSuccess("");
}

async function confirmDelete() {
  if (!deleteTarget) return;

  const token = getToken();

  if (!token) {
    router.replace("/login");
    return;
  }

  try {
    setDeleting(true);
    setError("");
    setSuccess("");

    const response = await fetch(
      `${API_URL}/product-colors/${deleteTarget.idProductColor}`,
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
        data?.message || "Gagal menghapus warna produk."
      );
    }

    await fetchProductColors(selectedProductId);

    setDeleteTarget(null);
    setSuccess("Warna produk berhasil dihapus.");
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan."
    );
  } finally {
    setDeleting(false);
  }
}

  function handleLogout() {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("authUser");
    router.push("/login");
  }

  const selectedProduct = products.find(
    (item) => String(item.idProduct) === selectedProductId
  );

  return (
    <div className="pc-admin-layout">
      <AdminSidebar variant="product" />

      <main className="pc-main">
        <header className="pc-topbar">
          <div>
            <span className="pc-eyebrow">ADMINISTRATION</span>
            <h1>Product Colors</h1>
          </div>

          <div className="pc-profile">
            <div>
              <strong>{adminName}</strong>
              <span>Administrator</span>
            </div>
            <button onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <section className="pc-content">
          <div className="pc-heading">
            <div>
              <span className="pc-eyebrow">STORE MANAGEMENT</span>
              <h2>Manage Product Colors</h2>
              <p>
                Atur warna dan gambar untuk setiap produk di toko.
              </p>
            </div>
          </div>

          {error && <div className="pc-alert error">{error}</div>}
          {success && (
            <div className="pc-alert success">{success}</div>
          )}

          <section className="pc-panel">
            <div className="pc-section-heading">
              <div>
                <span className="pc-eyebrow">PRODUCT SELECTION</span>
                <h3>Select Product</h3>
              </div>
            </div>

            {loading ? (
              <p className="pc-message">Loading products...</p>
            ) : products.length === 0 ? (
              <p className="pc-message">Belum ada produk.</p>
            ) : (
              <select
                className="pc-select"
                value={selectedProductId}
                onChange={(event) =>
                  setSelectedProductId(event.target.value)
                }
              >
                {products.map((item) => (
                  <option
                    key={item.idProduct}
                    value={item.idProduct}
                  >
                    #{item.idProduct} - {item.name}
                  </option>
                ))}
              </select>
            )}

            {selectedProduct && (
              <div className="pc-selected-product">
                {selectedProduct.imageUrl ? (
                  <img
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                  />
                ) : (
                  <div className="pc-no-image">No Image</div>
                )}

                <div>
                  <strong>{selectedProduct.name}</strong>
                  <span>
                    Product ID: #{selectedProduct.idProduct}
                  </span>
                </div>
              </div>
            )}
          </section>

          {selectedProduct && (
            <>
              <section className="pc-panel">
                <div className="pc-section-heading">
                  <div>
                    <span className="pc-eyebrow">
                      COLOR CONFIGURATION
                    </span>
                    <h3>
                      {editingId ? "Edit Product Color" : "Add Product Color"}
                    </h3>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="pc-form">
                  <label>
                    Color Name
                    <input
                      type="text"
                      value={color}
                      onChange={(event) => setColor(event.target.value)}
                      placeholder="Example: Navy, White, Black"
                      required
                    />
                  </label>

                  <label>
                    Color Image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) =>
                        handleImageChange(
                          event.target.files?.[0] || null
                        )
                      }
                    />
                    <small>
                      Format JPG, PNG, atau WebP. Maksimal 5 MB.
                      {editingId &&
                        " Kosongkan jika tidak ingin mengganti gambar."}
                    </small>
                  </label>

                  {imagePreview && (
                    <div className="pc-preview">
                      <span>Image Preview</span>
                      <img src={imagePreview} alt="Preview warna" />
                    </div>
                  )}

                  <div className="pc-form-actions">
                    <button
                      type="submit"
                      className="pc-submit"
                      disabled={saving}
                    >
                      {saving
                        ? "Saving..."
                        : editingId
                          ? "Update Color"
                          : "Save Color"}
                    </button>

                    {editingId && (
                      <button
                        type="button"
                        className="pc-cancel"
                        onClick={resetForm}
                        disabled={saving}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="pc-panel">
                <div className="pc-section-heading">
                  <div>
                    <span className="pc-eyebrow">INVENTORY</span>
                    <h3>Available Colors</h3>
                    <p>
                      {productColors.length} warna terdaftar untuk produk ini.
                    </p>
                  </div>

                  <button
                    className="pc-refresh"
                    onClick={() =>
                      fetchProductColors(selectedProductId)
                    }
                  >
                    Refresh
                  </button>
                </div>

                {productColors.length === 0 ? (
                  <p className="pc-message">
                    Belum ada warna untuk produk ini. Tambahkan warna
                    melalui form di atas.
                  </p>
                ) : (
                  <div className="pc-color-grid">
                    {productColors.map((item) => (
                      <article
                        className="pc-color-card"
                        key={item.idProductColor}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.color}
                          className="pc-color-image"
                        />

                        <div className="pc-color-info">
                          <strong>{item.color}</strong>
                          <span>
                            Color ID: #{item.idProductColor}
                          </span>
                        </div>

                        <div className="pc-card-actions">
                          <button
                            className="pc-edit"
                            onClick={() => handleEdit(item)}
                          >
                            Edit
                          </button>

                          <button
                            className="pc-delete"
                            onClick={() => handleDelete(item)}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
          {deleteTarget && (
  <div className="pc-confirm-overlay">
    <div className="pc-confirm-modal">
      <div className="pc-confirm-icon">!</div>

      <span className="pc-confirm-label">
        DELETE PRODUCT COLOR
      </span>

      <h2>Hapus Warna Produk?</h2>

      <p>
        Apakah kamu yakin ingin menghapus warna{" "}
        <strong>{deleteTarget.color}</strong> dari produk ini?
        <br />
        Data warna yang dihapus tidak dapat dikembalikan.
      </p>

      <div className="pc-confirm-actions">
        <button
          type="button"
          className="pc-confirm-cancel"
          onClick={() => setDeleteTarget(null)}
          disabled={deleting}
        >
          Cancel
        </button>

        <button
          type="button"
          className="pc-confirm-submit"
          onClick={confirmDelete}
          disabled={deleting}
        >
          {deleting ? "Deleting..." : "Delete Color"}
        </button>
      </div>
    </div>
  </div>
)}
        </section>
      </main>
    </div>
  );
}
