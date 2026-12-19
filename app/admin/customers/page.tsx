"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "./customers.css";
import "../products/products.css";
import AdminSidebar from "../components/AdminSidebar";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type Customer = {
  idCustomer: number;
  name: string;
  email: string;
  createdAt: string;
};

export default function AdminCustomersPage() {
  const router = useRouter();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [adminName, setAdminName] = useState("Store Admin");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchCustomers() {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("accessToken");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/customers`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          data?.message || "Gagal mengambil data pelanggan."
        );
      }

      const data: Customer[] = await response.json();
      setCustomers(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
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
      fetchCustomers();
    } catch {
      router.replace("/login");
    }
  }, [router]);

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

  const filteredCustomers = customers.filter((customer) => {
    const keyword = search.toLowerCase();

    return (
      customer.name.toLowerCase().includes(keyword) ||
      customer.email.toLowerCase().includes(keyword) ||
      String(customer.idCustomer).includes(keyword)
    );
  });

  return (
    <div className="customer-admin-layout">
      <AdminSidebar variant="product" />

      <main className="customer-main">
        <header className="customer-topbar">
          <div>
            <span className="customer-eyebrow">ADMINISTRATION</span>
            <h1>Customer Management</h1>
          </div>

          <div className="customer-admin-profile">
            <div>
              <strong>{adminName}</strong>
              <span>Administrator</span>
            </div>

            <button onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <section className="customer-content">
          <div className="customer-heading">
            <div>
              <span className="customer-eyebrow">STORE MANAGEMENT</span>
              <h2>All Customers</h2>
              <p>View and monitor registered customers.</p>
            </div>

            <button
              className="customer-refresh"
              onClick={fetchCustomers}
            >
              Refresh Customers
            </button>
          </div>

          <div className="customer-stat-grid">
            <div className="customer-stat-card">
              <span>Total Customers</span>
              <strong>{customers.length}</strong>
              <small>Registered customers</small>
            </div>
          </div>

          <section className="customer-list-section">
            <div className="customer-list-heading">
              <div>
                <span className="customer-eyebrow">CUSTOMER DATABASE</span>
                <h3>Customer List</h3>
              </div>
            </div>

            <div className="customer-search">
              <input
                type="text"
                placeholder="Search by name, email, or customer ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {error && (
              <p className="customer-error">{error}</p>
            )}

            {loading ? (
              <p className="customer-message">
                Loading customers...
              </p>
            ) : filteredCustomers.length === 0 ? (
              <p className="customer-message">
                {customers.length === 0
                  ? "No customers found."
                  : "No customers match your search."}
              </p>
            ) : (
              <div className="customer-table-wrapper">
                <table className="customer-table">
                  <thead>
                    <tr>
                      <th>CUSTOMER ID</th>
                      <th>CUSTOMER NAME</th>
                      <th>EMAIL ADDRESS</th>
                      <th>REGISTERED AT</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredCustomers.map((customer) => (
                      <tr key={customer.idCustomer}>
                        <td>#{customer.idCustomer}</td>

                        <td>
                          <strong>{customer.name}</strong>
                        </td>

                        <td>{customer.email}</td>

                        <td>{formatDate(customer.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </section>
      </main>
    </div>
  );
}
