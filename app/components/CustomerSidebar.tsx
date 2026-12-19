"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import "./customer-sidebar.css";

function CustomerSidebarContent() {
  const pathname = usePathname();
  const router = useRouter();

  const menuItems = [
    {
      label: "Shop",
      href: "/shop",
      icon: "⌂",
    },
    {
      label: "My Cart",
      href: "/cart",
      icon: "▢",
    },
    {
      label: "My Orders",
      href: "/my-orders",
      icon: "▤",
    },
    {
      label: "My Addresses",
      href: "/addresses",
      icon: "⌖",
    },
  ];

  function handleLogout() {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("authUser");

    router.replace("/login");
  }

  return (
    <aside className="customer-sidebar">
      <Link href="/shop" className="customer-sidebar-brand">
        STUDIO<span>.</span>
      </Link>

      <div className="customer-sidebar-divider" />

      <span className="customer-sidebar-label">
        CUSTOMER MENU
      </span>

      <nav className="customer-sidebar-navigation">
        {menuItems.map((item) => {
          const active =
            item.href === "/shop"
              ? pathname === "/shop" ||
                pathname.startsWith("/shop/")
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                active
                  ? "customer-sidebar-link active"
                  : "customer-sidebar-link"
              }
            >
              <span className="customer-sidebar-icon">
                {item.icon}
              </span>

              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="customer-sidebar-bottom">
        <div className="customer-sidebar-divider" />

        <span className="customer-sidebar-label">
          ACCOUNT
        </span>

        <button
          type="button"
          className="customer-sidebar-logout"
          onClick={handleLogout}
        >
          <span className="customer-sidebar-icon">↪</span>
          Logout
        </button>
      </div>
    </aside>
  );
}
export default function CustomerSidebar() {
  return (
    <Suspense
      fallback={
        <aside
          className="customer-sidebar"
          aria-hidden="true"
        />
      }
    >
      <CustomerSidebarContent />
    </Suspense>
  );
}