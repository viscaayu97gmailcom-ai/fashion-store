
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type AdminSidebarProps = {
  variant?: "admin" | "product";
};


const menuItems = [
  { label: "Dashboard", href: "/admin" },
  { label: "Products", href: "/admin/products" },
  { label: "Variants", href: "/admin/variants" },
  { label: "Product Colors", href: "/admin/product-colors" },
  { label: "Categories", href: "/admin/categories" },
  { label: "Orders", href: "/admin/orders" },
  { label: "Customers", href: "/admin/customers" },
  { label: "Payments", href: "/admin/payments" },
  { label: "Shipments", href: "/admin/shipments" },
];

export default function AdminSidebar({
  variant = "product",
}: AdminSidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/admin") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  if (variant === "admin") {
    return (
      <aside className="admin-sidebar">
        <div className="admin-brand">STUDIO.</div>

        <p className="admin-sidebar-label">MENU</p>

        {menuItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`admin-menu ${
              isActive(item.href) ? "active" : ""
            }`}
          >
            {item.label}
          </Link>
        ))}
      </aside>
    );
  }

  return (
    <aside className="product-sidebar">
      <h2 className="product-brand">STUDIO.</h2>

      <p className="product-menu-label">MENU</p>

      <nav className="product-navigation">
        {menuItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(item.href) ? "active" : ""}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
