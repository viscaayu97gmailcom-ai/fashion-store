"use client";
import CustomerSidebar from "../../components/CustomerSidebar";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import "../addresses.css";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function CreateAddressPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    recipientName: "",
    phone: "",
    city: "",
    postalCode: "",
    fullAddress: "",
    isDefault: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      setError("Silakan login sebagai Customer terlebih dahulu.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/addresses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Gagal menambahkan alamat."
        );
      }

      router.push("/addresses");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan alamat."
      );
    } finally {
      setLoading(false);
    }
  };

return (
  <div className="customer-create-address-layout">
    <CustomerSidebar />

    <main className="addresses-page">
      <div className="addresses-header">
        <div>
          <span className="addresses-eyebrow">MY ACCOUNT</span>
          <h1>Add New Address</h1>
          <p>Enter your delivery address information.</p>
        </div>

        <Link href="/addresses" className="addresses-back-link">
          ← Back to Addresses
        </Link>
      </div>

      <form className="address-form" onSubmit={handleSubmit}>
        <div className="address-form-group">
          <label htmlFor="recipientName">Recipient Name</label>
          <input
            id="recipientName"
            name="recipientName"
            type="text"
            placeholder="Enter recipient name"
            value={formData.recipientName}
            onChange={handleChange}
            required
          />
        </div>

        <div className="address-form-group">
          <label htmlFor="phone">Phone Number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            placeholder="Example: 081234567890"
            value={formData.phone}
            onChange={handleChange}
            required
          />
        </div>

        <div className="address-form-row">
          <div className="address-form-group">
            <label htmlFor="city">City</label>
            <input
              id="city"
              name="city"
              type="text"
              placeholder="Example: Malang"
              value={formData.city}
              onChange={handleChange}
              required
            />
          </div>

          <div className="address-form-group">
            <label htmlFor="postalCode">Postal Code</label>
            <input
              id="postalCode"
              name="postalCode"
              type="text"
              placeholder="Example: 65141"
              value={formData.postalCode}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="address-form-group">
          <label htmlFor="fullAddress">Full Address</label>
          <textarea
            id="fullAddress"
            name="fullAddress"
            placeholder="Enter street name, building number, district, and other details"
            value={formData.fullAddress}
            onChange={handleChange}
            rows={4}
            required
          />
        </div>

        <label className="address-default-option">
          <input
            type="checkbox"
            checked={formData.isDefault}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                isDefault: e.target.checked,
              }))
            }
          />
          <span>Set as my default address</span>
        </label>

        {error && (
          <div className="address-form-error">
            {error}
          </div>
        )}

        <button
          type="submit"
          className="address-submit-button"
          disabled={loading}
        >
          {loading ? "Saving Address..." : "Save Address"}
        </button>
           </form>
    </main>
  </div>
  );
}