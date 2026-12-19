
"use client";

import {
  Suspense,
  useEffect,
  useState,
  type FormEvent,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import "../products.css";
import "./edit.css";
import AdminSidebar from "../../components/AdminSidebar";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

type Category = {
  idCategory: number;
  name: string;
};

type Product = {
  idProduct: number;
  name: string;
  description: string;
  idCategory: number;
  imageUrl: string | null;
  price: string | number;
  isActive: boolean;
};

function EditProductContent() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  function handleLogout() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("authUser");

  router.replace("/login");
  router.refresh();
}

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [idCategory, setIdCategory] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Membuat preview foto baru
  useEffect(() => {
    if (!imageFile) {
      setImagePreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreview(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [imageFile]);

  // Mengambil kategori
  async function fetchCategories(token: string) {
    try {
      setCategoriesLoading(true);

      const response = await fetch(`${API_URL}/categories`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Gagal mengambil data kategori.");
      }

      const data: Category[] = await response.json();
      setCategories(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil kategori."
      );
    } finally {
      setCategoriesLoading(false);
    }
  }

  // Validasi Admin dan mengambil data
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

      fetchProduct();
      fetchCategories(token);
    } catch {
      router.replace("/login");
    }
  }, [id, router]);

  // Mengambil detail produk
  async function fetchProduct() {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("accessToken");

      const response = await fetch(`${API_URL}/products/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal mengambil detail produk."
        );
      }

      setProduct(data);
      setName(data.name);
      setDescription(data.description || "");
      setIdCategory(String(data.idCategory));
      setPrice(String(Number(data.price)));
      setImageUrl(data.imageUrl || "");
      setIsActive(data.isActive);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  // Memilih foto baru
  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Format gambar harus JPG, JPEG, PNG, atau WEBP.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setImageFile(file);
  }

  // Memperbarui produk
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const token = sessionStorage.getItem("accessToken");

      if (!token) {
        throw new Error("Sesi login tidak ditemukan.");
      }

      let updatedImageUrl = imageUrl;

      // Upload hanya jika Admin memilih foto baru
      if (imageFile) {
        const formData = new FormData();
        formData.append("file", imageFile);

        const uploadResponse = await fetch(
          `${API_URL}/products/upload-image`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          }
        );

        const uploadData = await uploadResponse
          .json()
          .catch(() => null);

        if (!uploadResponse.ok) {
          const message = Array.isArray(uploadData?.message)
            ? uploadData.message.join(", ")
            : uploadData?.message || "Gagal mengupload gambar.";

          throw new Error(message);
        }

        updatedImageUrl = uploadData?.data?.imageUrl;

        if (!updatedImageUrl) {
          throw new Error("URL gambar tidak ditemukan dari server.");
        }
      }

      // Kirim perubahan produk ke backend
      const response = await fetch(`${API_URL}/products/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          idCategory: Number(idCategory),
          name: name.trim(),
          description: description.trim(),
          price: Number(price),
          imageUrl: updatedImageUrl,
          isActive,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message || "Gagal memperbarui produk.";

        throw new Error(message);
      }

setSuccessMessage("Produk berhasil diperbarui!");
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

  return (
    <div className="product-admin-layout">
      <AdminSidebar variant="product" />

      <main className="product-main">
        <header className="product-topbar">
  <div>
    <span className="product-eyebrow">ADMINISTRATION</span>
    <h1>Product Management</h1>
  </div>

  <div className="product-topbar-actions">
    <Link href="/admin/products" className="edit-back-link">
      Back to Products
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

        <section className="edit-product-content">
          {loading ? (
            <p>Loading product...</p>
          ) : error && !product ? (
            <p className="edit-product-error">{error}</p>
          ) : product ? (
            <>
              <div className="edit-product-heading">
                <span className="product-eyebrow">STORE MANAGEMENT</span>
                <h2>Edit Product</h2>
                <p>
                  Update information for product #{product.idProduct}.
                </p>
              </div>

              <form
                className="edit-product-form"
                onSubmit={handleSubmit}
              >
                {/* PRODUCT NAME */}
                <div className="edit-form-group">
                  <label htmlFor="name">Product Name</label>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                {/* DESCRIPTION */}
                <div className="edit-form-group">
                  <label htmlFor="description">Description</label>
                  <textarea
                    id="description"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  />
                </div>

                {/* CATEGORY AND PRICE */}
                <div className="edit-form-row">
                  <div className="edit-form-group">
                    <label htmlFor="category">Category</label>

                    <select
                      id="category"
                      value={idCategory}
                      onChange={(e) => setIdCategory(e.target.value)}
                      required
                      disabled={
                        categoriesLoading || categories.length === 0
                      }
                    >
                      <option value="">
                        {categoriesLoading
                          ? "Loading categories..."
                          : "Select Category"}
                      </option>

                      {categories.map((category) => (
                        <option
                          key={category.idCategory}
                          value={category.idCategory}
                        >
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="edit-form-group">
                    <label htmlFor="price">Price (Rupiah)</label>
                    <input
                      id="price"
                      type="number"
                      min="1"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* PRODUCT IMAGE */}
                <div className="edit-form-group">
                  <label htmlFor="productImage">Product Image</label>

                  <div className="edit-image-upload">
                    <input
                      id="productImage"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      onChange={handleImageChange}
                    />

                    <p className="edit-image-help">
                      Choose a new image to replace the current one.
                      Supported formats: JPG, JPEG, PNG, WEBP. Maximum 5 MB.
                    </p>

                    {(imagePreview || imageUrl) && (
                      <div className="edit-image-preview">
                        <img
                          src={imagePreview || imageUrl}
                          alt="Product preview"
                        />

                        <div className="edit-image-info">
                          <strong>
                            {imageFile
                              ? imageFile.name
                              : "Current product image"}
                          </strong>

                          <span>
                            {imageFile
                              ? `${(
                                  imageFile.size /
                                  1024 /
                                  1024
                                ).toFixed(2)} MB`
                              : "Existing image"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* PRODUCT STATUS */}
                <div className="edit-active-option">
                  <input
                    id="isActive"
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <label htmlFor="isActive">Active Product</label>
                </div>

                {error && (
                  <p className="edit-product-error">{error}</p>
                )}

                {/* BUTTONS */}
                <div className="edit-product-actions">
                  <Link href="/admin/products">Cancel</Link>

                  <button
                    type="submit"
                    disabled={saving || categoriesLoading}
                  >
                    {saving ? "Uploading & Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </>
          ) : null}
        </section>
      </main>
      {/* MODAL SUKSES EDIT PRODUCT */}
{successMessage && (
  <div className="product-confirm-overlay">
    <div
      className="product-confirm-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-product-success-title"
    >
      <div className="product-success-icon">
        ✓
      </div>

      <span className="product-confirm-label">
        PRODUCT MANAGEMENT
      </span>

      <h2 id="edit-product-success-title">
        Product Updated!
      </h2>

      <p>{successMessage}</p>

      <div className="product-confirm-actions">
        <button
          type="button"
          className="product-confirm-submit"
          onClick={() => {
            setSuccessMessage("");
            router.push("/admin/products");
          }}
        >
          Back to Products
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
}

export default function EditProductPage() {
  return (
    <Suspense
      fallback={
        <div className="product-message">
          Loading edit product page...
        </div>
      }
    >
      <EditProductContent />
    </Suspense>
  );
}
