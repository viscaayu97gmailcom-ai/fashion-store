
"use client";
import CustomerSidebar from "../components/CustomerSidebar";
import "./shop.css";
import { useEffect, useState } from "react";
import Link from "next/link";

const API_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(
    /\/$/,
    ""
  );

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

type Category = {
  idCategory: number;
  name: string;
};

function formatPrice(price: string | number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price));
}

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("default");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Mengambil produk dan kategori dari backend
  useEffect(() => {
    let cancelled = false;

    async function fetchShopData() {
      try {
        setLoading(true);
        setError("");

        const [productResponse, categoryResponse] = await Promise.all([
          fetch(`${API_URL}/products`, {
            cache: "no-store",
          }),
          fetch(`${API_URL}/categories`, {
            cache: "no-store",
          }),
        ]);

        if (!productResponse.ok) {
          throw new Error("Gagal mengambil data produk.");
        }

        if (!categoryResponse.ok) {
          throw new Error("Gagal mengambil data kategori.");
        }

        const productData: Product[] =
          await productResponse.json();

        const categoryData: Category[] =
          await categoryResponse.json();

        if (!cancelled) {
          setProducts(productData);
          setCategories(categoryData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Terjadi kesalahan saat mengambil data."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchShopData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Hanya menampilkan produk yang aktif
  const activeProducts = products.filter(
    (product) => product.isActive
  );

  // Filter kategori, pencarian, dan harga
  const filteredProducts = activeProducts
    .filter((product) =>
      selectedCategory === "ALL"
        ? true
        : product.idCategory === Number(selectedCategory)
    )
    .filter((product) => {
      const keyword = search.toLowerCase();

      return (
        product.name.toLowerCase().includes(keyword) ||
        product.description.toLowerCase().includes(keyword)
      );
    })
    .sort((a, b) => {
      if (sort === "low") {
        return Number(a.price) - Number(b.price);
      }

      if (sort === "high") {
        return Number(b.price) - Number(a.price);
      }

      return 0;
    });

return (
  <div className="customer-shop-layout">
    <CustomerSidebar />

    <main className="shop-page">
      {/* Shop Header */}
      <section className="shop-header">
        <p className="eyebrow">THE STUDIO COLLECTION</p>
        <h1>Find your everyday.</h1>
        <p>
          Thoughtful pieces, timeless style, and essentials
          made for every day.
        </p>
      </section>

      {/* Toolbar */}
      <section className="shop-toolbar">
        <div className="shop-categories">
          <button
            onClick={() => setSelectedCategory("ALL")}
            className={
              selectedCategory === "ALL"
                ? "category-filter active"
                : "category-filter"
            }
          >
            All
          </button>

          {categories.map((category) => (
            <button
              key={category.idCategory}
              onClick={() =>
                setSelectedCategory(String(category.idCategory))
              }
              className={
                selectedCategory === String(category.idCategory)
                  ? "category-filter active"
                  : "category-filter"
              }
            >
              {category.name}
            </button>
          ))}
        </div>

        <div className="shop-controls">
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
          >
            <option value="default">Sort: Featured</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>
        </div>
      </section>

      {/* Product Count */}
      <div className="shop-result-count">
        {loading ? "Loading products..." : `${filteredProducts.length} products`}
      </div>

      {/* Error */}
      {error && (
        <div className="shop-empty">
          <h3>Unable to load products.</h3>
          <p>{error}</p>
        </div>
      )}

      {/* Product Grid */}
      {!error && (
        <section className="shop-product-grid">
          {loading ? (
            <div className="shop-empty">
              <p>Loading collection...</p>
            </div>
          ) : filteredProducts.length > 0 ? (
            filteredProducts.map((product) => {
              const category = categories.find(
                (item) => item.idCategory === product.idCategory
              );

              return (
                <article
                  className="product-card"
                  key={product.idProduct}
                >
                  <Link
                    href={`/shop/${product.idProduct}`}
                    className="product-card-link"
                  >
                    <div className="product-image">
  {product.imageUrl ? (
    <img
      src={product.imageUrl.trim()}
      alt={product.name}
    />
  ) : (
    <div className="product-image-placeholder">
      Image Not Available
    </div>
  )}

  <span className="product-tag">NEW</span>

  <span className="quick-add" aria-hidden="true">
    +
  </span>
</div>

                    <div className="product-info">
                      <p>
                        {(category?.name || "PRODUCT").toUpperCase()}
                      </p>

                      <h3>{product.name}</h3>

                      <span className="product-price">
                        {formatPrice(product.price)}
                      </span>
                    </div>
                  </Link>
                </article>
              );
            })
          ) : (
            <div className="shop-empty">
              <h3>No products found.</h3>
              <p>Try another keyword or category.</p>

              <button
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("ALL");
                }}
              >
                Reset filters
              </button>
            </div>
          )}
        </section>
      )}
        </main>
  </div>
  );
}