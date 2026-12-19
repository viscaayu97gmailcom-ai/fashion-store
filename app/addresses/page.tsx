"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import "./addresses.css";
import CustomerSidebar from "../components/CustomerSidebar";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Address = {
  idAddress: number;
  idCustomer: number;
  recipientName: string;
  phone: string;
  city: string;
  postalCode: string;
  fullAddress: string;
  isDefault: boolean;
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmDeleteAddress, setConfirmDeleteAddress] =
  useState<Address | null>(null);

const [deletingAddressId, setDeletingAddressId] =
  useState<number | null>(null);

const [successMessage, setSuccessMessage] = useState("");

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("accessToken");

      if (!token) {
        setError("Silakan login terlebih dahulu untuk melihat alamat.");
        return;
      }

      const response = await fetch(`${API_URL}/addresses`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengambil data alamat.");
      }

      setAddresses(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil alamat."
      );
    } finally {
      setLoading(false);
    }
  };

const handleDelete = async (idAddress: number) => {
  try {
    setError("");
    setDeletingAddressId(idAddress);

    const token = sessionStorage.getItem("accessToken");

    if (!token) {
      throw new Error("Silakan login terlebih dahulu.");
    }

    const response = await fetch(`${API_URL}/addresses/${idAddress}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Gagal menghapus alamat.");
    }

    const deletedAddress = addresses.find(
      (address) => address.idAddress === idAddress
    );

    setConfirmDeleteAddress(null);
    setSuccessMessage(
      `Alamat ${deletedAddress?.recipientName || ""} berhasil dihapus!`
    );

    await fetchAddresses();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat menghapus alamat."
    );
  } finally {
    setDeletingAddressId(null);
  }
};

  useEffect(() => {
    fetchAddresses();
  }, []);

 return (
  <div className="customer-addresses-layout">
    <CustomerSidebar />

    <main className="addresses-page">
      <div className="addresses-header">
  <div>
    <span className="addresses-eyebrow">MY ACCOUNT</span>
    <h1>My Addresses</h1>
    <p>Manage your delivery addresses.</p>
  </div>

  <Link href="/addresses/create" className="addresses-add-button">
    + Add New Address
  </Link>
</div>

      {loading ? (
        <div className="addresses-message">Loading addresses...</div>
      ) : error ? (
        <div className="addresses-message addresses-error">{error}</div>
      ) : addresses.length === 0 ? (
        <div className="addresses-empty">
          <h2>No addresses yet</h2>
          <p>You have not added a delivery address.</p>
        </div>
      ) : (
        <div className="addresses-list">
          {addresses.map((address) => (
            <article className="address-card" key={address.idAddress}>
              <div className="address-card-header">
                <div>
                  <h2>{address.recipientName}</h2>
                  <p>{address.phone}</p>
                </div>

<div className="address-card-actions">
  {address.isDefault && (
    <span className="address-default-badge">
      Default Address
    </span>
  )}

  <Link
    href={`/addresses/edit/${address.idAddress}`}
    className="address-edit-button"
  >
    Edit
  </Link>

<button
  type="button"
  className="address-delete-button"
  onClick={() => setConfirmDeleteAddress(address)}
>
  Delete
</button>
</div>
              </div>

              <div className="address-card-content">
                <p>{address.fullAddress}</p>
                <p>
                  {address.city}, {address.postalCode}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && (
        <p className="addresses-count">
          {addresses.length} {addresses.length === 1 ? "address" : "addresses"} saved
        </p>
      )}
      {/* MODAL KONFIRMASI DELETE ADDRESS */}
{confirmDeleteAddress && (
  <div
    className="addresses-confirm-overlay"
    onClick={() => {
      if (deletingAddressId === null) {
        setConfirmDeleteAddress(null);
      }
    }}
  >
    <div
      className="addresses-confirm-modal"
      role="dialog"
      aria-modal="true"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="addresses-confirm-icon">!</div>

      <span className="addresses-confirm-label">
        ADDRESS MANAGEMENT
      </span>

      <h2>Delete Address?</h2>

      <p>
        Apakah kamu yakin ingin menghapus alamat milik{" "}
        <strong>{confirmDeleteAddress.recipientName}</strong>?
      </p>

      <div className="addresses-confirm-actions">
        <button
          type="button"
          className="addresses-confirm-cancel"
          disabled={deletingAddressId !== null}
          onClick={() => setConfirmDeleteAddress(null)}
        >
          Cancel
        </button>

        <button
          type="button"
          className="addresses-confirm-submit"
          disabled={deletingAddressId !== null}
          onClick={() => {
            void handleDelete(confirmDeleteAddress.idAddress);
          }}
        >
          {deletingAddressId === confirmDeleteAddress.idAddress
            ? "Deleting..."
            : "Yes, Delete"}
        </button>
      </div>
    </div>
  </div>
)}

{/* MODAL SUKSES */}
{successMessage && (
  <div className="addresses-confirm-overlay">
    <div
      className="addresses-confirm-modal"
      role="dialog"
      aria-modal="true"
    >
      <div className="addresses-success-icon">✓</div>

      <span className="addresses-confirm-label">
        ADDRESS MANAGEMENT
      </span>

      <h2>Address Deleted!</h2>

      <p>{successMessage}</p>

      <div className="addresses-confirm-actions">
        <button
          type="button"
          className="addresses-confirm-submit"
          onClick={() => setSuccessMessage("")}
        >
          OK
        </button>
      </div>
    </div>
  </div>
)}
        </main>
  </div>
  );
}