
"use client";
import AdminSidebar from "../components/AdminSidebar";
import "../products/products.css";
import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./categories.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type Category = {
  idCategory: number;
  name: string;
};

export default function AdminCategoriesPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryName, setCategoryName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
const [editName, setEditName] = useState("");
const [updating, setUpdating] = useState(false);
  const [adminName, setAdminName] = useState("Store Admin");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
const [error, setError] = useState("");
const [success, setSuccess] = useState("");
const [successTitle, setSuccessTitle] = useState("");
  const [confirmDeleteCategory, setConfirmDeleteCategory] =
  useState<Category | null>(null);

const [deletingCategoryId, setDeletingCategoryId] =
  useState<number | null>(null);

const [deleteSuccess, setDeleteSuccess] = useState("");

  async function fetchCategories() {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("accessToken");

      if (!token) {
        router.replace("/login");
        return;
      }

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
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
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
      fetchCategories();
    } catch {
      router.replace("/login");
    }
  }, [router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token = sessionStorage.getItem("accessToken");

      const response = await fetch(`${API_URL}/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: categoryName.trim(),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message || "Gagal menambahkan kategori.";

        throw new Error(message);
      }

setCategoryName("");
setSuccessTitle("Category Created!");
setSuccess("Kategori berhasil ditambahkan!");

      await fetchCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(category: Category) {
  setEditingId(category.idCategory);
  setEditName(category.name);
  setError("");
  setSuccess("");
}

function handleCancelEdit() {
  setEditingId(null);
  setEditName("");
}

async function handleUpdate(idCategory: number) {
  if (!editName.trim()) {
    setError("Nama kategori tidak boleh kosong.");
    return;
  }

  try {
    setUpdating(true);
    setError("");
    setSuccess("");

    const token = sessionStorage.getItem("accessToken");

    const response = await fetch(
      `${API_URL}/categories/${idCategory}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editName.trim(),
        }),
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.message || "Gagal memperbarui kategori."
      );
    }

setSuccessTitle("Category Updated!");
setSuccess("Kategori berhasil diperbarui!");
setEditingId(null);
setEditName("");

    await fetchCategories();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan."
    );
  } finally {
    setUpdating(false);
  }
}


async function handleDelete(category: Category) {
  const token = sessionStorage.getItem("accessToken");

  if (!token) {
    router.replace("/login");
    return;
  }

  try {
    setDeletingCategoryId(category.idCategory);
    setError("");

    const response = await fetch(
      `${API_URL}/categories/${category.idCategory}`,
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
        data?.message || "Gagal menghapus kategori."
      );
    }

    if (editingId === category.idCategory) {
      handleCancelEdit();
    }

    setConfirmDeleteCategory(null);
    setDeleteSuccess(
      `Kategori "${category.name}" berhasil dihapus!`
    );

    await fetchCategories();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan."
    );
  } finally {
    setDeletingCategoryId(null);
  }
}


  function handleLogout() {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("authUser");
    router.push("/login");
  }

  return (
    <div className="category-admin-layout">
      <AdminSidebar variant="product" />

      <main className="category-main">
        <header className="category-topbar">
          <div>
            <span className="category-eyebrow">ADMINISTRATION</span>
            <h1>Category Management</h1>
          </div>

          <div className="category-admin-profile">
            <div>
              <strong>{adminName}</strong>
              <span>Administrator</span>
            </div>

            <button onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <section className="category-content">
          <div className="category-heading">
            <div>
              <span className="category-eyebrow">STORE MANAGEMENT</span>
              <h2>All Categories</h2>
              <p>Manage product categories in your store.</p>
            </div>

            <button
              className="category-refresh"
              onClick={fetchCategories}
            >
              Refresh Categories
            </button>
          </div>

          <div className="category-stat-grid">
            <div className="category-stat-card">
              <span>Total Categories</span>
              <strong>{categories.length}</strong>
              <small>Registered categories</small>
            </div>
          </div>

          <section className="category-form-section">
            <span className="category-eyebrow">CATEGORY MANAGEMENT</span>
            <h3>Add New Category</h3>

            <form
              className="category-form"
              onSubmit={handleSubmit}
            >
              <div className="category-form-group">
                <label htmlFor="categoryName">Category Name</label>

                <input
                  id="categoryName"
                  type="text"
                  placeholder="Enter category name"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  required
                />
              </div>

              {error && (
                <p className="category-error">{error}</p>
              )}

              <div className="category-form-actions">
                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Add Category"}
                </button>
              </div>
            </form>
          </section>

          <section className="category-list-section">
            <span className="category-eyebrow">INVENTORY</span>
            <h3>Category List</h3>

            {loading ? (
              <p className="category-message">Loading categories...</p>
            ) : categories.length === 0 ? (
              <p className="category-message">
                No categories found.
              </p>
            ) : (
              <div className="category-table-wrapper">
                <table className="category-table">
                  <thead>
                    <tr>
  <th>CATEGORY ID</th>
  <th>CATEGORY NAME</th>
  <th>ACTION</th>
</tr>
                  </thead>

                  <tbody>
  {categories.map((category) => (
    <tr key={category.idCategory}>
      <td>#{category.idCategory}</td>

      <td>
        {editingId === category.idCategory ? (
          <input
            type="text"
            className="category-edit-input"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
        ) : (
          <strong>{category.name}</strong>
        )}
      </td>

      <td>
        {editingId === category.idCategory ? (
          <div className="category-row-actions">
            <button
              className="category-save-button"
              onClick={() => handleUpdate(category.idCategory)}
              disabled={updating}
            >
              {updating ? "Saving..." : "Save"}
            </button>

            <button
              className="category-cancel-button"
              onClick={handleCancelEdit}
              disabled={updating}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="category-row-actions">
  <button
    className="category-edit-button"
    onClick={() => handleEdit(category)}
  >
    Edit
  </button>

<button
  className="category-delete-button"
  onClick={() => setConfirmDeleteCategory(category)}
>
  Delete
</button>
</div>
        )}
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
      {/* MODAL KONFIRMASI DELETE CATEGORY */}
{confirmDeleteCategory && (
  <div
    className="product-confirm-overlay"
    onClick={() => {
      if (deletingCategoryId === null) {
        setConfirmDeleteCategory(null);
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
        CATEGORY MANAGEMENT
      </span>

      <h2>Delete Category?</h2>

      <p>
        Apakah kamu yakin ingin menghapus kategori{" "}
        <strong>{confirmDeleteCategory.name}</strong>?
      </p>

      <div className="product-confirm-actions">
        <button
          type="button"
          className="product-confirm-cancel"
          disabled={deletingCategoryId !== null}
          onClick={() => setConfirmDeleteCategory(null)}
        >
          Cancel
        </button>

        <button
          type="button"
          className="product-confirm-submit"
          disabled={deletingCategoryId !== null}
          onClick={() => {
            void handleDelete(confirmDeleteCategory);
          }}
        >
          {deletingCategoryId === confirmDeleteCategory.idCategory
            ? "Deleting..."
            : "Yes, Delete"}
        </button>
      </div>
    </div>
  </div>
)}

{/* MODAL SUKSES */}
{deleteSuccess && (
  <div className="product-confirm-overlay">
    <div
      className="product-confirm-modal"
      role="dialog"
      aria-modal="true"
    >
      <div className="product-success-icon">✓</div>

      <span className="product-confirm-label">
        CATEGORY MANAGEMENT
      </span>

      <h2>Category Deleted!</h2>

      <p>{deleteSuccess}</p>

      <div className="product-confirm-actions">
        <button
          type="button"
          className="product-confirm-submit"
          onClick={() => setDeleteSuccess("")}
        >
          OK
        </button>
      </div>
    </div>
  </div>
)}
{/* MODAL SUKSES ADD / EDIT CATEGORY */}
{success && (
  <div className="product-confirm-overlay">
    <div
      className="product-confirm-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-success-title"
    >
      <div className="product-success-icon">✓</div>

      <span className="product-confirm-label">
        CATEGORY MANAGEMENT
      </span>

      <h2 id="category-success-title">
        {successTitle}
      </h2>

      <p>{success}</p>

      <div className="product-confirm-actions">
        <button
          type="button"
          className="product-confirm-submit"
          onClick={() => {
            setSuccess("");
            setSuccessTitle("");
          }}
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
