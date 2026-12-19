"use client";

import {
  Suspense,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import "../../addresses.css";
import CustomerSidebar from "../../../components/CustomerSidebar";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Address = {
  idAddress: number;
  recipientName: string;
  phone: string;
  city: string;
  postalCode: string;
  fullAddress: string;
  isDefault: boolean;
};

function EditAddressContent() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [formData, setFormData] = useState({
    recipientName: "",
    phone: "",
    city: "",
    postalCode: "",
    fullAddress: "",
    isDefault: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAddress = async () => {
      try {
        const token = sessionStorage.getItem("accessToken");

        if (!token) {
          throw new Error("Silakan login terlebih dahulu.");
        }

        const response = await fetch(`${API_URL}/addresses/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Gagal mengambil data alamat.");
        }

        const address: Address = data.data ?? data;

        setFormData({
          recipientName: address.recipientName,
          phone: address.phone,
          city: address.city,
          postalCode: address.postalCode,
          fullAddress: address.fullAddress,
          isDefault: address.isDefault,
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Terjadi kesalahan."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAddress();
  }, [id]);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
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

    try {
      setSaving(true);

      const token = sessionStorage.getItem("accessToken");

      if (!token) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      const response = await fetch(`${API_URL}/addresses/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Gagal memperbarui alamat.");
      }

      router.push("/addresses");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  };

if (loading) {
  return (
    <div className="customer-edit-address-layout">
      <CustomerSidebar />

      <main className="addresses-page">
        Loading address...
      </main>
    </div>
  );
}

if (error && !formData.recipientName) {
  return (
    <div className="customer-edit-address-layout">
      <CustomerSidebar />

      <main className="addresses-page">
        <div className="address-form-error">{error}</div>
        <Link href="/addresses" className="addresses-back-link">
          ← Back to Addresses
        </Link>
      </main>
    </div>
  );
}

return (
  <div className="customer-edit-address-layout">
    <CustomerSidebar />

    <main className="addresses-page">
      <div className="addresses-header">
        <div>
          <span className="addresses-eyebrow">MY ACCOUNT</span>
          <h1>Edit Address</h1>
          <p>Update your delivery address information.</p>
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
            rows={4}
            value={formData.fullAddress}
            onChange={handleChange}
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

        {error && <div className="address-form-error">{error}</div>}

        <button
          type="submit"
          className="address-submit-button"
          disabled={saving}
        >
          {saving ? "Updating Address..." : "Update Address"}
        </button>
            </form>
    </main>
  </div>
  );
}

export default function EditAddressPage() {
  return (
    <Suspense
      fallback={
        <div className="customer-edit-address-layout">
          <CustomerSidebar />

          <main className="addresses-page">
            Loading...
          </main>
        </div>
      }
    >
      <EditAddressContent />
    </Suspense>
  );
}