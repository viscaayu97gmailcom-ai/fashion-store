
export type CartItem = {
  slug: string;
  name: string;
  category: string;
  price: number;
  image: string;
  color: string;
  size: string;
  quantity: number;
};

const CART_STORAGE_KEY = "fashion-store-cart";

// Mengambil semua produk dari keranjang
export function getCartItems(): CartItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const storedCart = localStorage.getItem(CART_STORAGE_KEY);

    if (!storedCart) {
      return [];
    }

    const parsedCart = JSON.parse(storedCart);

    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch {
    return [];
  }
}

// Menyimpan produk ke keranjang
export function saveCartItems(items: CartItem[]) {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("cart-updated"));
}

// Menambahkan produk ke keranjang
export function addToCart(item: CartItem) {
  const cart = getCartItems();

  const existingItem = cart.find(
    (cartItem) =>
      cartItem.slug === item.slug &&
      cartItem.color === item.color &&
      cartItem.size === item.size
  );

  if (existingItem) {
    existingItem.quantity += item.quantity;
  } else {
    cart.push(item);
  }

  saveCartItems(cart);
}

// Menghapus produk dari keranjang
export function removeFromCart(
  slug: string,
  color: string,
  size: string
) {
  const cart = getCartItems().filter(
    (item) =>
      !(
        item.slug === slug &&
        item.color === color &&
        item.size === size
      )
  );

  saveCartItems(cart);
}
