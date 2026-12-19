
"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import "./detail.css";
import CustomerSidebar from "../../components/CustomerSidebar";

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
};

type Variant = {
  idVariant: number;
  idProduct: number;
  size: string;
  color: string;
  sku: string;
  stock: number;
};

type ProductColor = {
  idProductColor: number;
  idProduct: number;
  color: string;
  imageUrl: string;
};

type Category = {
  idCategory: number;
  name: string;
};

const formatPrice = (price: string | number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price));
};

function ProductDetailContent() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();

  const idProduct = Number(params.slug);

const [product, setProduct] = useState<Product | null>(null);
const [categoryName, setCategoryName] = useState("");
const [variants, setVariants] = useState<Variant[]>([]);
const [productColors, setProductColors] = useState<ProductColor[]>([]);

  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);

  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{
  title: string;
  message: string;
  type: "success" | "error" | "info";
} | null>(null);

  // Mengambil detail produk, kategori, dan variant dari backend
  useEffect(() => {
    let cancelled = false;

    async function fetchProductDetail() {
      try {
        setLoading(true);
        setError("");

        if (!Number.isInteger(idProduct) || idProduct <= 0) {
          throw new Error("ID produk tidak valid.");
        }

const [
  productResponse,
  variantResponse,
  categoryResponse,
  productColorResponse,
] = await Promise.all([
  fetch(`${API_URL}/products/${idProduct}`, {
    cache: "no-store",
  }),
  fetch(`${API_URL}/variants`, {
    cache: "no-store",
  }),
  fetch(`${API_URL}/categories`, {
    cache: "no-store",
  }),
  fetch(`${API_URL}/product-colors/${idProduct}`, {
    cache: "no-store",
  }),
]);

        if (!productResponse.ok) {
          throw new Error("Produk tidak ditemukan.");
        }

        if (!variantResponse.ok) {
          throw new Error("Gagal mengambil data variant.");
        }

        if (!categoryResponse.ok) {
          throw new Error("Gagal mengambil data kategori.");
        }

        const productData: Product = await productResponse.json();
        const variantData: Variant[] = await variantResponse.json();
        const categoryData: Category[] = await categoryResponse.json();
        const productColorData: ProductColor[] =
  productColorResponse.ok
    ? await productColorResponse.json()
    : [];

        if (!productData.isActive) {
          throw new Error("Produk ini sedang tidak tersedia.");
        }

        const productVariants = variantData.filter(
          (variant) => variant.idProduct === productData.idProduct
        );

        const category = categoryData.find(
          (item) => item.idCategory === productData.idCategory
        );

        if (!cancelled) {
setProduct(productData);
setVariants(productVariants);
setProductColors(productColorData);
setCategoryName(category?.name || "Collection");

          if (productVariants.length > 0) {
            setSelectedColor(productVariants[0].color);
            setSelectedSize(productVariants[0].size);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Terjadi kesalahan."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProductDetail();

    return () => {
      cancelled = true;
    };
  }, [idProduct]);

  // Mengambil variant sesuai warna dan ukuran
  const selectedVariant = variants.find(
    (variant) =>
      variant.color === selectedColor &&
      variant.size === selectedSize
  );
const selectedProductColor = productColors.find(
  (item) =>
    item.color.trim().toLowerCase() ===
    selectedColor.trim().toLowerCase()
);

const selectedImageUrl =
  selectedProductColor?.imageUrl || product?.imageUrl;
  const availableColors = Array.from(
    new Set(variants.map((variant) => variant.color))
  );

  const availableSizes = variants
    .filter((variant) => variant.color === selectedColor)
    .map((variant) => variant.size);

  // Mengubah warna dan menyesuaikan ukuran yang tersedia
  function handleColorChange(color: string) {
    const colorVariants = variants.filter(
      (variant) => variant.color === color
    );

    setSelectedColor(color);
    setSelectedSize(colorVariants[0]?.size || "");
    setQuantity(1);
  }

  // Menambahkan produk ke Cart Backend
async function handleAddToCart(redirectToCart = false) {
  if (!selectedVariant) {
    setNotice({
      title: "Select Your Variant",
      message: "Please select an available color and size.",
      type: "error",
    });
    return;
  }

  if (selectedVariant.stock <= 0) {
    setNotice({
      title: "Out of Stock",
      message: "This product is currently out of stock.",
      type: "error",
    });
    return;
  }

  const token = sessionStorage.getItem("accessToken");
  const userData = sessionStorage.getItem("authUser");

  if (!token || !userData) {
    router.push("/login");
    return;
  }

  try {
    const user = JSON.parse(userData);

    if (String(user.role).toUpperCase() !== "CUSTOMER") {
      setNotice({
        title: "Access Denied",
        message: "Please login using a Customer account.",
        type: "error",
      });
      return;
    }
  } catch {
    router.push("/login");
    return;
  }

  try {
    setAdding(true);

    const response = await fetch(`${API_URL}/cart/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        idVariant: selectedVariant.idVariant,
        qty: quantity,
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.message || "Failed to add product to cart."
      );
    }
    // Jika tombol Buy Now diklik, langsung menuju Cart
if (redirectToCart) {
  router.push("/cart");
  return;
}

    setNotice({
      title: "Added to Cart!",
      message: `${product?.name} successfully added to your cart.`,
      type: "success",
    });
  } catch (err) {
    setNotice({
      title: "Unable to Add Product",
      message:
        err instanceof Error
          ? err.message
          : "Failed to add product to cart.",
      type: "error",
    });
  } finally {
    setAdding(false);
  }
}

if (loading) {
  return (
    <div className="customer-product-detail-layout">
      <CustomerSidebar />

      <main className="detail-not-found">
        <p>Loading product details...</p>
      </main>
    </div>
  );
}
if (error || !product) {
  return (
    <div className="customer-product-detail-layout">
      <CustomerSidebar />

      <main className="detail-not-found">
        <h1>Product unavailable</h1>
        <p>{error || "The product could not be found."}</p>
        <Link href="/shop" className="detail-back-link">
          Back to Shop
        </Link>
      </main>
    </div>
  );
}

return (
  <div className="customer-product-detail-layout">
    <CustomerSidebar />

    <main className="detail-page">
      <div className="detail-breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/shop">Shop</Link>
        <span>/</span>
        <span>{product.name}</span>
      </div>

      <div className="detail-container">
<div className="detail-image-wrapper">
  {selectedImageUrl ? (
    <img
      src={selectedImageUrl}
      alt={`${product.name} - ${selectedColor || "Product"}`}
    />
  ) : (
    <div>No product image available</div>
  )}

  <span className="detail-image-label">
    STUDIO COLLECTION
  </span>
</div>

        <div className="detail-information">
          <span className="detail-category">
            {categoryName}
          </span>

          <h1>{product.name}</h1>

          <p className="detail-price">
            {formatPrice(product.price)}
          </p>

          <div className="detail-divider" />

          <p className="detail-description">
            {product.description}
          </p>

          {variants.length > 0 ? (
            <>
              <div className="detail-option">
                <div className="detail-option-heading">
                  <span>Color</span>
                  <span>{selectedColor || "Select color"}</span>
                </div>

                <div className="detail-color-list">
                  {availableColors.map((color) => (
                    <button
                      key={color}
                      className={`detail-color-button ${
                        selectedColor === color ? "selected" : ""
                      }`}
                      onClick={() => handleColorChange(color)}
                      aria-label={color}
                      title={color}
                    >
{(() => {
  const colorImage = productColors.find(
    (item) =>
      item.color.trim().toLowerCase() ===
      color.trim().toLowerCase()
  );

  return colorImage ? (
    <img
      src={colorImage.imageUrl}
      alt={color}
      className="detail-color-thumbnail"
    />
  ) : (
    <span
      className={`color-dot color-${color.toLowerCase()}`}
    />
  );
})()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="detail-option">
                <div className="detail-option-heading">
                  <span>Size</span>
                  <span>{selectedSize || "Select size"}</span>
                </div>

                <div className="detail-size-list">
                  {availableSizes.map((size) => (
                    <button
                      key={size}
                      className={`detail-size-button ${
                        selectedSize === size ? "selected" : ""
                      }`}
                      onClick={() => {
                        setSelectedSize(size);
                        setQuantity(1);
                      }}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div className="detail-stock">
                <span className="detail-stock-dot" />
                {selectedVariant
                  ? `${selectedVariant.stock} items available`
                  : "Variant unavailable"}
              </div>

              <div className="detail-quantity">
                <span>Quantity</span>

                <div className="quantity-control">
                  <button
                    onClick={() =>
                      setQuantity((prev) => Math.max(1, prev - 1))
                    }
                    disabled={quantity <= 1}
                  >
                    −
                  </button>

                  <span>{quantity}</span>

                  <button
                    onClick={() =>
                      setQuantity((prev) =>
                        Math.min(selectedVariant?.stock || 1, prev + 1)
                      )
                    }
                    disabled={
                      !selectedVariant ||
                      quantity >= selectedVariant.stock
                    }
                  >
                    +
                  </button>
                </div>
              </div>

<button
  className="detail-add-cart"
  onClick={() => handleAddToCart(false)}
  disabled={
    adding ||
    !selectedVariant ||
    selectedVariant.stock <= 0
  }
>
  {adding ? "Adding to Cart..." : "Add to Cart"}
</button>

<button
  className="detail-buy-now"
  onClick={() => handleAddToCart(true)}
  disabled={
    adding ||
    !selectedVariant ||
    selectedVariant.stock <= 0
  }
>
  {adding ? "Processing..." : "Buy Now"}
</button>
            </>
          ) : (
            <div className="detail-stock">
              No variants are available for this product yet.
            </div>
          )}

          <div className="detail-note">
            <p>✦ Carefully selected for everyday wear.</p>
            <p>✦ Simple pieces, timeless style.</p>
          </div>
        </div>
      </div>

      <div className="detail-bottom">
        <Link href="/shop" className="detail-back-link">
          ← Back to Shop
        </Link>
            </div>
            {notice && (
  <div
    className="detail-modal-overlay"
    onClick={() => setNotice(null)}
  >
    <div
      className={`detail-modal ${notice.type}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="detail-modal-close"
        onClick={() => setNotice(null)}
        aria-label="Close modal"
      >
        ×
      </button>

      <div className={`detail-modal-icon ${notice.type}`}>
        {notice.type === "success"
          ? "✓"
          : notice.type === "error"
            ? "!"
            : "i"}
      </div>

      <span className="detail-modal-eyebrow">
        STUDIO. NOTIFICATION
      </span>

      <h2 id="detail-modal-title">{notice.title}</h2>

      <p>{notice.message}</p>

      <button
        type="button"
        className="detail-modal-button"
        onClick={() => setNotice(null)}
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
export default function ProductDetailPage() {
  return (
    <Suspense
fallback={
  <div className="customer-product-detail-layout">
    <CustomerSidebar />

    <main className="detail-not-found">
      Loading product page...
    </main>
  </div>
}
    >
      <ProductDetailContent />
    </Suspense>
  );
}
