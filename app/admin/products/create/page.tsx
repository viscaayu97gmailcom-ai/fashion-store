
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "../products.css";
import "./create.css";
import AdminSidebar from "../../components/AdminSidebar";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

type Category = {
  idCategory: number;
  name: string;
};

export default function CreateProductPage() {
  const router = useRouter();
  function handleLogout() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("authUser");

  router.replace("/login");
  router.refresh();
}

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [idCategory, setIdCategory] = useState("");
  const [price, setPrice] = useState("");

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const [isActive, setIsActive] = useState(true);
const [loading, setLoading] = useState(false);
const [error, setError] = useState("");
const [successMessage, setSuccessMessage] = useState("");

  // Preview gambar sebelum diupload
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

  // Mengambil kategori dari backend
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

      if (data.length > 0) {
        setIdCategory(String(data[0].idCategory));
      } else {
        setError("Belum ada kategori yang tersedia.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil kategori."
      );
    } finally {
      setCategoriesLoading(false);
    }
  }

  // Validasi Admin dan mengambil kategori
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

      fetchCategories(token);
    } catch {
      router.replace("/login");
    }
  }, [router]);

  // Memilih gambar dari komputer
  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Format gambar harus JPG, JPEG, PNG, atau WEBP.");
      setImageFile(null);
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 5 MB.");
      setImageFile(null);
      e.target.value = "";
      return;
    }

    setError("");
    setImageFile(file);
  }

  // Upload gambar kemudian membuat produk
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!imageFile) {
      setError("Silakan pilih gambar produk terlebih dahulu.");
      return;
    }

    if (!idCategory) {
      setError("Silakan pilih kategori produk.");
      return;
    }

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      setError("Sesi login tidak ditemukan. Silakan login kembali.");
      return;
    }

    setLoading(true);

    try {
      // STEP 1: Upload gambar ke backend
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

      const uploadData = await uploadResponse.json().catch(() => null);

      if (!uploadResponse.ok) {
        const message = Array.isArray(uploadData?.message)
          ? uploadData.message.join(", ")
          : uploadData?.message || "Gagal mengupload gambar.";

        throw new Error(message);
      }

      const uploadedImageUrl = uploadData?.data?.imageUrl;

      if (!uploadedImageUrl) {
        throw new Error("URL gambar tidak ditemukan dari server.");
      }

      // STEP 2: Simpan produk menggunakan URL gambar hasil upload
      const response = await fetch(`${API_URL}/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          idCategory: Number(idCategory),
          name: name.trim(),
          description: description.trim(),
          price: Number(price),
          imageUrl: uploadedImageUrl,
          isActive,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message || "Gagal menambahkan produk.";

        throw new Error(message);
      }

setSuccessMessage("Produk dan gambar berhasil ditambahkan!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan produk."
      );
    } finally {
      setLoading(false);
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
    <Link
      href="/admin/products"
      className="create-back-link"
    >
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

        <section className="create-product-content">
          <div className="create-product-heading">
            <span className="product-eyebrow">STORE MANAGEMENT</span>
            <h2>Add New Product</h2>
            <p>Enter the information below to add a new product.</p>
          </div>

          <form
            className="create-product-form"
            onSubmit={handleSubmit}
          >
            {/* PRODUCT NAME */}
            <div className="create-form-group">
              <label htmlFor="name">Product Name</label>
              <input
                id="name"
                type="text"
                placeholder="Enter product name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* DESCRIPTION */}
            <div className="create-form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                placeholder="Enter product description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={4}
              />
            </div>

            {/* CATEGORY AND PRICE */}
            <div className="create-form-row">
              <div className="create-form-group">
                <label htmlFor="category">Category</label>
                <select
                  id="category"
                  value={idCategory}
                  onChange={(e) => setIdCategory(e.target.value)}
                  required
                  disabled={categoriesLoading || categories.length === 0}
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

              <div className="create-form-group">
                <label htmlFor="price">Price (Rupiah)</label>
                <input
                  id="price"
                  type="number"
                  min="1"
                  placeholder="Example: 150000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* PRODUCT IMAGE UPLOAD */}
            <div className="create-form-group">
              <label htmlFor="productImage">Product Image</label>

              <div className="create-image-upload">
                <input
                  id="productImage"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  onChange={handleImageChange}
                />

                <p className="create-image-help">
                  Supported formats: JPG, JPEG, PNG, WEBP. Maximum size: 5 MB.
                </p>

                {imagePreview && (
                  <div className="create-image-preview">
                    <img
                      src={imagePreview}
                      alt="Product preview"
                    />

                    <div className="create-image-info">
                      <strong>{imageFile?.name}</strong>
                      <span>
                        {imageFile
                          ? `${(imageFile.size / 1024 / 1024).toFixed(2)} MB`
                          : ""}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* PRODUCT STATUS */}
            <div className="create-active-option">
              <input
                id="isActive"
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />

              <label htmlFor="isActive">
                Activate this product
              </label>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <p className="create-product-error">{error}</p>
            )}

            {/* FORM BUTTONS */}
            <div className="create-product-actions">
              <Link href="/admin/products">
                Cancel
              </Link>

              <button
                type="submit"
                disabled={loading || categoriesLoading}
              >
                {loading
                  ? "Uploading & Saving..."
                  : "Save Product"}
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
            aria-labelledby="create-product-success-title"
          >
            <div className="product-success-icon">✓</div>

            <span className="product-confirm-label">
              PRODUCT MANAGEMENT
            </span>

            <h2 id="create-product-success-title">
              Product Created!
            </h2>

            <p>{successMessage}</p>

            <div className="product-confirm-actions">
              <button
                type="button"
                className="product-confirm-submit"
                onClick={() => {
                  setSuccessMessage("");
                  router.push("/admin/products");
                  router.refresh();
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